import type {
  GenerationError,
  GenerationJob,
  GenerationProvider,
  GenerationRequest,
  WorldGraph,
} from "@/core/schema";
import type { GenerationInput, GenerationIntent } from "./schema/input";
import type { SemanticWorldPlan } from "./schema/plan";

export type { GenerationError };

export type GenerationStage =
  "normalizing" | "classifying" | "planning" | "compiling" | "validating" | "completed" | "failed";

export type PlanningErrorCode =
  | "INVALID_INPUT"
  | "EMPTY_PROMPT"
  | "PROMPT_TOO_SHORT"
  | "PROMPT_TOO_LONG"
  | "UNSUPPORTED_SUBJECT"
  | "AMBIGUOUS_PROMPT"
  | "INVALID_PLAN"
  | "UNSUPPORTED_GEOMETRY"
  | "DUPLICATE_ENTITY"
  | "INVALID_RELATIONSHIP"
  | "COMPILATION_FAILED"
  | "VALIDATION_FAILED"
  | "ABORTED"
  | "INTERNAL_ERROR";

export interface StageProgressEvent {
  readonly stage: GenerationStage;
  readonly jobStatus: GenerationJob["status"];
  readonly progress: number;
  readonly message: string;
  readonly timestamp: string;
}

export interface CompilationWarning {
  readonly code:
    | "GEOMETRY_FALLBACK"
    | "ENTITY_LIMIT_APPLIED"
    | "ORPHANED_WORLD_WARNING"
    | "CYCLE_WARNING"
    | "COMPANION_SKIPPED"
    | "METADATA_TRUNCATED";
  readonly message: string;
  readonly entityId?: string;
}

export interface CompilationIssue {
  readonly code: PlanningErrorCode;
  readonly message: string;
  readonly path?: string;
  readonly entityId?: string;
}

export interface CompilationMetrics {
  readonly worldCount: number;
  readonly entityCount: number;
  readonly portalCount: number;
  readonly relationshipCount: number;
}

export type CompilationResult =
  | {
      readonly ok: true;
      readonly graph: WorldGraph;
      readonly warnings: readonly CompilationWarning[];
      readonly metrics: CompilationMetrics;
    }
  | {
      readonly ok: false;
      readonly errors: readonly CompilationIssue[];
      readonly warnings: readonly CompilationWarning[];
    };

export interface ValidationOutcome<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly errors: readonly CompilationIssue[];
}

export interface PlannedGenerationResult {
  readonly job: GenerationJob;
  readonly input: GenerationInput;
  readonly intent: GenerationIntent;
  readonly plan: SemanticWorldPlan;
  readonly graph: WorldGraph;
  readonly warnings: readonly CompilationWarning[];
  readonly stageHistory: readonly StageProgressEvent[];
}

export interface PipelineExecutionOptions {
  readonly signal?: AbortSignal;
  readonly deterministicTestMode?: boolean;
  readonly includeCompanionWorld?: boolean;
  readonly strictGeometry?: boolean;
  readonly onProgress?: (progress: number, status: GenerationJob["status"]) => void;
  readonly onStage?: (event: StageProgressEvent) => void;
}

export interface ClassifierOptions {
  readonly signal?: AbortSignal;
}

export interface PlanningOptions {
  readonly signal?: AbortSignal;
  readonly deterministicTestMode?: boolean;
}

export interface CompileOptions {
  readonly strictGeometry?: boolean;
  readonly includeCompanionWorld?: boolean;
  readonly maxCompanionWorlds?: number;
  readonly seedOverride?: number;
  readonly clock?: () => Date;
}

/**
 * Extensible contract for classifying a normalized prompt into a structured intent.
 * Future LLM providers implement this interface without modifying the pipeline.
 */
export interface IntentClassifier {
  readonly provider: string;
  readonly deterministic: boolean;
  classify(input: GenerationInput, options?: ClassifierOptions): Promise<GenerationIntent>;
}

/**
 * Provider-neutral contract for building a validated SemanticWorldPlan.
 */
export interface WorldPlanningService {
  readonly provider: GenerationProvider | string;
  readonly deterministic: boolean;
  plan(
    input: GenerationInput,
    intent: GenerationIntent,
    options?: PlanningOptions,
  ): Promise<SemanticWorldPlan>;
}

/**
 * Contract for compiling a SemanticWorldPlan into the validated WorldGraph IR.
 */
export interface WorldCompiler {
  compile(plan: SemanticWorldPlan, options?: CompileOptions): CompilationResult;
}

/**
 * Boundary validation contract for generation inputs, semantic plans, and compiled graphs.
 */
export interface GenerationValidator {
  validateInput(raw: GenerationRequest | unknown): ValidationOutcome<GenerationInput>;
  validatePlan(raw: unknown): ValidationOutcome<SemanticWorldPlan>;
  validateGraph(raw: unknown): ValidationOutcome<WorldGraph>;
}

/**
 * Structured error carrying a stable code, stage, and retryability flag matching GenerationError.
 */
export class PipelineError extends Error {
  readonly code: PlanningErrorCode;
  readonly stage: GenerationStage;
  readonly retryable: boolean;
  readonly issues: readonly CompilationIssue[];

  constructor(params: {
    code: PlanningErrorCode;
    stage: GenerationStage;
    message: string;
    retryable?: boolean;
    issues?: readonly CompilationIssue[];
  }) {
    super(params.message);
    this.name = "PipelineError";
    this.code = params.code;
    this.stage = params.stage;
    this.retryable = params.retryable ?? false;
    this.issues = params.issues ?? [{ code: params.code, message: params.message }];
  }

  toGenerationError(): GenerationError {
    const safeMessage =
      this.message.trim().slice(0, 500) || "World generation could not be completed.";
    return {
      code: this.code,
      message: safeMessage,
      retryable: this.retryable,
    };
  }
}
