import { NextResponse } from "next/server";
import {
  PipelineError,
  evaluatePromptSafety,
  processGenerationInput,
  type PlannedGenerationResult,
  type PlanningErrorCode,
  type StageProgressEvent,
} from "@/core/planning";
import {
  GenerationResultCache,
  SlidingWindowRateLimiter,
  createServerOrchestrator,
} from "@/services/ai";
import { getServerPersistenceStore } from "@/services/persistence";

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

const rateLimiter = new SlidingWindowRateLimiter({ maxRequests: 30, windowMs: 60_000 });
const resultCache = new GenerationResultCache<PlannedGenerationResult>({
  ttlMs: 5 * 60_000,
  maxEntries: 64,
});

function mapErrorStatus(code: PlanningErrorCode | "SAFETY_BLOCKED"): number {
  if (code === "ABORTED") {
    return 499;
  }
  if (code === "SAFETY_BLOCKED" || VALIDATION_ERROR_CODES.has(code)) {
    return 422;
  }
  return 500;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return forwarded || realIp || "local";
}

function formatSseEvent(eventName: string, data: unknown): string {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}

async function persistResult(result: PlannedGenerationResult): Promise<string> {
  try {
    const store = getServerPersistenceStore();
    await store.saveGenerated(result.graph, result.plan);
    return store.provider;
  } catch {
    // Non-fatal: return generated graph even if optional persistence fails
    return "none";
  }
}

/**
 * Generates a validated SemanticWorldPlan and WorldGraph IR from a natural-language
 * prompt with safety screening, rate limiting, TTL caching, persistence saving, and
 * optional SSE streaming (?stream=1 or Accept: text/event-stream).
 */
export async function POST(request: Request): Promise<Response> {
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

  const limit = rateLimiter.check(getClientKey(request));
  if (!limit.allowed) {
    return NextResponse.json(
      {
        status: "error",
        error: {
          code: "RATE_LIMITED",
          stage: "normalizing",
          message: "Too many generation requests. Please wait a moment and try again.",
          retryable: true,
        },
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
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

  // Screen prompt safety early before caching or invoking any planner
  try {
    const preNormalized = processGenerationInput(requestPayload);
    const safety = evaluatePromptSafety(preNormalized.normalizedPrompt);
    if (!safety.safe) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: "SAFETY_BLOCKED",
            stage: "normalizing",
            message: safety.reason ?? "Prompt rejected by safety guardrails.",
            retryable: false,
          },
        },
        { status: 422, headers: NO_STORE_HEADERS },
      );
    }
  } catch (error) {
    if (error instanceof PipelineError) {
      return NextResponse.json(
        {
          status: "error",
          error: {
            code: error.code,
            stage: error.stage,
            message: error.toGenerationError().message,
            retryable: error.retryable,
            issues: error.issues,
          },
        },
        { status: mapErrorStatus(error.code), headers: NO_STORE_HEADERS },
      );
    }
  }

  const orchestrator = createServerOrchestrator();
  const cacheKey =
    typeof body.prompt === "string"
      ? GenerationResultCache.buildKey({
          provider: orchestrator.jobProvider,
          prompt: body.prompt,
          seed: typeof body.seed === "number" ? body.seed : undefined,
          maxEntities: typeof body.maxEntities === "number" ? body.maxEntities : undefined,
          preferredMood: typeof body.preferredMood === "string" ? body.preferredMood : undefined,
          includeCompanionWorld,
        })
      : null;

  const url = new URL(request.url);
  const wantsStream =
    url.searchParams.get("stream") === "1" ||
    (request.headers.get("accept") ?? "").includes("text/event-stream");

  const cached = cacheKey && strictGeometry !== false ? resultCache.get(cacheKey) : undefined;

  if (wantsStream) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (eventName: string, data: unknown) => {
          controller.enqueue(encoder.encode(formatSseEvent(eventName, data)));
        };

        try {
          if (cached) {
            for (const event of cached.stageHistory) {
              send("stage", event);
            }
            const persistedWith = await persistResult(cached);
            send("result", {
              status: "ok",
              cached: true,
              persistedWith,
              job: cached.job,
              intent: cached.intent,
              plan: cached.plan,
              graph: cached.graph,
              warnings: cached.warnings,
              stageHistory: cached.stageHistory,
            });
            controller.close();
            return;
          }

          const result = await orchestrator.run(requestPayload, {
            signal: request.signal,
            deterministicTestMode: orchestrator.planner.deterministic,
            ...(strictGeometry !== undefined ? { strictGeometry } : {}),
            ...(includeCompanionWorld !== undefined ? { includeCompanionWorld } : {}),
            onStage: (event: StageProgressEvent) => send("stage", event),
          });

          if (cacheKey && strictGeometry !== false) {
            resultCache.set(cacheKey, result);
          }
          const persistedWith = await persistResult(result);

          send("result", {
            status: "ok",
            cached: false,
            persistedWith,
            job: result.job,
            intent: result.intent,
            plan: result.plan,
            graph: result.graph,
            warnings: result.warnings,
            stageHistory: result.stageHistory,
          });
        } catch (error) {
          if (error instanceof PipelineError) {
            const isInternal = mapErrorStatus(error.code) === 500;
            send("error", {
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
            });
          } else {
            send("error", {
              status: "error",
              error: {
                code: "INTERNAL_ERROR",
                stage: "failed",
                message: "World generation failed due to an internal error.",
                retryable: false,
              },
            });
          }
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-store, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  if (cached) {
    const persistedWith = await persistResult(cached);
    return NextResponse.json(
      {
        status: "ok",
        cached: true,
        persistedWith,
        job: cached.job,
        intent: cached.intent,
        plan: cached.plan,
        graph: cached.graph,
        warnings: cached.warnings,
        stageHistory: cached.stageHistory,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const result = await orchestrator.run(requestPayload, {
      signal: request.signal,
      deterministicTestMode: orchestrator.planner.deterministic,
      ...(strictGeometry !== undefined ? { strictGeometry } : {}),
      ...(includeCompanionWorld !== undefined ? { includeCompanionWorld } : {}),
    });

    if (cacheKey && strictGeometry !== false) {
      resultCache.set(cacheKey, result);
    }
    const persistedWith = await persistResult(result);

    return NextResponse.json(
      {
        status: "ok",
        cached: false,
        persistedWith,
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
