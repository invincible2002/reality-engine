import { describe, expect, it } from "vitest";
import {
  PipelineError,
  WorldGenerationOrchestrator,
  type StageProgressEvent,
  type WorldCompiler,
  type WorldPlanningService,
} from "@/core/planning";
import { createPlannedWorldGenerator } from "@/services/ai";

const FIXED_DATE = new Date("2026-12-30T11:00:00.000Z");

describe("WorldGenerationOrchestrator", () => {
  it("runs the full pipeline end-to-end and emits ordered stage progress callbacks", async () => {
    const orchestrator = new WorldGenerationOrchestrator({ clock: () => FIXED_DATE });
    const stages: StageProgressEvent[] = [];
    const progressCalls: Array<[number, string]> = [];

    const result = await orchestrator.run(
      { prompt: "Explain how an earthquake happens.", seed: 404 },
      {
        onStage: (event) => stages.push(event),
        onProgress: (progress, status) => progressCalls.push([progress, status]),
      },
    );

    expect(result.job.status).toBe("completed");
    expect(result.job.resultGraphId).toBe(result.graph.id);
    expect(result.intent.subjectCategory).toBe("earth-science");
    expect(result.plan.layoutStrategy).toBe("layered-vertical");
    expect(stages.map((s) => s.stage)).toEqual([
      "normalizing",
      "classifying",
      "planning",
      "compiling",
      "validating",
      "completed",
    ]);
    expect(progressCalls.at(-1)).toEqual([100, "completed"]);
  });

  it("handles pre-aborted and mid-pipeline AbortSignal cancellation cleanly", async () => {
    const preAborted = new AbortController();
    preAborted.abort();

    const orchestrator = new WorldGenerationOrchestrator({ clock: () => FIXED_DATE });
    await expect(
      orchestrator.run({ prompt: "Explore the Milky Way galaxy." }, { signal: preAborted.signal }),
    ).rejects.toMatchObject({ code: "ABORTED" });

    const midController = new AbortController();
    const cancellingPlanner: WorldPlanningService = {
      provider: "test-canceller",
      deterministic: true,
      async plan() {
        midController.abort();
        throw new PipelineError({
          code: "ABORTED",
          stage: "planning",
          message: "Cancelled mid-plan.",
          retryable: true,
        });
      },
    };
    const midOrchestrator = new WorldGenerationOrchestrator({
      planner: cancellingPlanner,
      clock: () => FIXED_DATE,
    });
    await expect(
      midOrchestrator.run(
        { prompt: "Explore the Milky Way galaxy." },
        { signal: midController.signal },
      ),
    ).rejects.toMatchObject({ code: "ABORTED", stage: "planning" });
  });

  it("surfaces validation failures from planners and compilation failures from compilers", async () => {
    const badPlanner: WorldPlanningService = {
      provider: "bad-planner",
      deterministic: true,
      async plan() {
        return { invalid: true } as unknown as Awaited<ReturnType<WorldPlanningService["plan"]>>;
      },
    };
    const orchestratorA = new WorldGenerationOrchestrator({
      planner: badPlanner,
      clock: () => FIXED_DATE,
    });
    await expect(orchestratorA.run({ prompt: "Explain the human heart." })).rejects.toMatchObject({
      code: "INVALID_PLAN",
      stage: "planning",
    });

    const failingCompiler: WorldCompiler = {
      compile() {
        return {
          ok: false,
          errors: [{ code: "COMPILATION_FAILED", message: "Synthetic compiler failure." }],
          warnings: [],
        };
      },
    };
    const orchestratorB = new WorldGenerationOrchestrator({
      compiler: failingCompiler,
      clock: () => FIXED_DATE,
    });
    await expect(orchestratorB.run({ prompt: "Explain the human heart." })).rejects.toMatchObject({
      code: "COMPILATION_FAILED",
      stage: "compiling",
    });
  });

  it("sanitizes unexpected internal exceptions without leaking secrets", async () => {
    const leakyPlanner: WorldPlanningService = {
      provider: "leaky-planner",
      deterministic: true,
      async plan() {
        throw new Error("Upstream failure sk-leak-secret-token-123");
      },
    };
    const orchestrator = new WorldGenerationOrchestrator({
      planner: leakyPlanner,
      clock: () => FIXED_DATE,
    });

    try {
      await orchestrator.run({ prompt: "Explain the human heart." });
      expect.unreachable("Expected PipelineError to be thrown.");
    } catch (error) {
      expect(error).toBeInstanceOf(PipelineError);
      expect((error as PipelineError).code).toBe("INTERNAL_ERROR");
      expect((error as PipelineError).message).not.toContain("sk-leak-secret-token-123");
    }
  });

  it("exposes backward-compatible WorldGenerator adapter via createPlannedWorldGenerator", async () => {
    const generator = createPlannedWorldGenerator({ clock: () => FIXED_DATE });
    const res = await generator.generate({
      prompt: "Show how photosynthesis works.",
      seed: 77,
    });

    expect(generator.provider).toBe("mock");
    expect(res.job.status).toBe("completed");
    expect(res.graph.worlds.length).toBe(2);
  });
});
