import { WorldGraphSchema, type PortalEdge, type WorldGraph } from "@/core/schema";
import type { GraphIntegrityReport, GraphIssue } from "./types";

interface RawGraphLike {
  rootWorldId?: unknown;
  worlds?: unknown;
  portals?: unknown;
}

function getEffectiveEdges(
  worldIds: Set<string>,
  portals: Array<{ sourceWorldId?: unknown; targetWorldId?: unknown; bidirectional?: unknown }>,
): Map<string, string[]> {
  const adjacency = new Map<string, string[]>();
  for (const id of worldIds) {
    adjacency.set(id, []);
  }

  for (const portal of portals) {
    if (typeof portal.sourceWorldId !== "string" || typeof portal.targetWorldId !== "string") {
      continue;
    }
    if (!worldIds.has(portal.sourceWorldId) || !worldIds.has(portal.targetWorldId)) {
      continue;
    }
    if (portal.sourceWorldId === portal.targetWorldId) {
      continue;
    }

    const forward = adjacency.get(portal.sourceWorldId);
    if (forward && !forward.includes(portal.targetWorldId)) {
      forward.push(portal.targetWorldId);
    }

    if (portal.bidirectional === true) {
      const reverse = adjacency.get(portal.targetWorldId);
      if (reverse && !reverse.includes(portal.sourceWorldId)) {
        reverse.push(portal.sourceWorldId);
      }
    }
  }

  return adjacency;
}

/**
 * Finds worlds unreachable from rootWorldId via directed (and bidirectional) portal edges.
 */
export function detectOrphanedWorlds(graph: WorldGraph): string[] {
  const worldIds = new Set(graph.worlds.map((w) => w.id));
  if (!worldIds.has(graph.rootWorldId)) {
    return Array.from(worldIds);
  }

  const adjacency = getEffectiveEdges(worldIds, graph.portals);
  const visited = new Set<string>([graph.rootWorldId]);
  const queue: string[] = [graph.rootWorldId];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    const neighbors = adjacency.get(current) ?? [];
    for (const next of neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }

  return graph.worlds.map((w) => w.id).filter((id) => !visited.has(id));
}

/**
 * Detects directed cycles across effective portal edges using 3-color DFS.
 * Returns normalized unique cycle paths (each ending with its starting world id).
 */
export function detectCycles(graph: WorldGraph): string[][] {
  const worldIds = new Set(graph.worlds.map((w) => w.id));
  const adjacency = getEffectiveEdges(worldIds, graph.portals);
  const state = new Map<string, "unvisited" | "visiting" | "visited">();
  const stack: string[] = [];
  const seenSignatures = new Set<string>();
  const cycles: string[][] = [];

  const dfs = (node: string) => {
    state.set(node, "visiting");
    stack.push(node);

    const neighbors = adjacency.get(node) ?? [];
    for (const next of neighbors) {
      const nextState = state.get(next) ?? "unvisited";
      if (nextState === "visiting") {
        const startIdx = stack.indexOf(next);
        if (startIdx >= 0) {
          const cycleBody = stack.slice(startIdx);
          const minIdx = cycleBody.reduce(
            (best, item, idx, arr) => (item < (arr[best] ?? item) ? idx : best),
            0,
          );
          const rotated = [...cycleBody.slice(minIdx), ...cycleBody.slice(0, minIdx)];
          const signature = rotated.join("->");
          if (!seenSignatures.has(signature)) {
            seenSignatures.add(signature);
            cycles.push([...rotated, rotated[0] ?? next]);
          }
        }
      } else if (nextState === "unvisited") {
        dfs(next);
      }
    }

    stack.pop();
    state.set(node, "visited");
  };

  for (const world of graph.worlds) {
    if ((state.get(world.id) ?? "unvisited") === "unvisited") {
      dfs(world.id);
    }
  }

  return cycles;
}

/**
 * Validates a single PortalEdge against the worlds and entity anchors in a WorldGraph.
 */
export function validatePortalEdge(graph: WorldGraph, portal: PortalEdge): GraphIssue[] {
  const issues: GraphIssue[] = [];
  const sourceWorld = graph.worlds.find((w) => w.id === portal.sourceWorldId);
  const targetWorld = graph.worlds.find((w) => w.id === portal.targetWorldId);

  if (portal.sourceWorldId === portal.targetWorldId) {
    issues.push({
      code: "PORTAL_SELF_LOOP",
      severity: "error",
      portalId: portal.id,
      worldId: portal.sourceWorldId,
      message: `Portal "${portal.id}" cannot link world "${portal.sourceWorldId}" to itself.`,
    });
  }

  if (!sourceWorld) {
    issues.push({
      code: "PORTAL_MISSING_SOURCE",
      severity: "error",
      portalId: portal.id,
      worldId: portal.sourceWorldId,
      message: `Portal "${portal.id}" references missing source world "${portal.sourceWorldId}".`,
    });
  } else if (
    portal.sourceEntityId &&
    !sourceWorld.entities.some((entity) => entity.id === portal.sourceEntityId)
  ) {
    issues.push({
      code: "PORTAL_MISSING_ANCHOR",
      severity: "error",
      portalId: portal.id,
      worldId: portal.sourceWorldId,
      message: `Portal "${portal.id}" references missing anchor entity "${portal.sourceEntityId}" in world "${portal.sourceWorldId}".`,
    });
  }

  if (!targetWorld) {
    issues.push({
      code: "PORTAL_MISSING_TARGET",
      severity: "error",
      portalId: portal.id,
      worldId: portal.targetWorldId,
      message: `Portal "${portal.id}" references missing target world "${portal.targetWorldId}".`,
    });
  }

  return issues;
}

/**
 * Runs complete Zod schema verification plus structural diagnostics
 * (duplicates, invalid references, orphaned worlds, and cycle detection).
 * Cycles and orphans are emitted as warnings so intentionally cyclic hubs remain valid.
 */
export function validateWorldGraphIntegrity(
  input: unknown,
  options: { readonly treatOrphansAsErrors?: boolean } = {},
): GraphIntegrityReport {
  const issues: GraphIssue[] = [];
  const parsed = WorldGraphSchema.safeParse(input);

  if (parsed.success) {
    const graph = parsed.data;
    const orphanedWorldIds = detectOrphanedWorlds(graph);
    const cycles = detectCycles(graph);

    for (const orphanId of orphanedWorldIds) {
      issues.push({
        code: "ORPHANED_WORLD",
        severity: options.treatOrphansAsErrors ? "error" : "warning",
        worldId: orphanId,
        message: `World "${orphanId}" is unreachable from root world "${graph.rootWorldId}".`,
      });
    }

    for (const cycle of cycles) {
      issues.push({
        code: "CYCLE_DETECTED",
        severity: "warning",
        message: `Cycle detected in world graph: ${cycle.join(" -> ")}.`,
      });
    }

    const hasErrors = issues.some((issue) => issue.severity === "error");
    return {
      valid: !hasErrors,
      issues,
      orphanedWorldIds,
      cycles,
    };
  }

  // Structural diagnostics for invalid raw inputs
  if (typeof input === "object" && input !== null) {
    const raw = input as RawGraphLike;
    const worldEntities = new Map<string, Set<string>>();
    const duplicateWorlds = new Set<string>();

    if (Array.isArray(raw.worlds)) {
      for (const world of raw.worlds) {
        if (typeof world !== "object" || world === null) continue;
        const w = world as { id?: unknown; entities?: unknown };
        if (typeof w.id !== "string") continue;

        if (worldEntities.has(w.id)) {
          duplicateWorlds.add(w.id);
          issues.push({
            code: "DUPLICATE_WORLD_ID",
            severity: "error",
            worldId: w.id,
            message: `Duplicate world id "${w.id}".`,
          });
        }

        const entityIds = new Set<string>();
        if (Array.isArray(w.entities)) {
          for (const entity of w.entities) {
            if (typeof entity !== "object" || entity === null) continue;
            const eid = (entity as { id?: unknown }).id;
            if (typeof eid !== "string") continue;
            if (entityIds.has(eid)) {
              issues.push({
                code: "DUPLICATE_ENTITY_ID",
                severity: "error",
                worldId: w.id,
                message: `Duplicate entity id "${eid}" in world "${w.id}".`,
              });
            }
            entityIds.add(eid);
          }
        }

        if (!duplicateWorlds.has(w.id)) {
          worldEntities.set(w.id, entityIds);
        }
      }
    }

    if (typeof raw.rootWorldId === "string" && !worldEntities.has(raw.rootWorldId)) {
      issues.push({
        code: "INVALID_ROOT_WORLD",
        severity: "error",
        worldId: raw.rootWorldId,
        message: `rootWorldId "${raw.rootWorldId}" does not match any world in graph.`,
      });
    }

    const portalIds = new Set<string>();
    const rawPortals = Array.isArray(raw.portals) ? raw.portals : [];
    for (const portal of rawPortals) {
      if (typeof portal !== "object" || portal === null) continue;
      const p = portal as {
        id?: unknown;
        sourceWorldId?: unknown;
        targetWorldId?: unknown;
        sourceEntityId?: unknown;
      };
      const portalId = typeof p.id === "string" ? p.id : undefined;

      if (portalId) {
        if (portalIds.has(portalId)) {
          issues.push({
            code: "DUPLICATE_PORTAL_ID",
            severity: "error",
            portalId,
            message: `Duplicate portal id "${portalId}".`,
          });
        }
        portalIds.add(portalId);
      }

      if (
        typeof p.sourceWorldId === "string" &&
        typeof p.targetWorldId === "string" &&
        p.sourceWorldId === p.targetWorldId
      ) {
        issues.push({
          code: "PORTAL_SELF_LOOP",
          severity: "error",
          portalId,
          worldId: p.sourceWorldId,
          message: `Portal "${portalId ?? "unknown"}" cannot connect world "${p.sourceWorldId}" to itself.`,
        });
      }

      if (typeof p.sourceWorldId === "string" && !worldEntities.has(p.sourceWorldId)) {
        issues.push({
          code: "PORTAL_MISSING_SOURCE",
          severity: "error",
          portalId,
          worldId: p.sourceWorldId,
          message: `Portal "${portalId ?? "unknown"}" references missing source world "${p.sourceWorldId}".`,
        });
      } else if (
        typeof p.sourceWorldId === "string" &&
        typeof p.sourceEntityId === "string" &&
        !worldEntities.get(p.sourceWorldId)?.has(p.sourceEntityId)
      ) {
        issues.push({
          code: "PORTAL_MISSING_ANCHOR",
          severity: "error",
          portalId,
          worldId: p.sourceWorldId,
          message: `Portal "${portalId ?? "unknown"}" references missing anchor entity "${p.sourceEntityId}" in "${p.sourceWorldId}".`,
        });
      }

      if (typeof p.targetWorldId === "string" && !worldEntities.has(p.targetWorldId)) {
        issues.push({
          code: "PORTAL_MISSING_TARGET",
          severity: "error",
          portalId,
          worldId: p.targetWorldId,
          message: `Portal "${portalId ?? "unknown"}" references missing target world "${p.targetWorldId}".`,
        });
      }
    }
  }

  // Always preserve detailed Zod schema issues when nothing more specific explained a failure
  for (const issue of parsed.error.issues) {
    issues.push({
      code: "SCHEMA_INVALID",
      severity: "error",
      path: issue.path.join("."),
      message: issue.message,
    });
  }

  return {
    valid: false,
    issues,
    orphanedWorldIds: [],
    cycles: [],
  };
}
