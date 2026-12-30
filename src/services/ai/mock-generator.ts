import {
  GenerationJobSchema,
  GenerationRequestSchema,
  WORLD_LIMITS,
  WorldGraphSchema,
  type AtmosphereMood,
  type EntityGeometryKind,
  type GenerationJob,
  type GenerationRequest,
  type WorldEntity,
  type WorldEnvironment,
  type WorldGraph,
  type WorldSpec,
} from "@/core/schema";
import type { GenerationOptions, GenerationResult, WorldGenerator } from "./types";

const MOOD_PRESETS: Record<AtmosphereMood, WorldEnvironment> = {
  dawn: {
    mood: "dawn",
    backgroundColor: "#1f2438",
    fogColor: "#3a3552",
    fogNear: 18,
    fogFar: 95,
    ambientIntensity: 0.55,
    keyLightColor: "#ffd2a1",
    keyLightIntensity: 1.6,
  },
  daylight: {
    mood: "daylight",
    backgroundColor: "#d9e8f5",
    fogColor: "#d9e8f5",
    fogNear: 25,
    fogFar: 120,
    ambientIntensity: 0.7,
    keyLightColor: "#fff8eb",
    keyLightIntensity: 1.8,
  },
  dusk: {
    mood: "dusk",
    backgroundColor: "#1c162b",
    fogColor: "#382447",
    fogNear: 16,
    fogFar: 90,
    ambientIntensity: 0.45,
    keyLightColor: "#ff9d76",
    keyLightIntensity: 1.5,
  },
  night: {
    mood: "night",
    backgroundColor: "#0a1020",
    fogColor: "#111a33",
    fogNear: 14,
    fogFar: 80,
    ambientIntensity: 0.35,
    keyLightColor: "#9cc3ff",
    keyLightIntensity: 1.25,
  },
  cosmic: {
    mood: "cosmic",
    backgroundColor: "#070914",
    fogColor: "#0f1530",
    fogNear: 20,
    fogFar: 110,
    ambientIntensity: 0.4,
    keyLightColor: "#b4d4ff",
    keyLightIntensity: 1.5,
  },
  mist: {
    mood: "mist",
    backgroundColor: "#cad4da",
    fogColor: "#c5d1d9",
    fogNear: 10,
    fogFar: 55,
    ambientIntensity: 0.65,
    keyLightColor: "#f1f6fa",
    keyLightIntensity: 1.2,
  },
};

const GEOMETRY_CYCLE: readonly EntityGeometryKind[] = [
  "icosahedron",
  "octahedron",
  "torus",
  "cylinder",
  "box",
  "sphere",
  "cone",
];

const PALETTE = ["#38bdf8", "#818cf8", "#34d399", "#fbbf24", "#f472b6", "#60a5fa"] as const;

function hashPrompt(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toSlug(value: string, maxLength = 32): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return cleaned.length > 0 ? cleaned : "world";
}

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

function pick<T>(items: readonly T[], index: number): T {
  const item = items[index % items.length];
  if (item === undefined) {
    throw new Error("Cannot pick from an empty collection.");
  }
  return item;
}

function buildEntities(
  prefix: string,
  count: number,
  seed: number,
  includePortalAnchor: boolean,
): WorldEntity[] {
  const rand = createPrng(seed);
  const clampedCount = Math.max(1, Math.min(count, WORLD_LIMITS.MAX_ENTITIES_PER_WORLD));
  const entities: WorldEntity[] = [];

  for (let i = 0; i < clampedCount; i += 1) {
    const isAnchor = includePortalAnchor && i === clampedCount - 1;
    const angle = (i / clampedCount) * Math.PI * 2;
    const radius = isAnchor ? 7.5 : 3 + rand() * 7;
    const y = isAnchor ? 1.5 : roundTo2(rand() * 3.5);
    const scaleValue = isAnchor ? 1.2 : roundTo2(0.75 + rand() * 1.4);
    const color = pick(PALETTE, i + (seed % PALETTE.length));

    entities.push({
      id: isAnchor ? `${prefix}-portal` : `${prefix}-node-${i + 1}`,
      label: isAnchor ? "Linked Realm Portal" : `Concept Node ${i + 1}`,
      category: isAnchor ? "portal-anchor" : i === 0 ? "landmark" : "artifact",
      geometry: isAnchor ? "torus" : pick(GEOMETRY_CYCLE, i),
      transform: {
        position: [roundTo2(Math.cos(angle) * radius), y, roundTo2(Math.sin(angle) * radius)],
        rotation: [0, roundTo2(angle), 0],
        scale: [scaleValue, scaleValue, scaleValue],
      },
      material: {
        color,
        emissive: isAnchor ? color : undefined,
        emissiveIntensity: isAnchor ? 1.1 : 0.15,
        metalness: isAnchor ? 0.5 : 0.2,
        roughness: isAnchor ? 0.25 : 0.55,
        opacity: 1,
        wireframe: false,
      },
      interactive: true,
      description: isAnchor
        ? "Deterministic anchor linking to a companion exploration realm."
        : `Deterministic placeholder node generated offline from seed ${seed}.`,
    });
  }

  return entities;
}

export interface MockGeneratorConfig {
  readonly clock?: () => Date;
  readonly defaultEntityCount?: number;
}

/**
 * Deterministic, offline WorldGenerator for local development and testing.
 * Produces validated two-world interconnected graphs without calling external AI APIs.
 */
export class MockGenerator implements WorldGenerator {
  readonly provider = "mock" as const;
  private readonly clock: () => Date;
  private readonly defaultEntityCount: number;

  constructor(config: MockGeneratorConfig = {}) {
    this.clock = config.clock ?? (() => new Date());
    this.defaultEntityCount = config.defaultEntityCount ?? 5;
  }

  async generate(
    rawRequest: GenerationRequest,
    options?: GenerationOptions,
  ): Promise<GenerationResult> {
    if (options?.signal?.aborted) {
      throw new DOMException("Generation aborted.", "AbortError");
    }

    const request = GenerationRequestSchema.parse(rawRequest);
    const nowIso = this.clock().toISOString();
    const seed = request.seed ?? hashPrompt(request.prompt);
    const slug = toSlug(request.prompt, 24);
    const mood: AtmosphereMood = request.preferredMood ?? "cosmic";
    const entityCount = Math.max(
      2,
      Math.min(request.maxEntities ?? this.defaultEntityCount, WORLD_LIMITS.MAX_ENTITIES_PER_WORLD),
    );

    options?.onProgress?.(25, "generating");

    const graphId = `graph-${slug}-${seed.toString(16).slice(0, 8)}`;
    const rootWorldId = `world-${slug}-origin`;
    const linkedWorldId = `world-${slug}-context`;
    const jobId = `job-${seed.toString(16).slice(0, 12)}`;

    const rootWorld: WorldSpec = {
      schemaVersion: 1,
      id: rootWorldId,
      title: `Origin: ${request.prompt.slice(0, 60)}`,
      summary: `Deterministic mock world generated from the prompt "${request.prompt}".`,
      sourceQuestion: request.prompt,
      seed,
      themeTags: ["mock", "deterministic", mood],
      environment: MOOD_PRESETS[mood],
      camera: {
        position: [0, 7, 16],
        target: [0, 1, 0],
        fov: 50,
      },
      entities: buildEntities("origin", entityCount, seed, true),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const linkedSeed = (seed + 1337) >>> 0;
    const linkedMood: AtmosphereMood = mood === "cosmic" ? "dusk" : "night";
    const linkedWorld: WorldSpec = {
      schemaVersion: 1,
      id: linkedWorldId,
      title: `Context: ${request.prompt.slice(0, 58)}`,
      summary: `Companion exploration realm linked from "${rootWorld.title}".`,
      sourceQuestion: request.prompt,
      seed: linkedSeed,
      themeTags: ["mock", "linked", linkedMood],
      environment: MOOD_PRESETS[linkedMood],
      camera: {
        position: [0, 6, 14],
        target: [0, 1, 0],
        fov: 50,
      },
      entities: buildEntities("context", Math.max(1, entityCount - 1), linkedSeed, false),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    options?.onProgress?.(75, "validating");

    const graph: WorldGraph = WorldGraphSchema.parse({
      schemaVersion: 1,
      id: graphId,
      rootWorldId,
      title: request.prompt.slice(0, WORLD_LIMITS.MAX_LABEL_LENGTH),
      worlds: [rootWorld, linkedWorld],
      portals: [
        {
          id: `portal-${slug}-01`,
          sourceWorldId: rootWorldId,
          targetWorldId: linkedWorldId,
          sourceEntityId: "origin-portal",
          targetSpawnPosition: [0, 2, 10],
          label: "Explore deeper context",
          relationship: "deepens",
          bidirectional: true,
          transition: "fly-through",
          color: "#38bdf8",
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const job: GenerationJob = GenerationJobSchema.parse({
      id: jobId,
      status: "completed",
      provider: this.provider,
      request,
      resultGraphId: graph.id,
      progress: 100,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: nowIso,
    });

    options?.onProgress?.(100, "completed");

    return { job, graph };
  }
}
