import { describe, expect, it } from "vitest";
import {
  GenerationJobSchema,
  PortalEdgeSchema,
  WORLD_LIMITS,
  WorldEntitySchema,
  WorldGraphSchema,
  WorldSpecSchema,
} from "@/core/schema";

const NOW = "2026-12-29T12:00:00.000Z";

function makeEntity(overrides: Record<string, unknown> = {}) {
  return {
    id: "entity-1",
    label: "Crystal Spire",
    category: "landmark",
    geometry: "octahedron",
    transform: {
      position: [0, 2, 0],
    },
    material: {
      color: "#38bdf8",
    },
    ...overrides,
  };
}

function makeWorld(id: string, entityIds: string[] = ["entity-1"]) {
  return {
    schemaVersion: 1 as const,
    id,
    title: `World ${id}`,
    summary: "A validated test realm.",
    sourceQuestion: "How do stars form?",
    seed: 42,
    environment: {
      mood: "cosmic",
      backgroundColor: "#070914",
      fogColor: "#0f1530",
      fogNear: 15,
      fogFar: 90,
      keyLightColor: "#b4d4ff",
    },
    camera: {
      position: [0, 6, 14],
      target: [0, 1, 0],
    },
    entities: entityIds.map((entityId) => makeEntity({ id: entityId })),
    createdAt: NOW,
    updatedAt: NOW,
  };
}

describe("WorldEntitySchema", () => {
  it("parses valid entity and applies defaults", () => {
    const parsed = WorldEntitySchema.parse(makeEntity());
    expect(parsed.transform.rotation).toEqual([0, 0, 0]);
    expect(parsed.transform.scale).toEqual([1, 1, 1]);
    expect(parsed.material.opacity).toBe(1);
    expect(parsed.interactive).toBe(false);
  });

  it("rejects invalid hex color, out-of-bounds position, and unknown properties", () => {
    expect(
      WorldEntitySchema.safeParse(makeEntity({ material: { color: "sky-blue" } })).success,
    ).toBe(false);

    expect(
      WorldEntitySchema.safeParse(
        makeEntity({ transform: { position: [WORLD_LIMITS.MAX_WORLD_BOUND + 1, 0, 0] } }),
      ).success,
    ).toBe(false);

    expect(
      WorldEntitySchema.safeParse(makeEntity({ transform: { position: [Number.NaN, 0, 0] } }))
        .success,
    ).toBe(false);

    expect(WorldEntitySchema.safeParse(makeEntity({ injectedScript: "alert(1)" })).success).toBe(
      false,
    );
  });

  it("rejects metadata exceeding MAX_METADATA_KEYS", () => {
    const metadata: Record<string, string> = {};
    for (let i = 0; i < WORLD_LIMITS.MAX_METADATA_KEYS + 1; i += 1) {
      metadata[`k${i}`] = "v";
    }
    expect(WorldEntitySchema.safeParse(makeEntity({ metadata })).success).toBe(false);
  });
});

describe("WorldSpecSchema", () => {
  it("validates a well-formed world", () => {
    const parsed = WorldSpecSchema.parse(makeWorld("world-alpha", ["a", "b"]));
    expect(parsed.entities).toHaveLength(2);
    expect(parsed.themeTags).toEqual([]);
  });

  it("rejects fogFar <= fogNear, empty entities, and duplicate entity ids", () => {
    const invalidFog = makeWorld("world-fog");
    invalidFog.environment.fogNear = 50;
    invalidFog.environment.fogFar = 50;
    expect(WorldSpecSchema.safeParse(invalidFog).success).toBe(false);

    const emptyEntities = makeWorld("world-empty", []);
    expect(WorldSpecSchema.safeParse(emptyEntities).success).toBe(false);

    const dupEntities = makeWorld("world-dup", ["same", "same"]);
    expect(WorldSpecSchema.safeParse(dupEntities).success).toBe(false);
  });
});

describe("PortalEdgeSchema", () => {
  it("accepts distinct worlds and rejects self-loops", () => {
    expect(
      PortalEdgeSchema.safeParse({
        id: "portal-1",
        sourceWorldId: "world-a",
        targetWorldId: "world-b",
        label: "Next realm",
        relationship: "deepens",
      }).success,
    ).toBe(true);

    expect(
      PortalEdgeSchema.safeParse({
        id: "portal-self",
        sourceWorldId: "world-a",
        targetWorldId: "world-a",
        label: "Loop",
        relationship: "loops",
      }).success,
    ).toBe(false);
  });
});

describe("WorldGraphSchema", () => {
  it("validates referential integrity across worlds and portals", () => {
    const graph = {
      schemaVersion: 1 as const,
      id: "graph-1",
      rootWorldId: "world-a",
      title: "Stellar Genesis",
      worlds: [makeWorld("world-a", ["portal-a"]), makeWorld("world-b", ["core-b"])],
      portals: [
        {
          id: "portal-1",
          sourceWorldId: "world-a",
          targetWorldId: "world-b",
          sourceEntityId: "portal-a",
          label: "Enter core",
          relationship: "deepens",
        },
      ],
      createdAt: NOW,
      updatedAt: NOW,
    };

    expect(WorldGraphSchema.safeParse(graph).success).toBe(true);
    expect(WorldGraphSchema.safeParse({ ...graph, rootWorldId: "world-missing" }).success).toBe(
      false,
    );
    expect(
      WorldGraphSchema.safeParse({
        ...graph,
        portals: [{ ...graph.portals[0], targetWorldId: "world-missing" }],
      }).success,
    ).toBe(false);
    expect(
      WorldGraphSchema.safeParse({
        ...graph,
        portals: [{ ...graph.portals[0], sourceEntityId: "non-existent" }],
      }).success,
    ).toBe(false);
    expect(
      WorldGraphSchema.safeParse({
        ...graph,
        worlds: [makeWorld("world-a"), makeWorld("world-a")],
      }).success,
    ).toBe(false);
    expect(
      WorldGraphSchema.safeParse({
        ...graph,
        portals: [graph.portals[0], graph.portals[0]],
      }).success,
    ).toBe(false);
  });
});

describe("GenerationJobSchema", () => {
  const baseRequest = { prompt: "Explain quantum entanglement" };

  it("enforces consistent terminal and active job states", () => {
    expect(
      GenerationJobSchema.safeParse({
        id: "job-1",
        status: "queued",
        provider: "mock",
        request: baseRequest,
        progress: 0,
        createdAt: NOW,
        updatedAt: NOW,
      }).success,
    ).toBe(true);

    expect(
      GenerationJobSchema.safeParse({
        id: "job-2",
        status: "completed",
        provider: "mock",
        request: baseRequest,
        resultGraphId: "graph-1",
        progress: 100,
        createdAt: NOW,
        updatedAt: NOW,
        completedAt: NOW,
      }).success,
    ).toBe(true);

    expect(
      GenerationJobSchema.safeParse({
        id: "job-3",
        status: "failed",
        provider: "mock",
        request: baseRequest,
        error: { code: "TIMEOUT", message: "Upstream timed out", retryable: true },
        progress: 40,
        createdAt: NOW,
        updatedAt: NOW,
        completedAt: NOW,
      }).success,
    ).toBe(true);

    // Invalid combinations
    expect(
      GenerationJobSchema.safeParse({
        id: "job-bad-complete",
        status: "completed",
        provider: "mock",
        request: baseRequest,
        progress: 80,
        createdAt: NOW,
        updatedAt: NOW,
        completedAt: NOW,
      }).success,
    ).toBe(false);

    expect(
      GenerationJobSchema.safeParse({
        id: "job-bad-failed",
        status: "failed",
        provider: "mock",
        request: baseRequest,
        progress: 10,
        createdAt: NOW,
        updatedAt: NOW,
        completedAt: NOW,
      }).success,
    ).toBe(false);

    expect(
      GenerationJobSchema.safeParse({
        id: "job-bad-queued",
        status: "queued",
        provider: "mock",
        request: baseRequest,
        resultGraphId: "graph-1",
        progress: 0,
        createdAt: NOW,
        updatedAt: NOW,
      }).success,
    ).toBe(false);
  });
});
