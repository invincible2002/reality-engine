import { describe, expect, it, vi } from "vitest";
import { validateWorldGraphIntegrity } from "@/core/graph";
import {
  DeterministicDemoPlanner,
  DeterministicIntentClassifier,
  DeterministicWorldCompiler,
  processGenerationInput,
} from "@/core/planning";
import { WORLD_LIMITS } from "@/core/schema";

const FIXED_DATE = new Date("2026-12-30T10:00:00.000Z");

describe("DeterministicWorldCompiler", () => {
  const classifier = new DeterministicIntentClassifier();
  const planner = new DeterministicDemoPlanner();
  const compiler = new DeterministicWorldCompiler();

  it("compiles all eight demo prompts deterministically without calling Math.random", async () => {
    const randomSpy = vi.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("Math.random must not be called during deterministic compilation.");
    });

    try {
      const prompts = [
        "Explain the human heart.",
        "Explore the Milky Way galaxy.",
        "Show how photosynthesis works.",
        "What is inside an atom?",
        "Explore the human nervous system.",
        "Explain how an earthquake happens.",
        "Show the lifecycle of a butterfly.",
        "Explore the structure of a computer processor.",
      ];

      for (const prompt of prompts) {
        const input = processGenerationInput({ prompt, seed: 2026 });
        const intent = await classifier.classify(input);
        const plan = await planner.plan(input, intent);

        const first = compiler.compile(plan, { seedOverride: 2026, clock: () => FIXED_DATE });
        const second = compiler.compile(plan, { seedOverride: 2026, clock: () => FIXED_DATE });

        expect(first.ok).toBe(true);
        expect(second.ok).toBe(true);
        expect(first).toEqual(second);

        if (first.ok) {
          const integrity = validateWorldGraphIntegrity(first.graph, {
            treatOrphansAsErrors: true,
          });
          expect(integrity.valid).toBe(true);
          expect(first.graph.worlds).toHaveLength(2);
          expect(first.graph.portals).toHaveLength(1);

          for (const world of first.graph.worlds) {
            expect(world.entities.length).toBeLessThanOrEqual(WORLD_LIMITS.MAX_ENTITIES_PER_WORLD);
            for (const entity of world.entities) {
              expect(Object.keys(entity.metadata ?? {}).length).toBeLessThanOrEqual(
                WORLD_LIMITS.MAX_METADATA_KEYS,
              );
              const [x, y, z] = entity.transform.position;
              expect(Math.abs(x)).toBeLessThanOrEqual(WORLD_LIMITS.MAX_WORLD_BOUND);
              expect(Math.abs(y)).toBeLessThanOrEqual(WORLD_LIMITS.MAX_WORLD_BOUND);
              expect(Math.abs(z)).toBeLessThanOrEqual(WORLD_LIMITS.MAX_WORLD_BOUND);
            }
          }
        }
      }
    } finally {
      randomSpy.mockRestore();
    }
  });

  it("rejects unsupported geometry in strict mode and falls back safely with warning when allowed", async () => {
    const input = processGenerationInput({ prompt: "What is inside an atom?", seed: 100 });
    const intent = await classifier.classify(input);
    const plan = await planner.plan(input, intent);

    const unsupportedPlan = {
      ...plan,
      entities: plan.entities.map((entity, idx) =>
        idx === 0 ? { ...entity, geometrySuggestion: "klein-bottle" } : entity,
      ),
    };

    const strictResult = compiler.compile(unsupportedPlan, {
      strictGeometry: true,
      clock: () => FIXED_DATE,
    });
    expect(strictResult.ok).toBe(false);
    if (!strictResult.ok) {
      expect(strictResult.errors[0]?.code).toBe("UNSUPPORTED_GEOMETRY");
    }

    const fallbackResult = compiler.compile(unsupportedPlan, {
      strictGeometry: false,
      clock: () => FIXED_DATE,
    });
    expect(fallbackResult.ok).toBe(true);
    if (fallbackResult.ok) {
      expect(fallbackResult.warnings.some((w) => w.code === "GEOMETRY_FALLBACK")).toBe(true);
      expect(fallbackResult.graph.worlds[0]?.entities[0]?.geometry).toBe("octahedron");
    }
  });

  it("rejects duplicate ids, broken relationships, and external URLs", async () => {
    const input = processGenerationInput({ prompt: "Explain the human heart.", seed: 55 });
    const intent = await classifier.classify(input);
    const plan = await planner.plan(input, intent);

    const duplicateIds = {
      ...plan,
      entities: [plan.entities[0]!, plan.entities[0]!],
    };
    const dupResult = compiler.compile(duplicateIds, { clock: () => FIXED_DATE });
    expect(dupResult.ok).toBe(false);

    const badRel = {
      ...plan,
      relationships: [
        {
          id: "rel-missing",
          sourceEntityId: plan.entities[0]!.id,
          targetEntityId: "ghost-entity",
          type: "connected-to" as const,
          label: "Invalid",
          epistemicStatus: "established-fact" as const,
        },
      ],
    };
    const relResult = compiler.compile(badRel, { clock: () => FIXED_DATE });
    expect(relResult.ok).toBe(false);

    const urlPlan = {
      ...plan,
      worldDescription: "Visit https://untrusted.example/scene",
    };
    const urlResult = compiler.compile(urlPlan, { clock: () => FIXED_DATE });
    expect(urlResult.ok).toBe(false);
  });

  it("supports compiling a single world when includeCompanionWorld is false", async () => {
    const input = processGenerationInput({
      prompt: "Show the lifecycle of a butterfly.",
      seed: 314,
    });
    const intent = await classifier.classify(input);
    const plan = await planner.plan(input, intent);

    const result = compiler.compile(plan, {
      includeCompanionWorld: false,
      clock: () => FIXED_DATE,
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.graph.worlds).toHaveLength(1);
      expect(result.graph.portals).toHaveLength(0);
    }
  });
});
