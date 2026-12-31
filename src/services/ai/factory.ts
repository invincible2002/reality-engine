import { DeterministicDemoPlanner, WorldGenerationOrchestrator } from "@/core/planning";
import { getServerEnv } from "@/lib/env";
import { LlmWorldPlanningService } from "./providers/llm-planner";

/**
 * Creates a server-side WorldGenerationOrchestrator matching the validated environment.
 * Uses DeterministicDemoPlanner offline by default; switches seamlessly to the configured
 * LLM provider when WORLD_GENERATOR_PROVIDER != "mock" and AI_API_KEY is present.
 */
export function createServerOrchestrator(): WorldGenerationOrchestrator {
  const env = getServerEnv();
  if (env.WORLD_GENERATOR_PROVIDER !== "mock" && env.AI_API_KEY) {
    return new WorldGenerationOrchestrator({
      planner: new LlmWorldPlanningService({
        provider: env.WORLD_GENERATOR_PROVIDER,
        apiKey: env.AI_API_KEY,
        model: env.AI_MODEL,
      }),
      jobProvider: env.WORLD_GENERATOR_PROVIDER,
    });
  }

  return new WorldGenerationOrchestrator({
    planner: new DeterministicDemoPlanner(),
    jobProvider: "mock",
  });
}
