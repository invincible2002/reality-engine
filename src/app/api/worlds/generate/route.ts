import { NextResponse } from "next/server";
import {
  PipelineError,
  WorldGenerationOrchestrator,
  type PlanningErrorCode,
} from "@/core/planning";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

const VALIDATION_ERROR_CODES = new Set<PlanningErrorCode>([
  "INVALID_INPUT",
  "EMPTY_PROMPT",
  "PROMPT_TOO_SHORT",
  "PROMPT_TOO_LONG",
  "UNSUPPORTED_SUBJECT",
  "AMBIGUOUS_PROMPT",
  "INVALID_PLAN",
  "UNSUPPORTED_GEOMETRY",
  "DUPLICATE_ENTITY",
  "INVALID_RELATIONSHIP",
  "COMPILATION_FAILED",
  "VALIDATION_FAILED",
]);

function mapErrorStatus(code: PlanningErrorCode): number {
  if (code === "ABORTED") {
    return 499;
  }
  if (VALIDATION_ERROR_CODES.has(code)) {
    return 422;
  }
  return 500;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Generates a validated SemanticWorldPlan and WorldGraph IR from a natural-language
 * prompt using the provider-independent offline planning pipeline (no external AI APIs,
 * no database persistence).
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (request.signal.aborted) {
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "ABORTED",
          stage: "normalizing",
          message: "Request was cancelled before processing started.",
          retryable: true,
        },
      },
      { status: 499, headers: NO_STORE_HEADERS },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "INVALID_JSON",
          stage: "normalizing",
          message: "Request body must be valid JSON.",
          retryable: false,
        },
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!isPlainObject(body)) {
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "INVALID_INPUT",
          stage: "normalizing",
          message: "Request body must be a JSON object containing a prompt field.",
          retryable: false,
        },
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const strictGeometry = typeof body.strictGeometry === "boolean" ? body.strictGeometry : undefined;
  const includeCompanionWorld =
    typeof body.includeCompanionWorld === "boolean" ? body.includeCompanionWorld : undefined;

  const requestPayload: Record<string, unknown> = {
    prompt: body.prompt,
  };
  if ("seed" in body && body.seed !== undefined) {
    requestPayload.seed = body.seed;
  }
  if ("maxEntities" in body && body.maxEntities !== undefined) {
    requestPayload.maxEntities = body.maxEntities;
  }
  if ("preferredMood" in body && body.preferredMood !== undefined) {
    requestPayload.preferredMood = body.preferredMood;
  }
  if ("parentWorldId" in body && body.parentWorldId !== undefined) {
    requestPayload.parentWorldId = body.parentWorldId;
  }

  const orchestrator = new WorldGenerationOrchestrator();

  try {
    const result = await orchestrator.run(requestPayload, {
      signal: request.signal,
      deterministicTestMode: true,
      ...(strictGeometry !== undefined ? { strictGeometry } : {}),
      ...(includeCompanionWorld !== undefined ? { includeCompanionWorld } : {}),
    });

    return NextResponse.json(
      {
        status: "ok",
        job: result.job,
        intent: result.intent,
        plan: result.plan,
        graph: result.graph,
        warnings: result.warnings,
        stageHistory: result.stageHistory,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof PipelineError) {
      const status = mapErrorStatus(error.code);
      const isInternal = status === 500;
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: error.code,
            stage: error.stage,
            message: isInternal
              ? "World generation failed due to an internal error."
              : error.toGenerationError().message,
            retryable: error.retryable,
            ...(isInternal ? {} : { issues: error.issues }),
          },
        },
        { status, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "INTERNAL_ERROR",
          stage: "failed",
          message: "World generation failed due to an internal error.",
          retryable: false,
        },
      },
      { status: 500, headers: NO_STORE_HEADERS },
    );
  }
}
