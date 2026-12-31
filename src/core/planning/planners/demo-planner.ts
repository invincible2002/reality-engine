import { hashSeed } from "@/core/procedural";
import type { GenerationInput, GenerationIntent } from "../schema/input";
import {
  SemanticWorldPlanSchema,
  type SemanticEntityPlan,
  type SemanticWorldPlan,
} from "../schema/plan";
import { PipelineError, type PlanningOptions, type WorldPlanningService } from "../types";
import { DEMO_BLUEPRINTS, getBlueprintByCategory, type DemoBlueprint } from "./blueprints";

function pruneEntitiesForLimit(
  entities: readonly SemanticEntityPlan[],
  maxEntities: number | undefined,
): SemanticEntityPlan[] {
  const limit = maxEntities ?? entities.length;
  const sliced = entities.slice(0, Math.max(1, limit));
  const keptIds = new Set(sliced.map((entity) => entity.id));

  return sliced.map((entity) => {
    const validParentId =
      entity.parentId && keptIds.has(entity.parentId) ? entity.parentId : undefined;
    const validRelated = entity.relatedEntityIds.filter(
      (relatedId) => relatedId !== entity.id && keptIds.has(relatedId),
    );

    const { parentId: _omittedParent, ...rest } = entity;
    void _omittedParent;
    return {
      ...rest,
      ...(validParentId ? { parentId: validParentId } : {}),
      relatedEntityIds: validRelated,
    };
  });
}

function buildPlanId(templateId: string, seed: number): string {
  const suffix = seed.toString(16).slice(0, 8);
  return `plan-${templateId}-${suffix}`.slice(0, 64).replace(/-+$/g, "");
}

function selectBlueprint(intent: GenerationIntent): DemoBlueprint {
  if (intent.matchedTemplateId) {
    const exact = DEMO_BLUEPRINTS[intent.matchedTemplateId];
    if (exact) {
      return exact;
    }
  }
  if (intent.subjectCategory === "unsupported" || intent.subjectCategory === "ambiguous") {
    throw new PipelineError({
      code: intent.subjectCategory === "ambiguous" ? "AMBIGUOUS_PROMPT" : "UNSUPPORTED_SUBJECT",
      stage: "planning",
      message:
        intent.clarificationReason ??
        "This subject is not supported by the deterministic demonstration planner.",
      retryable: false,
    });
  }
  return getBlueprintByCategory(intent.subjectCategory);
}

/**
 * Deterministic demonstration planner validating the SemanticWorldPlan pipeline
 * across six distinct scientific and educational domains without calling external AI APIs.
 */
export class DeterministicDemoPlanner implements WorldPlanningService {
  readonly provider = "deterministic-demo" as const;
  readonly deterministic = true;

  async plan(
    input: GenerationInput,
    intent: GenerationIntent,
    options?: PlanningOptions,
  ): Promise<SemanticWorldPlan> {
    if (options?.signal?.aborted) {
      throw new PipelineError({
        code: "ABORTED",
        stage: "planning",
        message: "World planning was cancelled.",
        retryable: true,
      });
    }

    if (intent.subjectCategory === "unsupported") {
      throw new PipelineError({
        code: "UNSUPPORTED_SUBJECT",
        stage: "planning",
        message:
          intent.clarificationReason ??
          "The offline planner only covers astronomy, human biology, atomic structure, earth science, computing processors, and ecology.",
        retryable: false,
      });
    }

    if (intent.subjectCategory === "ambiguous") {
      throw new PipelineError({
        code: "AMBIGUOUS_PROMPT",
        stage: "planning",
        message:
          intent.clarificationReason ??
          "Please clarify the specific subject or system you want to explore.",
        retryable: false,
      });
    }

    const blueprint = selectBlueprint(intent);
    const lowerPrompt = input.normalizedPrompt.toLowerCase();
    const matchedDirectHint = blueprint.matchHintKeywords.some((keyword) =>
      lowerPrompt.includes(keyword),
    );

    const prunedEntities = pruneEntitiesForLimit(blueprint.entities, input.maxEntities);
    const keptEntityIds = new Set(prunedEntities.map((entity) => entity.id));
    const prunedRelationships = blueprint.relationships.filter(
      (rel) => keptEntityIds.has(rel.sourceEntityId) && keptEntityIds.has(rel.targetEntityId),
    );

    const needsVerification = matchedDirectHint
      ? [...blueprint.epistemicSummary.needsVerification]
      : [
          `Prompt "${input.normalizedPrompt}" mapped to representative category blueprint "${blueprint.title}"; verify topic-specific details externally.`,
          ...blueprint.epistemicSummary.needsVerification,
        ].slice(0, 20);

    const scientificNotice = matchedDirectHint
      ? blueprint.disclosure.scientificNotice
      : `${blueprint.disclosure.scientificNotice} Because no AI provider is connected, this uses a representative ${blueprint.category} demonstration blueprint.`;

    const mergedConcepts = Array.from(
      new Set([...blueprint.relatedConcepts, ...intent.contextualConcepts]),
    ).slice(0, 12);

    const seed = input.seed ?? hashSeed(input.normalizedPrompt);
    const rawPlan = {
      schemaVersion: 1 as const,
      id: buildPlanId(blueprint.templateId, seed),
      originalQuestion: input.normalizedPrompt,
      mainSubject: intent.mainSubject,
      subjectCategory: blueprint.category,
      intent: intent.kind,
      worldTitle: blueprint.title,
      worldDescription: blueprint.summary,
      explorationObjectives: [...blueprint.explorationObjectives],
      epistemicSummary: {
        establishedFacts: [...blueprint.epistemicSummary.establishedFacts],
        proposedVisuals: [...blueprint.epistemicSummary.proposedVisuals],
        illustrativeModels: [...blueprint.epistemicSummary.illustrativeModels],
        needsVerification,
      },
      disclosure: {
        ...blueprint.disclosure,
        scientificNotice,
        requiresExternalVerification:
          blueprint.disclosure.requiresExternalVerification || !matchedDirectHint,
      },
      suggestedDepth: blueprint.suggestedDepth,
      layoutStrategy: blueprint.layoutStrategy,
      atmosphereMood: input.preferredMood ?? blueprint.atmosphereMood,
      lightingNotes: blueprint.lightingNotes,
      colorPalette: { ...blueprint.colorPalette },
      entities: prunedEntities,
      relationships: prunedRelationships,
      relatedConcepts: mergedConcepts,
      interactiveOpportunities: [...blueprint.interactiveOpportunities],
      portalSuggestions: blueprint.portalSuggestions.map((portal) => ({ ...portal })),
      plannerMetadata: {
        provider: this.provider,
        deterministic: true,
        disclaimer:
          "Generated deterministically from a curated offline demonstration blueprint; no external AI reasoning or live research was performed.",
        templateId: blueprint.templateId,
      },
    };

    const parsed = SemanticWorldPlanSchema.safeParse(rawPlan);
    if (!parsed.success) {
      throw new PipelineError({
        code: "INVALID_PLAN",
        stage: "planning",
        message: parsed.error.issues[0]?.message ?? "Generated semantic plan failed validation.",
        issues: parsed.error.issues.map((issue) => ({
          code: "INVALID_PLAN",
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    return parsed.data;
  }
}
