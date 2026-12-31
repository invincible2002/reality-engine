import {
  WorldGenerationOrchestrator,
  type WorldGenerationOrchestratorConfig,
} from "@/core/planning";
import type { GenerationRequest } from "@/core/schema";
import type { GenerationOptions, GenerationResult, WorldGenerator } from "./types";

export { createServerOrchestrator } from "./factory";
export { MockGenerator, type MockGeneratorConfig } from "./mock-generator";
export {
  LlmWorldPlanningService,
  type ExternalLlmProvider,
  type LlmPlannerConfig,
} from "./providers/llm-planner";
export {
  GenerationResultCache,
  SlidingWindowRateLimiter,
  type RateLimitDecision,
} from "./rate-limiter";
export type { GenerationOptions, GenerationResult, WorldGenerator } from "./types";

/**
 * Wraps the provider-independent WorldGenerationOrchestrator behind the existing
 * WorldGenerator interface for backward compatibility with existing callers.
 */
export function createPlannedWorldGenerator(
  config: WorldGenerationOrchestratorConfig = {},
): WorldGenerator {
  const orchestrator = new WorldGenerationOrchestrator(config);
  return {
    provider: orchestrator.jobProvider,
    async generate(
      request: GenerationRequest,
      options?: GenerationOptions,
    ): Promise<GenerationResult> {
      const result = await orchestrator.run(request, {
        signal: options?.signal,
        onProgress: options?.onProgress,
        deterministicTestMode: true,
      });
      return { job: result.job, graph: result.graph };
    },
  };
}
