import { validateWorldGraphIntegrity } from "@/core/graph";
import { WorldGraphSchema, type WorldGraph } from "@/core/schema";
import { processGenerationInput } from "./input/input-processor";
import type { GenerationInput } from "./schema/input";
import { SemanticWorldPlanSchema, type SemanticWorldPlan } from "./schema/plan";
import {
  PipelineError,
  type CompilationIssue,
  type GenerationValidator,
  type ValidationOutcome,
} from "./types";

const UNSAFE_URL_PATTERN = /https?:\/\/|javascript:|data:/i;

function checkNoUnsafeUrlsInPlan(plan: SemanticWorldPlan): CompilationIssue[] {
  const issues: CompilationIssue[] = [];
  if (UNSAFE_URL_PATTERN.test(plan.worldDescription)) {
    issues.push({
      code: "VALIDATION_FAILED",
      path: "worldDescription",
      message: "External or executable URLs are not allowed in world descriptions.",
    });
  }

  for (let i = 0; i < plan.entities.length; i += 1) {
    const entity = plan.entities[i];
    if (!entity) continue;
    if (UNSAFE_URL_PATTERN.test(entity.description)) {
      issues.push({
        code: "VALIDATION_FAILED",
        path: `entities.${i}.description`,
        entityId: entity.id,
        message: `Entity "${entity.id}" description cannot contain external or executable URLs.`,
      });
    }
    if (entity.sourceNote && UNSAFE_URL_PATTERN.test(entity.sourceNote)) {
      issues.push({
        code: "VALIDATION_FAILED",
        path: `entities.${i}.sourceNote`,
        entityId: entity.id,
        message: `Entity "${entity.id}" sourceNote cannot contain external or executable URLs.`,
      });
    }
  }

  return issues;
}

/**
 * Default boundary validator enforcing Zod schemas, URL hygiene, and graph integrity.
 */
export class DefaultGenerationValidator implements GenerationValidator {
  validateInput(raw: unknown): ValidationOutcome<GenerationInput> {
    try {
      const data = processGenerationInput(raw);
      return { ok: true, data, errors: [] };
    } catch (error) {
      if (error instanceof PipelineError) {
        return { ok: false, errors: error.issues };
      }
      return {
        ok: false,
        errors: [
          {
            code: "INVALID_INPUT",
            message: "Generation input failed validation.",
          },
        ],
      };
    }
  }

  validatePlan(raw: unknown): ValidationOutcome<SemanticWorldPlan> {
    const parsed = SemanticWorldPlanSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        errors: parsed.error.issues.map((issue) => ({
          code: "INVALID_PLAN",
          path: issue.path.join("."),
          message: issue.message,
        })),
      };
    }

    const urlIssues = checkNoUnsafeUrlsInPlan(parsed.data);
    if (urlIssues.length > 0) {
      return { ok: false, errors: urlIssues };
    }

    return { ok: true, data: parsed.data, errors: [] };
  }

  validateGraph(raw: unknown): ValidationOutcome<WorldGraph> {
    const parsed = WorldGraphSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        errors: parsed.error.issues.map((issue) => ({
          code: "VALIDATION_FAILED",
          path: issue.path.join("."),
          message: issue.message,
        })),
      };
    }

    const integrity = validateWorldGraphIntegrity(parsed.data, {
      treatOrphansAsErrors: true,
    });
    if (!integrity.valid) {
      return {
        ok: false,
        errors: integrity.issues
          .filter((issue) => issue.severity === "error")
          .map((issue) => ({
            code: "VALIDATION_FAILED",
            path: issue.path,
            message: issue.message,
          })),
      };
    }

    return { ok: true, data: parsed.data, errors: [] };
  }
}
