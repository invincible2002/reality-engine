import type {
  GenerationJob,
  GenerationProvider,
  GenerationRequest,
  WorldGraph,
} from "@/core/schema";

export interface GenerationOptions {
  readonly signal?: AbortSignal;
  readonly onProgress?: (progress: number, status: GenerationJob["status"]) => void;
}

export interface GenerationResult {
  readonly job: GenerationJob;
  readonly graph: WorldGraph;
}

/**
 * Provider-agnostic contract for transforming a natural-language question
 * into a validated, interconnected WorldGraph IR.
 */
export interface WorldGenerator {
  readonly provider: GenerationProvider;
  generate(request: GenerationRequest, options?: GenerationOptions): Promise<GenerationResult>;
}
