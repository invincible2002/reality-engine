import { z } from "zod";
import {
  AtmosphereMoodSchema,
  EntityCategorySchema,
  EntityIdSchema,
  HexColorSchema,
  IdentifierSchema,
  PortalTransitionKindSchema,
  WORLD_LIMITS,
} from "@/core/schema";
import {
  EntityRelationshipTypeSchema,
  ExplorationIntentKindSchema,
  SupportedSubjectCategorySchema,
} from "./input";

export const EpistemicStatusSchema = z.enum([
  "established-fact",
  "proposed-visual",
  "illustrative-model",
  "needs-verification",
]);

export const ConfidenceLevelSchema = z.enum(["high", "medium", "low", "unverified"]);

export const PlacementIntentSchema = z.enum([
  "center",
  "ring",
  "orbit",
  "layered",
  "helix",
  "cluster",
  "linear-flow",
  "grid",
  "portal",
]);

export const LayoutStrategySchema = z.enum([
  "orbital",
  "spiral",
  "layered-vertical",
  "grid",
  "linear-flow",
  "ring",
  "cluster",
  "branching",
]);

export const MaterialFinishSchema = z.enum([
  "matte",
  "metallic",
  "glass",
  "emissive",
  "organic",
  "mineral",
  "luminous-core",
]);

export const ScaleHintSchema = z.enum(["micro", "small", "medium", "large", "dominant"]);

export const ExplorationDepthSchema = z.enum(["overview", "intermediate", "detailed"]);

const GEOMETRY_TOKEN_PATTERN = /^[a-z][a-z0-9-]{0,39}$/;

export const GeometrySuggestionSchema = z
  .string()
  .trim()
  .regex(
    GEOMETRY_TOKEN_PATTERN,
    "Geometry suggestion must be a lowercase kebab-case token (max 40 chars).",
  );

export const MaterialSuggestionSchema = z.strictObject({
  finish: MaterialFinishSchema,
  color: HexColorSchema,
  emissive: HexColorSchema.optional(),
  emissiveIntensity: z.number().finite().min(0).max(4).optional(),
  opacity: z.number().finite().min(0.1).max(1).optional(),
  wireframe: z.boolean().optional(),
});

export const EntityAnimationHintSchema = z.strictObject({
  floatAmplitude: z.number().finite().min(0).max(1.5).optional(),
  floatSpeed: z.number().finite().min(0).max(3).optional(),
  spinSpeed: z.number().finite().min(-3).max(3).optional(),
  orbitSpeed: z.number().finite().min(-2).max(2).optional(),
  orbitInclination: z.number().finite().min(-1.2).max(1.2).optional(),
  hasRings: z.boolean().optional(),
  ringColor: HexColorSchema.optional(),
  ringInnerScale: z.number().finite().min(1.05).max(3).optional(),
  ringOuterScale: z.number().finite().min(1.2).max(4.5).optional(),
});

export const SemanticEntityPlanSchema = z.strictObject({
  id: EntityIdSchema,
  name: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
  category: EntityCategorySchema,
  description: z.string().trim().min(1).max(WORLD_LIMITS.MAX_DESCRIPTION_LENGTH),
  classification: z.string().trim().min(1).max(80),
  parentId: EntityIdSchema.optional(),
  relatedEntityIds: z.array(EntityIdSchema).max(16).default([]),
  placementIntent: PlacementIntentSchema,
  geometrySuggestion: GeometrySuggestionSchema,
  materialSuggestion: MaterialSuggestionSchema,
  scaleHint: ScaleHintSchema,
  orbitIndex: z.number().int().min(0).max(20).optional(),
  layerIndex: z.number().int().min(-5).max(10).optional(),
  interactive: z.boolean().default(true),
  educationalInfo: z.string().trim().min(1).max(600),
  epistemicStatus: EpistemicStatusSchema,
  confidence: ConfidenceLevelSchema,
  sourceNote: z.string().trim().min(1).max(240).optional(),
  illustrativeDisclosure: z.string().trim().min(1).max(240).optional(),
  animationHint: EntityAnimationHintSchema.optional(),
});

export const SemanticRelationshipSchema = z
  .strictObject({
    id: IdentifierSchema,
    sourceEntityId: EntityIdSchema,
    targetEntityId: EntityIdSchema,
    type: EntityRelationshipTypeSchema,
    label: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
    epistemicStatus: EpistemicStatusSchema,
    notes: z.string().trim().min(1).max(240).optional(),
  })
  .refine((rel) => rel.sourceEntityId !== rel.targetEntityId, {
    message: "Relationship cannot reference the same entity as both source and target.",
    path: ["targetEntityId"],
  });

export const PortalSuggestionSchema = z.strictObject({
  id: IdentifierSchema,
  label: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
  targetConcept: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
  relationship: z.string().trim().min(1).max(64),
  transition: PortalTransitionKindSchema.default("fly-through"),
  color: HexColorSchema,
  targetMood: AtmosphereMoodSchema,
  summary: z.string().trim().min(1).max(600),
});

export const EpistemicSummarySchema = z.strictObject({
  establishedFacts: z.array(z.string().trim().min(1).max(300)).max(20),
  proposedVisuals: z.array(z.string().trim().min(1).max(300)).max(20),
  illustrativeModels: z.array(z.string().trim().min(1).max(300)).max(20),
  needsVerification: z.array(z.string().trim().min(1).max(300)).max(20),
});

export const DisclosureMetadataSchema = z.strictObject({
  isIllustrative: z.boolean(),
  scientificNotice: z.string().trim().min(1).max(500),
  scaleNotice: z.string().trim().min(1).max(300),
  requiresExternalVerification: z.boolean(),
});

export const PlanColorPaletteSchema = z.strictObject({
  primary: HexColorSchema,
  secondary: HexColorSchema,
  accent: HexColorSchema,
  background: HexColorSchema,
  fog: HexColorSchema,
});

export const PlannerMetadataSchema = z.strictObject({
  provider: z.string().trim().min(1).max(64),
  deterministic: z.boolean(),
  disclaimer: z.string().trim().min(1).max(300),
  templateId: z.string().trim().min(1).max(64).optional(),
});

function detectParentCycles(entities: readonly SemanticEntityPlan[]): string[] {
  const parentMap = new Map<string, string>();
  for (const entity of entities) {
    if (entity.parentId) {
      parentMap.set(entity.id, entity.parentId);
    }
  }

  const cycleNodes: string[] = [];
  for (const entity of entities) {
    const visited = new Set<string>([entity.id]);
    let current = parentMap.get(entity.id);
    while (current) {
      if (visited.has(current)) {
        cycleNodes.push(entity.id);
        break;
      }
      visited.add(current);
      current = parentMap.get(current);
    }
  }

  return cycleNodes;
}

export const CitationSchema = z.strictObject({
  title: z.string().trim().min(1).max(160),
  url: z.url().refine((value) => value.startsWith("https://"), "Citation URL must use https://."),
});

export const SemanticWorldPlanSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    id: IdentifierSchema,
    originalQuestion: z.string().trim().min(3).max(WORLD_LIMITS.MAX_PROMPT_LENGTH),
    mainSubject: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
    subjectCategory: SupportedSubjectCategorySchema,
    intent: ExplorationIntentKindSchema,
    worldTitle: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
    worldDescription: z.string().trim().min(1).max(WORLD_LIMITS.MAX_DESCRIPTION_LENGTH),
    explorationObjectives: z.array(z.string().trim().min(1).max(200)).min(1).max(8),
    epistemicSummary: EpistemicSummarySchema,
    disclosure: DisclosureMetadataSchema,
    suggestedDepth: ExplorationDepthSchema,
    layoutStrategy: LayoutStrategySchema,
    atmosphereMood: AtmosphereMoodSchema,
    lightingNotes: z.string().trim().min(1).max(400),
    colorPalette: PlanColorPaletteSchema,
    entities: z.array(SemanticEntityPlanSchema).min(1).max(WORLD_LIMITS.MAX_ENTITIES_PER_WORLD),
    relationships: z
      .array(SemanticRelationshipSchema)
      .max(WORLD_LIMITS.MAX_ENTITIES_PER_WORLD * 2)
      .default([]),
    relatedConcepts: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
    interactiveOpportunities: z.array(z.string().trim().min(1).max(160)).max(10).default([]),
    portalSuggestions: z.array(PortalSuggestionSchema).max(6).default([]),
    citations: z.array(CitationSchema).max(10).optional(),
    plannerMetadata: PlannerMetadataSchema,
  })
  .superRefine((plan, ctx) => {
    const entityIds = new Set<string>();
    plan.entities.forEach((entity, index) => {
      if (entityIds.has(entity.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate semantic entity id "${entity.id}" in plan "${plan.id}".`,
          path: ["entities", index, "id"],
        });
      }
      entityIds.add(entity.id);
    });

    plan.entities.forEach((entity, index) => {
      if (entity.parentId) {
        if (entity.parentId === entity.id) {
          ctx.addIssue({
            code: "custom",
            message: `Entity "${entity.id}" cannot be its own parent.`,
            path: ["entities", index, "parentId"],
          });
        } else if (!entityIds.has(entity.parentId)) {
          ctx.addIssue({
            code: "custom",
            message: `Entity "${entity.id}" references missing parent entity "${entity.parentId}".`,
            path: ["entities", index, "parentId"],
          });
        }
      }

      entity.relatedEntityIds.forEach((relatedId, relIdx) => {
        if (relatedId === entity.id) {
          ctx.addIssue({
            code: "custom",
            message: `Entity "${entity.id}" cannot list itself in relatedEntityIds.`,
            path: ["entities", index, "relatedEntityIds", relIdx],
          });
        } else if (!entityIds.has(relatedId)) {
          ctx.addIssue({
            code: "custom",
            message: `Entity "${entity.id}" references missing related entity "${relatedId}".`,
            path: ["entities", index, "relatedEntityIds", relIdx],
          });
        }
      });

      if (
        entity.epistemicStatus === "illustrative-model" &&
        !plan.disclosure.isIllustrative &&
        !entity.illustrativeDisclosure
      ) {
        ctx.addIssue({
          code: "custom",
          message: `Illustrative entity "${entity.id}" requires disclosure metadata on the plan or entity.`,
          path: ["entities", index, "illustrativeDisclosure"],
        });
      }
    });

    const parentCycles = detectParentCycles(plan.entities);
    for (const cycleId of parentCycles) {
      ctx.addIssue({
        code: "custom",
        message: `Parent-child hierarchy cycle detected involving entity "${cycleId}".`,
        path: ["entities"],
      });
    }

    const relationshipIds = new Set<string>();
    plan.relationships.forEach((rel, index) => {
      if (relationshipIds.has(rel.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate relationship id "${rel.id}" in plan "${plan.id}".`,
          path: ["relationships", index, "id"],
        });
      }
      relationshipIds.add(rel.id);

      if (!entityIds.has(rel.sourceEntityId)) {
        ctx.addIssue({
          code: "custom",
          message: `Relationship "${rel.id}" references missing sourceEntityId "${rel.sourceEntityId}".`,
          path: ["relationships", index, "sourceEntityId"],
        });
      }

      if (!entityIds.has(rel.targetEntityId)) {
        ctx.addIssue({
          code: "custom",
          message: `Relationship "${rel.id}" references missing targetEntityId "${rel.targetEntityId}".`,
          path: ["relationships", index, "targetEntityId"],
        });
      }
    });

    const portalIds = new Set<string>();
    plan.portalSuggestions.forEach((portal, index) => {
      if (portalIds.has(portal.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate portal suggestion id "${portal.id}" in plan "${plan.id}".`,
          path: ["portalSuggestions", index, "id"],
        });
      }
      portalIds.add(portal.id);
    });
  });

export type EpistemicStatus = z.infer<typeof EpistemicStatusSchema>;
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>;
export type PlacementIntent = z.infer<typeof PlacementIntentSchema>;
export type LayoutStrategy = z.infer<typeof LayoutStrategySchema>;
export type MaterialFinish = z.infer<typeof MaterialFinishSchema>;
export type ScaleHint = z.infer<typeof ScaleHintSchema>;
export type ExplorationDepth = z.infer<typeof ExplorationDepthSchema>;
export type MaterialSuggestion = z.infer<typeof MaterialSuggestionSchema>;
export type EntityAnimationHint = z.infer<typeof EntityAnimationHintSchema>;
export type SemanticEntityPlan = z.infer<typeof SemanticEntityPlanSchema>;
export type SemanticRelationship = z.infer<typeof SemanticRelationshipSchema>;
export type PortalSuggestion = z.infer<typeof PortalSuggestionSchema>;
export type EpistemicSummary = z.infer<typeof EpistemicSummarySchema>;
export type DisclosureMetadata = z.infer<typeof DisclosureMetadataSchema>;
export type PlanColorPalette = z.infer<typeof PlanColorPaletteSchema>;
export type PlannerMetadata = z.infer<typeof PlannerMetadataSchema>;
export type Citation = z.infer<typeof CitationSchema>;
export type SemanticWorldPlan = z.infer<typeof SemanticWorldPlanSchema>;
