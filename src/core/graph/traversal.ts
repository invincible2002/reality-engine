import type { WorldEntity, WorldGraph, WorldSpec } from "@/core/schema";
import type { ResolvedPortalConnection, WorldLineage } from "./types";

export function getWorldById(graph: WorldGraph, worldId: string): WorldSpec | undefined {
  return graph.worlds.find((world) => world.id === worldId);
}

export function getWorldEntityById(world: WorldSpec, entityId: string): WorldEntity | undefined {
  return world.entities.find((entity) => entity.id === entityId);
}

/**
 * Resolves all portals navigable outward from worldId, including reverse traversal
 * of bidirectional edges while avoiding duplicate references to the same target edge.
 */
export function getOutgoingPortals(graph: WorldGraph, worldId: string): ResolvedPortalConnection[] {
  const results: ResolvedPortalConnection[] = [];

  for (const portal of graph.portals) {
    if (portal.sourceWorldId === worldId) {
      const targetWorld = getWorldById(graph, portal.targetWorldId);
      if (targetWorld) {
        results.push({
          portal,
          fromWorldId: worldId,
          toWorldId: targetWorld.id,
          direction: "forward",
          anchorEntityId: portal.sourceEntityId,
          targetWorld,
        });
      }
    } else if (portal.bidirectional && portal.targetWorldId === worldId) {
      const targetWorld = getWorldById(graph, portal.sourceWorldId);
      if (targetWorld) {
        results.push({
          portal,
          fromWorldId: worldId,
          toWorldId: targetWorld.id,
          direction: "reverse",
          targetWorld,
        });
      }
    }
  }

  return results;
}

/**
 * Resolves all portal edges whose destination resolves to worldId.
 */
export function getIncomingPortals(graph: WorldGraph, worldId: string): ResolvedPortalConnection[] {
  const results: ResolvedPortalConnection[] = [];

  for (const portal of graph.portals) {
    if (portal.targetWorldId === worldId) {
      const sourceWorld = getWorldById(graph, portal.sourceWorldId);
      const targetWorld = getWorldById(graph, worldId);
      if (sourceWorld && targetWorld) {
        results.push({
          portal,
          fromWorldId: sourceWorld.id,
          toWorldId: worldId,
          direction: "forward",
          anchorEntityId: portal.sourceEntityId,
          targetWorld,
        });
      }
    } else if (portal.bidirectional && portal.sourceWorldId === worldId) {
      const sourceWorld = getWorldById(graph, portal.targetWorldId);
      const targetWorld = getWorldById(graph, worldId);
      if (sourceWorld && targetWorld) {
        results.push({
          portal,
          fromWorldId: sourceWorld.id,
          toWorldId: worldId,
          direction: "reverse",
          targetWorld,
        });
      }
    }
  }

  return results;
}

/**
 * Discovers unique worlds directly reachable from worldId in one hop.
 */
export function getRelatedWorlds(graph: WorldGraph, worldId: string): WorldSpec[] {
  const seen = new Set<string>([worldId]);
  const related: WorldSpec[] = [];

  for (const connection of getOutgoingPortals(graph, worldId)) {
    if (!seen.has(connection.toWorldId)) {
      seen.add(connection.toWorldId);
      related.push(connection.targetWorld);
    }
  }

  return related;
}

/**
 * Computes BFS shortest-path spanning-tree lineage starting at graph.rootWorldId.
 */
export function buildWorldLineageMap(graph: WorldGraph): Map<string, WorldLineage> {
  const lineage = new Map<string, WorldLineage>();
  const rootWorld = getWorldById(graph, graph.rootWorldId);
  if (!rootWorld) {
    return lineage;
  }

  const queue: string[] = [rootWorld.id];
  const parentMap = new Map<string, string | null>([[rootWorld.id, null]]);
  const depthMap = new Map<string, number>([[rootWorld.id, 0]]);
  const childrenMap = new Map<string, string[]>([[rootWorld.id, []]]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    const currentDepth = depthMap.get(current) ?? 0;

    for (const connection of getOutgoingPortals(graph, current)) {
      if (!parentMap.has(connection.toWorldId)) {
        parentMap.set(connection.toWorldId, current);
        depthMap.set(connection.toWorldId, currentDepth + 1);
        childrenMap.set(connection.toWorldId, []);
        childrenMap.get(current)?.push(connection.toWorldId);
        queue.push(connection.toWorldId);
      }
    }
  }

  for (const [worldId, parentWorldId] of parentMap.entries()) {
    lineage.set(worldId, {
      worldId,
      parentWorldId,
      childWorldIds: childrenMap.get(worldId) ?? [],
      depth: depthMap.get(worldId) ?? 0,
    });
  }

  return lineage;
}

export function getParentWorld(graph: WorldGraph, worldId: string): WorldSpec | undefined {
  const lineage = buildWorldLineageMap(graph).get(worldId);
  if (!lineage?.parentWorldId) return undefined;
  return getWorldById(graph, lineage.parentWorldId);
}

export function getChildWorlds(graph: WorldGraph, worldId: string): WorldSpec[] {
  const lineage = buildWorldLineageMap(graph).get(worldId);
  if (!lineage) return [];
  return lineage.childWorldIds
    .map((childId) => getWorldById(graph, childId))
    .filter((world): world is WorldSpec => world !== undefined);
}

/**
 * Shortest world-id path from startWorldId to targetWorldId via BFS, or null if unreachable.
 */
export function findWorldPath(
  graph: WorldGraph,
  startWorldId: string,
  targetWorldId: string,
): string[] | null {
  if (!getWorldById(graph, startWorldId) || !getWorldById(graph, targetWorldId)) {
    return null;
  }
  if (startWorldId === targetWorldId) {
    return [startWorldId];
  }

  const queue: string[] = [startWorldId];
  const cameFrom = new Map<string, string | null>([[startWorldId, null]]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;

    for (const connection of getOutgoingPortals(graph, current)) {
      if (cameFrom.has(connection.toWorldId)) continue;
      cameFrom.set(connection.toWorldId, current);
      if (connection.toWorldId === targetWorldId) {
        const path: string[] = [];
        let cursor: string | null = targetWorldId;
        while (cursor !== null) {
          path.push(cursor);
          cursor = cameFrom.get(cursor) ?? null;
        }
        return path.reverse();
      }
      queue.push(connection.toWorldId);
    }
  }

  return null;
}

/**
 * Builds breadcrumb world records for the active world, preferring a valid navigation history
 * slice and falling back to the shortest path from rootWorldId.
 */
export function getWorldBreadcrumbs(
  graph: WorldGraph,
  activeWorldId: string,
  history: readonly string[] = [],
): WorldSpec[] {
  const ids =
    history.length > 0 && history[history.length - 1] === activeWorldId
      ? Array.from(history)
      : (findWorldPath(graph, graph.rootWorldId, activeWorldId) ?? [activeWorldId]);

  return ids
    .map((id) => getWorldById(graph, id))
    .filter((world): world is WorldSpec => world !== undefined);
}

/**
 * Traverses all worlds reachable from startWorldId (or graph.rootWorldId) in BFS order.
 */
export function traverseWorldGraph(graph: WorldGraph, startWorldId?: string): WorldSpec[] {
  const origin = startWorldId ?? graph.rootWorldId;
  const startWorld = getWorldById(graph, origin);
  if (!startWorld) return [];

  const visited = new Set<string>([origin]);
  const queue: string[] = [origin];
  const ordered: WorldSpec[] = [];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId) continue;
    const currentWorld = getWorldById(graph, currentId);
    if (!currentWorld) continue;

    ordered.push(currentWorld);
    for (const connection of getOutgoingPortals(graph, currentId)) {
      if (!visited.has(connection.toWorldId)) {
        visited.add(connection.toWorldId);
        queue.push(connection.toWorldId);
      }
    }
  }

  return ordered;
}
