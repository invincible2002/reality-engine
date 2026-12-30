import { z } from "zod";
import {
  GraphIdSchema,
  IsoTimestampSchema,
  JobIdSchema,
  WORLD_LIMITS,
  WorldIdSchema,
} from "./primitives";
import { AtmosphereMoodSchema } from "./world-spec";

export const GenerationStatusSchema = z.enum([
  "queued",
  "generating",
  "validating",
  "completed",
  "failed",
]);

export const GenerationProviderSchema = z.enum(["mock", "gemini", "openai", "anthropic"]);

export const GenerationRequestSchema = z.strictObject({
  prompt: z.string().trim().min(3).max(WORLD_LIMITS.MAX_PROMPT_LENGTH),
  parentWorldId: WorldIdSchema.optional(),
  seed: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
  maxEntities: z.number().int().min(1).max(WORLD_LIMITS.MAX_ENTITIES_PER_WORLD).optional(),
  preferredMood: AtmosphereMoodSchema.optional(),
});

export const GenerationErrorSchema = z.strictObject({
  code: z.string().trim().min(1).max(64),
  message: z.string().trim().min(1).max(500),
  retryable: z.boolean(),
});

export const GenerationJobSchema = z
  .strictObject({
    id: JobIdSchema,
    status: GenerationStatusSchema,
    provider: GenerationProviderSchema,
    request: GenerationRequestSchema,
    resultGraphId: GraphIdSchema.optional(),
    error: GenerationErrorSchema.optional(),
    progress: z.number().int().min(0).max(100),
    createdAt: IsoTimestampSchema,
    updatedAt: IsoTimestampSchema,
    completedAt: IsoTimestampSchema.optional(),
  })
  .superRefine((job, ctx) => {
    if (job.status === "completed") {
      if (!job.resultGraphId) {
        ctx.addIssue({
          code: "custom",
          message: "Completed job must include resultGraphId.",
          path: ["resultGraphId"],
        });
      }
      if (!job.completedAt) {
        ctx.addIssue({
          code: "custom",
          message: "Completed job must include completedAt.",
          path: ["completedAt"],
        });
      }
      if (job.progress !== 100) {
        ctx.addIssue({
          code: "custom",
          message: "Completed job must have progress equal to 100.",
          path: ["progress"],
        });
      }
      if (job.error) {
        ctx.addIssue({
          code: "custom",
          message: "Completed job cannot include an error.",
          path: ["error"],
        });
      }
    } else if (job.status === "failed") {
      if (!job.error) {
        ctx.addIssue({
          code: "custom",
          message: "Failed job must include error details.",
          path: ["error"],
        });
      }
      if (!job.completedAt) {
        ctx.addIssue({
          code: "custom",
          message: "Failed job must include completedAt.",
          path: ["completedAt"],
        });
      }
      if (job.resultGraphId) {
        ctx.addIssue({
          code: "custom",
          message: "Failed job cannot include resultGraphId.",
          path: ["resultGraphId"],
        });
      }
    } else {
      if (job.completedAt) {
        ctx.addIssue({
          code: "custom",
          message: `Job with status "${job.status}" cannot include completedAt.`,
          path: ["completedAt"],
        });
      }
      if (job.resultGraphId) {
        ctx.addIssue({
          code: "custom",
          message: `Job with status "${job.status}" cannot include resultGraphId.`,
          path: ["resultGraphId"],
        });
      }
      if (job.error) {
        ctx.addIssue({
          code: "custom",
          message: `Job with status "${job.status}" cannot include an error.`,
          path: ["error"],
        });
      }
    }
  });

export type GenerationStatus = z.infer<typeof GenerationStatusSchema>;
export type GenerationProvider = z.infer<typeof GenerationProviderSchema>;
export type GenerationRequest = z.infer<typeof GenerationRequestSchema>;
export type GenerationError = z.infer<typeof GenerationErrorSchema>;
export type GenerationJob = z.infer<typeof GenerationJobSchema>;
