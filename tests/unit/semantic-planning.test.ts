import { describe, expect, it } from "vitest";
import {
  DefaultGenerationValidator,
  DeterministicDemoPlanner,
  DeterministicIntentClassifier,
  SemanticWorldPlanSchema,
  processGenerationInput,
} from "@/core/planning";

describe("SemanticWorldPlan validation & DeterministicDemoPlanner", () => {
  const classifier = new DeterministicIntentClassifier();
  const planner = new DeterministicDemoPlanner();
  const validator = new DefaultGenerationValidator();

  it("produces genuinely distinct valid plans for all six subject categories", async () => {
    const prompts = [
      "Explore the Milky Way galaxy.",
      "Explain the human heart.",
      "What is inside an atom?",
      "Explain how an earthquake happens.",
      "Explore the structure of a computer processor.",
      "Show how photosynthesis works.",
    ];

    const plans = [];
    for (const prompt of prompts) {
      const input = processGenerationInput({ prompt, seed: 42 });
      const intent = await classifier.classify(input);
      const plan = await planner.plan(input, intent);

      expect(SemanticWorldPlanSchema.safeParse(plan).success).toBe(true);
      expect(validator.validatePlan(plan).ok).toBe(true);
      expect(plan.plannerMetadata.deterministic).toBe(true);
      expect(plan.disclosure.isIllustrative).toBe(true);
      expect(plan.epistemicSummary.establishedFacts.length).toBeGreaterThan(0);
      expect(plan.epistemicSummary.illustrativeModels.length).toBeGreaterThan(0);
      plans.push(plan);
    }

    const categories = new Set(plans.map((p) => p.subjectCategory));
    const layouts = new Set(plans.map((p) => p.layoutStrategy));
    const titles = new Set(plans.map((p) => p.worldTitle));
    const entitySignatures = new Set(plans.map((p) => p.entities.map((e) => e.id).join(",")));

    expect(categories.size).toBe(6);
    expect(layouts.size).toBe(6);
    expect(titles.size).toBe(6);
    expect(entitySignatures.size).toBe(6);
  });

  it("rejects duplicate entity ids, invalid parent refs, self-loops, and parent cycles", async () => {
    const input = processGenerationInput({ prompt: "What is inside an atom?", seed: 7 });
    const intent = await classifier.classify(input);
    const valid = await planner.plan(input, intent);

    const dupEntities = {
      ...valid,
      entities: [valid.entities[0], valid.entities[0]],
    };
    expect(SemanticWorldPlanSchema.safeParse(dupEntities).success).toBe(false);

    const badParent = {
      ...valid,
      entities: valid.entities.map((entity, idx) =>
        idx === 1 ? { ...entity, parentId: "does-not-exist" } : entity,
      ),
    };
    expect(SemanticWorldPlanSchema.safeParse(badParent).success).toBe(false);

    const badRelationship = {
      ...valid,
      relationships: [
        ...valid.relationships,
        {
          id: "rel-broken",
          sourceEntityId: valid.entities[0]?.id ?? "a",
          targetEntityId: "missing-target",
          type: "connected-to" as const,
          label: "Broken link",
          epistemicStatus: "established-fact" as const,
        },
      ],
    };
    expect(SemanticWorldPlanSchema.safeParse(badRelationship).success).toBe(false);

    const selfLoopRel = {
      ...valid,
      relationships: [
        {
          id: "rel-self",
          sourceEntityId: valid.entities[0]?.id ?? "a",
          targetEntityId: valid.entities[0]?.id ?? "a",
          type: "related-to" as const,
          label: "Self link",
          epistemicStatus: "established-fact" as const,
        },
      ],
    };
    expect(SemanticWorldPlanSchema.safeParse(selfLoopRel).success).toBe(false);

    const firstId = valid.entities[0]?.id ?? "a";
    const secondId = valid.entities[1]?.id ?? "b";
    const parentCycle = {
      ...valid,
      entities: valid.entities.map((entity) => {
        if (entity.id === firstId) return { ...entity, parentId: secondId };
        if (entity.id === secondId) return { ...entity, parentId: firstId };
        return entity;
      }),
    };
    expect(SemanticWorldPlanSchema.safeParse(parentCycle).success).toBe(false);
  });

  it("rejects illustrative entities lacking disclosure metadata and external URLs", async () => {
    const input = processGenerationInput({ prompt: "Explore the Milky Way galaxy.", seed: 11 });
    const intent = await classifier.classify(input);
    const valid = await planner.plan(input, intent);

    const missingDisclosure = {
      ...valid,
      disclosure: { ...valid.disclosure, isIllustrative: false },
      entities: valid.entities.map((entity, idx) =>
        idx === 0
          ? {
              ...entity,
              epistemicStatus: "illustrative-model" as const,
              illustrativeDisclosure: undefined,
            }
          : entity,
      ),
    };
    expect(SemanticWorldPlanSchema.safeParse(missingDisclosure).success).toBe(false);

    const withExternalUrl = {
      ...valid,
      entities: valid.entities.map((entity, idx) =>
        idx === 0 ? { ...entity, sourceNote: "See https://example.com/model" } : entity,
      ),
    };
    expect(validator.validatePlan(withExternalUrl).ok).toBe(false);
  });

  it("discloses representative fallback honestly for category-matched topics outside curated templates", async () => {
    const input = processGenerationInput({ prompt: "Explore Jupiter and its storms", seed: 23 });
    const intent = await classifier.classify(input);
    const plan = await planner.plan(input, intent);

    expect(plan.subjectCategory).toBe("astronomy-space");
    expect(plan.disclosure.requiresExternalVerification).toBe(true);
    expect(plan.epistemicSummary.needsVerification.join(" ")).toContain(
      "representative category blueprint",
    );
  });

  it("prunes relationships safely when maxEntities truncates a plan", async () => {
    const input = processGenerationInput({
      prompt: "Explore the structure of a computer processor.",
      seed: 9,
      maxEntities: 3,
    });
    const intent = await classifier.classify(input);
    const plan = await planner.plan(input, intent);

    expect(plan.entities).toHaveLength(3);
    expect(SemanticWorldPlanSchema.safeParse(plan).success).toBe(true);
    const ids = new Set(plan.entities.map((entity) => entity.id));
    for (const rel of plan.relationships) {
      expect(ids.has(rel.sourceEntityId)).toBe(true);
      expect(ids.has(rel.targetEntityId)).toBe(true);
    }
  });
});
