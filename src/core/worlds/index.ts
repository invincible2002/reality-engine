import { validateWorldGraphIntegrity } from "@/core/graph";
import { WorldGraphSchema, type WorldGraph } from "@/core/schema";
import { buildCosmicWorld, COSMIC_ORIGIN_PORTAL_ENTITY_ID, COSMIC_WORLD_ID } from "./cosmic-world";
import { buildMicroWorld, MICRO_ORIGIN_PORTAL_ENTITY_ID, MICRO_WORLD_ID } from "./micro-world";
import {
  buildOriginWorld,
  ORIGIN_COSMIC_PORTAL_ENTITY_ID,
  ORIGIN_MICRO_PORTAL_ENTITY_ID,
  ORIGIN_WORLD_ID,
} from "./origin-world";

export { COSMIC_WORLD_ID, MICRO_WORLD_ID, ORIGIN_WORLD_ID };

const DEMO_TIMESTAMP = "2026-12-30T00:00:00.000Z";

export function buildDemoWorldGraph(): WorldGraph {
  const originWorld = buildOriginWorld();
  const cosmicWorld = buildCosmicWorld();
  const microWorld = buildMicroWorld();

  const graph = WorldGraphSchema.parse({
    schemaVersion: 1,
    id: "reality-engine-demo-graph",
    rootWorldId: ORIGIN_WORLD_ID,
    title: "REALITY ENGINE Atlas",
    worlds: [originWorld, cosmicWorld, microWorld],
    portals: [
      {
        id: "portal-origin-to-cosmic",
        sourceWorldId: ORIGIN_WORLD_ID,
        targetWorldId: COSMIC_WORLD_ID,
        sourceEntityId: ORIGIN_COSMIC_PORTAL_ENTITY_ID,
        targetSpawnPosition: [12, 23, 54],
        label: "Cosmic World",
        relationship: "expands-to-macro",
        bidirectional: false,
        transition: "warp",
        color: "#60a5fa",
      },
      {
        id: "portal-origin-to-micro",
        sourceWorldId: ORIGIN_WORLD_ID,
        targetWorldId: MICRO_WORLD_ID,
        sourceEntityId: ORIGIN_MICRO_PORTAL_ENTITY_ID,
        targetSpawnPosition: [13, 6.2, 26.5],
        label: "Micro World",
        relationship: "descends-to-micro",
        bidirectional: false,
        transition: "fly-through",
        color: "#2dd4bf",
      },
      {
        id: "portal-cosmic-to-origin",
        sourceWorldId: COSMIC_WORLD_ID,
        targetWorldId: ORIGIN_WORLD_ID,
        sourceEntityId: COSMIC_ORIGIN_PORTAL_ENTITY_ID,
        targetSpawnPosition: [-4, 10.5, 25],
        label: "The Origin World",
        relationship: "returns-to-nexus",
        bidirectional: false,
        transition: "warp",
        color: "#d4a373",
      },
      {
        id: "portal-micro-to-origin",
        sourceWorldId: MICRO_WORLD_ID,
        targetWorldId: ORIGIN_WORLD_ID,
        sourceEntityId: MICRO_ORIGIN_PORTAL_ENTITY_ID,
        targetSpawnPosition: [4, 10.5, 25],
        label: "The Origin World",
        relationship: "returns-to-nexus",
        bidirectional: false,
        transition: "fly-through",
        color: "#d4a373",
      },
    ],
    createdAt: DEMO_TIMESTAMP,
    updatedAt: DEMO_TIMESTAMP,
  });

  const integrity = validateWorldGraphIntegrity(graph, { treatOrphansAsErrors: true });
  if (!integrity.valid) {
    const reasons = integrity.issues
      .filter((issue) => issue.severity === "error")
      .map((issue) => issue.message)
      .join("; ");
    throw new Error(`Demo WorldGraph failed integrity validation: ${reasons}`);
  }

  return graph;
}

export const DEMO_WORLD_GRAPH: WorldGraph = buildDemoWorldGraph();
