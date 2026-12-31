import { hashSeed } from "@/core/procedural";
import {
  GenerationJobSchema,
  GenerationProviderSchema,
  GenerationRequestSchema,
  type GenerationJob,
  type GenerationProvider,
  type GenerationRequest,
} from "@/core/schema";
import { DeterministicWorldCompiler } from "./compiler/world-compiler";
import { DeterministicIntentClassifier } from "./input/intent-classifier";
import { DeterministicDemoPlanner } from "./planners/demo-planner";
import type { GenerationInput } from "./schema/input";
import {
  PipelineError,
  type GenerationStage,
  type GenerationValidator,
  type IntentClassifier,
  type PipelineExecutionOptions,
  type PlannedGenerationResult,
  type StageProgressEvent,
  type WorldCompiler,
  type WorldPlanningService,
} from "./types";
import { DefaultGenerationValidator } from "./validator";

export interface WorldGenerationOrchestratorConfig {
  readonly classifier?: IntentClassifier;
  readonly planner?: WorldPlanningService;
  readonly compiler?: WorldCompiler;
  readonly validator?: GenerationValidator;
  readonly clock?: () => Date;
  readonly jobProvider?: GenerationProvider;
}

function resolveJobProvider(
  explicit: GenerationProvider | undefined,
  plannerProvider: string,
): GenerationProvider {
  if (explicit) {
    return explicit;
  }
  const parsed = GenerationProviderSchema.safeParse(plannerProvider);
  return parsed.success ? parsed.data : "mock";
}

function throwIfAborted(signal: AbortSignal | undefined, stage: GenerationStage): void {
  if (signal?.aborted) {
    throw new PipelineError({
      code: "ABORTED",
      stage,
      message: `Generation cancelled during ${stage} stage.`,
      retryable: true,
    });
  }
}

function toSafeRequestSnapshot(input: GenerationInput): GenerationRequest {
  return GenerationRequestSchema.parse({
    prompt: input.normalizedPrompt,
    seed: input.seed,
    ...(input.parentWorldId !== undefined ? { parentWorldId: input.parentWorldId } : {}),
    ...(input.maxEntities !== undefined ? { maxEntities: input.maxEntities } : {}),
    ...(input.preferredMood !== undefined ? { preferredMood: input.preferredMood } : {}),
  });
}

/**
 * Provider-independent orchestrator running the complete semantic planning pipeline:
 * normalize -> classify -> plan -> compile -> validate -> GenerationJob.
 *
 * Completely decoupled from React, Next.js request objects, and browser APIs.
 */
export class WorldGenerationOrchestrator {
  readonly classifier: IntentClassifier;
  readonly planner: WorldPlanningService;
  readonly compiler: WorldCompiler;
  readonly validator: GenerationValidator;
  readonly jobProvider: GenerationProvider;
  private readonly clock: () => Date;

  constructor(config: WorldGenerationOrchestratorConfig = {}) {
    this.classifier = config.classifier ?? new DeterministicIntentClassifier();
    this.planner = config.planner ?? new DeterministicDemoPlanner();
    this.compiler = config.compiler ?? new DeterministicWorldCompiler();
    this.validator = config.validator ?? new DefaultGenerationValidator();
    this.clock = config.clock ?? (() => new Date());
    this.jobProvider = resolveJobProvider(config.jobProvider, this.planner.provider);
  }

  async run(
    rawRequest: unknown,
    options: PipelineExecutionOptions = {},
  ): Promise<PlannedGenerationResult> {
    const stageHistory: StageProgressEvent[] = [];
    const createdAtIso = this.clock().toISOString();

    const recordStage = (
      stage: GenerationStage,
      jobStatus: GenerationJob["status"],
      progress: number,
      message: string,
    ): void => {
      const event: StageProgressEvent = {
        stage,
        jobStatus,
        progress,
        message,
        timestamp: this.clock().toISOString(),
      };
      stageHistory.push(event);
      options.onStage?.(event);
      options.onProgress?.(progress, jobStatus);
    };

    try {
      throwIfAborted(options.signal, "normalizing");
      recordStage("normalizing", "queued", 5, "Normalizing and validating user question.");

      const inputOutcome = this.validator.validateInput(rawRequest);
      if (!inputOutcome.ok || !inputOutcome.data) {
        const firstIssue = inputOutcome.errors[0];
        throw new PipelineError({
          code: firstIssue?.code ?? "INVALID_INPUT",
          stage: "normalizing",
          message: firstIssue?.message ?? "Generation request failed input validation.",
          issues: inputOutcome.errors,
        });
      }
      const input = inputOutcome.data;

      throwIfAborted(options.signal, "classifying");
      recordStage("classifying", "generating", 20, "Classifying exploration intent and domain.");

      const intent = await this.classifier.classify(input, { signal: options.signal });

      throwIfAborted(options.signal, "planning");
      recordStage("planning", "generating", 45, "Building semantic world plan and relationships.");

      const rawPlan = await this.planner.plan(input, intent, {
        signal: options.signal,
        deterministicTestMode: options.deterministicTestMode,
      });

      const planOutcome = this.validator.validatePlan(rawPlan);
      if (!planOutcome.ok || !planOutcome.data) {
        const firstIssue = planOutcome.errors[0];
        throw new PipelineError({
          code: firstIssue?.code ?? "INVALID_PLAN",
          stage: "planning",
          message: firstIssue?.message ?? "Semantic world plan failed validation.",
          issues: planOutcome.errors,
        });
      }
      const plan = planOutcome.data;

      throwIfAborted(options.signal, "compiling");
      recordStage("compiling", "generating", 70, "Compiling semantic plan into WorldGraph IR.");

      const compiled = this.compiler.compile(plan, {
        strictGeometry: options.strictGeometry ?? true,
        includeCompanionWorld: options.includeCompanionWorld ?? true,
        seedOverride: input.seed,
        clock: this.clock,
      });

      if (!compiled.ok) {
        const firstIssue = compiled.errors[0];
        throw new PipelineError({
          code: firstIssue?.code ?? "COMPILATION_FAILED",
          stage: "compiling",
          message: firstIssue?.message ?? "Semantic plan could not be compiled into a WorldGraph.",
          issues: compiled.errors,
        });
      }

      throwIfAborted(options.signal, "validating");
      recordStage("validating", "validating", 90, "Validating compiled WorldGraph integrity.");

      const graphOutcome = this.validator.validateGraph(compiled.graph);
      if (!graphOutcome.ok || !graphOutcome.data) {
        const firstIssue = graphOutcome.errors[0];
        throw new PipelineError({
          code: firstIssue?.code ?? "VALIDATION_FAILED",
          stage: "validating",
          message: firstIssue?.message ?? "Compiled WorldGraph failed integrity validation.",
          issues: graphOutcome.errors,
        });
      }
      const graph = graphOutcome.data;

      throwIfAborted(options.signal, "completed");
      const completedAtIso = this.clock().toISOString();
      const jobId = `job-${hashSeed(`${input.seed}:${graph.id}`).toString(16).slice(0, 12)}`;
      const requestSnapshot = toSafeRequestSnapshot(input);

      const job = GenerationJobSchema.parse({
        id: jobId,
        status: "completed",
        provider: this.jobProvider,
        request: requestSnapshot,
        resultGraphId: graph.id,
        progress: 100,
        createdAt: createdAtIso,
        updatedAt: completedAtIso,
        completedAt: completedAtIso,
      });

      recordStage("completed", "completed", 100, "WorldGraph generation completed.");

      return {
        job,
        input,
        intent,
        plan,
        graph,
        warnings: compiled.warnings,
        stageHistory,
      };
    } catch (error) {
      if (error instanceof PipelineError) {
        recordStage("failed", "failed", 100, error.message);
        throw error;
      }

      const safeMessage = "World generation pipeline encountered an unexpected internal error.";
      recordStage("failed", "failed", 100, safeMessage);
      throw new PipelineError({
        code: "INTERNAL_ERROR",
        stage: "failed",
        message: safeMessage,
        retryable: false,
      });
    }
  }
}
