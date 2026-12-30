import { describe, expect, it } from "vitest";
import {
  buildWorldLineageMap,
  detectCycles,
  detectOrphanedWorlds,
  findWorldPath,
  getChildWorlds,
  getIncomingPortals,
  getOutgoingPortals,
  getParentWorld,
  getRelatedWorlds,
  getWorldBreadcrumbs,
  traverseWorldGraph,
  validatePortalEdge,
  validateWorldGraphIntegrity,
} from "@/core/graph";
import { COSMIC_WORLD_ID, DEMO_WORLD_GRAPH, MICRO_WORLD_ID, ORIGIN_WORLD_ID } from "@/core/worlds";
import type { WorldGraph } from "@/core/schema";

const NOW = "2026-12-30T00:00:00.000Z";

function cloneDemo(): WorldGraph {
  return structuredClone(DEMO_WORLD_GRAPH);
}

describe("WorldGraph integrity & diagnostics", () => {
  it("validates DEMO_WORLD_GRAPH with zero errors and no orphaned worlds", () => {
    const report = validateWorldGraphIntegrity(DEMO_WORLD_GRAPH, {
      treatOrphansAsErrors: true,
    });
    expect(report.valid).toBe(true);
    expect(report.orphanedWorldIds).toEqual([]);
    expect(report.cycles.length).toBeGreaterThanOrEqual(2);
    expect(report.issues.every((issue) => issue.severity === "warning")).toBe(true);
  });

  it("detects orphaned worlds unreachable from rootWorldId", () => {
    const graph = cloneDemo();
    graph.worlds.push({
      ...structuredClone(graph.worlds[1]!),
      id: "island-world",
      title: "Unlinked Island",
    });

    const orphans = detectOrphanedWorlds(graph);
    expect(orphans).toEqual(["island-world"]);

    const warnReport = validateWorldGraphIntegrity(graph);
    expect(warnReport.valid).toBe(true);
    expect(warnReport.issues.some((i) => i.code === "ORPHANED_WORLD")).toBe(true);

    const strictReport = validateWorldGraphIntegrity(graph, { treatOrphansAsErrors: true });
    expect(strictReport.valid).toBe(false);
  });

  it("detects directed cycles and acyclic graphs accurately", () => {
    const acyclic = cloneDemo();
    acyclic.portals = acyclic.portals.filter((portal) => portal.sourceWorldId === ORIGIN_WORLD_ID);
    expect(detectCycles(acyclic)).toEqual([]);

    const cycles = detectCycles(DEMO_WORLD_GRAPH);
    expect(cycles.some((c) => c.includes(ORIGIN_WORLD_ID) && c.includes(COSMIC_WORLD_ID))).toBe(
      true,
    );
    expect(cycles.some((c) => c.includes(ORIGIN_WORLD_ID) && c.includes(MICRO_WORLD_ID))).toBe(
      true,
    );
  });

  it("reports duplicate IDs, invalid rootWorldId, self-loops, and missing portal references", () => {
    const badRaw = {
      schemaVersion: 1,
      id: "bad-graph",
      rootWorldId: "missing-root",
      title: "Broken Graph",
      worlds: [
        {
          ...structuredClone(DEMO_WORLD_GRAPH.worlds[0]!),
          id: "dup-world",
          entities: [
            structuredClone(DEMO_WORLD_GRAPH.worlds[0]!.entities[0]!),
            structuredClone(DEMO_WORLD_GRAPH.worlds[0]!.entities[0]!),
          ],
        },
        {
          ...structuredClone(DEMO_WORLD_GRAPH.worlds[1]!),
          id: "dup-world",
        },
      ],
      portals: [
        {
          id: "dup-portal",
          sourceWorldId: "dup-world",
          targetWorldId: "dup-world",
          sourceEntityId: "missing-anchor",
          label: "Bad Loop",
          relationship: "loops",
        },
        {
          id: "dup-portal",
          sourceWorldId: "ghost-src",
          targetWorldId: "ghost-dst",
          label: "Dangling",
          relationship: "breaks",
        },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    };

    const report = validateWorldGraphIntegrity(badRaw);
    expect(report.valid).toBe(false);
    const codes = new Set(report.issues.map((issue) => issue.code));
    expect(codes.has("DUPLICATE_WORLD_ID")).toBe(true);
    expect(codes.has("DUPLICATE_ENTITY_ID")).toBe(true);
    expect(codes.has("INVALID_ROOT_WORLD")).toBe(true);
    expect(codes.has("DUPLICATE_PORTAL_ID")).toBe(true);
    expect(codes.has("PORTAL_SELF_LOOP")).toBe(true);
    expect(codes.has("PORTAL_MISSING_SOURCE")).toBe(true);
    expect(codes.has("PORTAL_MISSING_TARGET")).toBe(true);
  });

  it("validates individual portal edges against graph worlds and anchors", () => {
    const issues = validatePortalEdge(DEMO_WORLD_GRAPH, {
      id: "bad-edge",
      sourceWorldId: ORIGIN_WORLD_ID,
      targetWorldId: "nope",
      sourceEntityId: "missing-entity",
      label: "Invalid",
      relationship: "broken",
      bidirectional: false,
      transition: "warp",
    });

    const codes = new Set(issues.map((i) => i.code));
    expect(codes.has("PORTAL_MISSING_TARGET")).toBe(true);
    expect(codes.has("PORTAL_MISSING_ANCHOR")).toBe(true);
  });
});

describe("WorldGraph traversal & relationships", () => {
  it("resolves outgoing/incoming portals, related worlds, and lineage", () => {
    const outgoingOrigin = getOutgoingPortals(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);
    expect(outgoingOrigin.map((p) => p.toWorldId).sort()).toEqual([
      COSMIC_WORLD_ID,
      MICRO_WORLD_ID,
    ]);

    const incomingOrigin = getIncomingPortals(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);
    expect(incomingOrigin.map((p) => p.fromWorldId).sort()).toEqual([
      COSMIC_WORLD_ID,
      MICRO_WORLD_ID,
    ]);

    const related = getRelatedWorlds(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);
    expect(related.map((w) => w.id).sort()).toEqual([COSMIC_WORLD_ID, MICRO_WORLD_ID]);

    const children = getChildWorlds(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID);
    expect(children.map((w) => w.id).sort()).toEqual([COSMIC_WORLD_ID, MICRO_WORLD_ID]);
    expect(getParentWorld(DEMO_WORLD_GRAPH, COSMIC_WORLD_ID)?.id).toBe(ORIGIN_WORLD_ID);
    expect(getParentWorld(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID)).toBeUndefined();

    const lineage = buildWorldLineageMap(DEMO_WORLD_GRAPH);
    expect(lineage.get(ORIGIN_WORLD_ID)?.depth).toBe(0);
    expect(lineage.get(COSMIC_WORLD_ID)?.depth).toBe(1);
    expect(lineage.get(MICRO_WORLD_ID)?.depth).toBe(1);
  });

  it("supports reverse traversal on bidirectional edges", () => {
    const graph = cloneDemo();
    graph.portals = [
      {
        id: "bi-edge",
        sourceWorldId: ORIGIN_WORLD_ID,
        targetWorldId: COSMIC_WORLD_ID,
        label: "Two-way",
        relationship: "links",
        bidirectional: true,
        transition: "warp",
      },
    ];

    const reverse = getOutgoingPortals(graph, COSMIC_WORLD_ID);
    expect(reverse).toHaveLength(1);
    expect(reverse[0]?.toWorldId).toBe(ORIGIN_WORLD_ID);
    expect(reverse[0]?.direction).toBe("reverse");
  });

  it("computes shortest paths, breadcrumbs, and BFS traversal order", () => {
    expect(findWorldPath(DEMO_WORLD_GRAPH, COSMIC_WORLD_ID, MICRO_WORLD_ID)).toEqual([
      COSMIC_WORLD_ID,
      ORIGIN_WORLD_ID,
      MICRO_WORLD_ID,
    ]);
    expect(findWorldPath(DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID, "unknown")).toBeNull();

    const fallbackCrumbs = getWorldBreadcrumbs(DEMO_WORLD_GRAPH, MICRO_WORLD_ID);
    expect(fallbackCrumbs.map((w) => w.id)).toEqual([ORIGIN_WORLD_ID, MICRO_WORLD_ID]);

    const historyCrumbs = getWorldBreadcrumbs(DEMO_WORLD_GRAPH, COSMIC_WORLD_ID, [
      ORIGIN_WORLD_ID,
      MICRO_WORLD_ID,
      ORIGIN_WORLD_ID,
      COSMIC_WORLD_ID,
    ]);
    expect(historyCrumbs).toHaveLength(4);

    const bfs = traverseWorldGraph(DEMO_WORLD_GRAPH);
    expect(bfs[0]?.id).toBe(ORIGIN_WORLD_ID);
    expect(bfs).toHaveLength(3);
  });
});
