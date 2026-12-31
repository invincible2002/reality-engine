import { z } from "zod";
import { AtmosphereMoodSchema, WORLD_LIMITS, WorldIdSchema } from "@/core/schema";

export const EntityRelationshipTypeSchema = z.enum([
  "contains",
  "part-of",
  "connected-to",
  "orbits",
  "depends-on",
  "produces",
  "interacts-with",
  "related-to",
]);

export const ExplorationIntentKindSchema = z.enum([
  "explore",
  "explain",
  "compare",
  "process",
  "structure",
  "lifecycle",
  "unknown",
]);

export const SupportedSubjectCategorySchema = z.enum([
  "astronomy-space",
  "human-biology",
  "physics-atomic",
  "earth-science",
  "technology-computing",
  "ecology-living",
]);

export const SubjectCategorySchema = z.enum([
  "astronomy-space",
  "human-biology",
  "physics-atomic",
  "earth-science",
  "technology-computing",
  "ecology-living",
  "unsupported",
  "ambiguous",
]);

export const GenerationInputSchema = z.strictObject({
  originalPrompt: z
    .string()
    .min(1)
    .max(WORLD_LIMITS.MAX_PROMPT_LENGTH * 2),
  normalizedPrompt: z.string().trim().min(3).max(WORLD_LIMITS.MAX_PROMPT_LENGTH),
  wordCount: z.number().int().min(1).max(400),
  tokens: z.array(z.string().trim().min(1).max(64)).max(120),
  seed: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  parentWorldId: WorldIdSchema.optional(),
  maxEntities: z.number().int().min(1).max(WORLD_LIMITS.MAX_ENTITIES_PER_WORLD).optional(),
  preferredMood: AtmosphereMoodSchema.optional(),
});

export const CandidateRelationshipHintSchema = z.strictObject({
  fromConcept: z.string().trim().min(1).max(80),
  toConcept: z.string().trim().min(1).max(80),
  suggestedRelation: EntityRelationshipTypeSchema,
  basis: z.string().trim().min(1).max(160),
});

export const ClassifierMetadataSchema = z.strictObject({
  provider: z.string().trim().min(1).max(64),
  deterministic: z.boolean(),
  disclaimer: z.string().trim().min(1).max(240),
});

export const GenerationIntentSchema = z.strictObject({
  kind: ExplorationIntentKindSchema,
  mainSubject: z.string().trim().min(1).max(WORLD_LIMITS.MAX_LABEL_LENGTH),
  subjectCategory: SubjectCategorySchema,
  confidence: z.number().finite().min(0).max(1),
  matchedTemplateId: z.string().trim().min(1).max(64).optional(),
  contextualConcepts: z.array(z.string().trim().min(1).max(80)).max(16),
  relationshipHints: z.array(CandidateRelationshipHintSchema).max(16),
  needsClarification: z.boolean(),
  clarificationReason: z.string().trim().min(1).max(300).optional(),
  classifierMetadata: ClassifierMetadataSchema,
});

export type EntityRelationshipType = z.infer<typeof EntityRelationshipTypeSchema>;
export type ExplorationIntentKind = z.infer<typeof ExplorationIntentKindSchema>;
export type SupportedSubjectCategory = z.infer<typeof SupportedSubjectCategorySchema>;
export type SubjectCategory = z.infer<typeof SubjectCategorySchema>;
export type GenerationInput = z.infer<typeof GenerationInputSchema>;
export type CandidateRelationshipHint = z.infer<typeof CandidateRelationshipHintSchema>;
export type ClassifierMetadata = z.infer<typeof ClassifierMetadataSchema>;
export type GenerationIntent = z.infer<typeof GenerationIntentSchema>;
