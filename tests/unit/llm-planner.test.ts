import { describe, expect, it, vi } from "vitest";
import {
  DeterministicDemoPlanner,
  DeterministicIntentClassifier,
  processGenerationInput,
} from "@/core/planning";
import { LlmWorldPlanningService } from "@/services/ai";

async function makeSamplePlan() {
  const input = processGenerationInput({ prompt: "What is inside an atom?", seed: 42 });
  const intent = await new DeterministicIntentClassifier().classify(input);
  const plan = await new DeterministicDemoPlanner().plan(input, intent);
  return { input, intent, plan };
}

describe("LlmWorldPlanningService", () => {
  it("calls Gemini Interactions API with x-goog-api-key and validates structured output", async () => {
    const { input, intent, plan } = await makeSamplePlan();
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ output_text: JSON.stringify(plan) }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const service = new LlmWorldPlanningService({
      provider: "gemini",
      apiKey: "gem-test-key",
      fetchImpl: fetchMock,
    });
    const result = await service.plan(input, intent);

    expect(result.plannerMetadata.provider).toBe("gemini");
    expect(result.plannerMetadata.deterministic).toBe(false);

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://generativelanguage.googleapis.com/v1beta/interactions");
    expect((init?.headers as Record<string, string>)["x-goog-api-key"]).toBe("gem-test-key");
    const sentBody = JSON.parse(String(init?.body)) as { response_format: { mime_type: string } };
    expect(sentBody.response_format.mime_type).toBe("application/json");
  });

  it("supports OpenAI and Anthropic response envelopes", async () => {
    const { input, intent, plan } = await makeSamplePlan();

    const openaiFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ choices: [{ message: { content: JSON.stringify(plan) } }] }),
          { status: 200 },
        ),
      );
    const openaiService = new LlmWorldPlanningService({
      provider: "openai",
      apiKey: "oa-test-key",
      fetchImpl: openaiFetch,
    });
    expect((await openaiService.plan(input, intent)).plannerMetadata.provider).toBe("openai");

    const anthropicFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify(plan) }] }), {
        status: 200,
      }),
    );
    const anthropicService = new LlmWorldPlanningService({
      provider: "anthropic",
      apiKey: "an-test-key",
      fetchImpl: anthropicFetch,
    });
    expect((await anthropicService.plan(input, intent)).plannerMetadata.provider).toBe("anthropic");
  });

  it("rejects malformed JSON, schema-invalid output, and HTTP errors cleanly", async () => {
    const { input, intent } = await makeSamplePlan();

    const badJson = new LlmWorldPlanningService({
      provider: "gemini",
      apiKey: "k",
      fetchImpl: vi
        .fn<typeof fetch>()
        .mockResolvedValue(
          new Response(JSON.stringify({ output_text: "{broken" }), { status: 200 }),
        ),
    });
    await expect(badJson.plan(input, intent)).rejects.toMatchObject({ code: "INVALID_PLAN" });

    const invalidPlan = new LlmWorldPlanningService({
      provider: "gemini",
      apiKey: "k",
      fetchImpl: vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ output_text: JSON.stringify({ hello: "world" }) }), {
          status: 200,
        }),
      ),
    });
    await expect(invalidPlan.plan(input, intent)).rejects.toMatchObject({ code: "INVALID_PLAN" });

    const serverErr = new LlmWorldPlanningService({
      provider: "gemini",
      apiKey: "k",
      fetchImpl: vi.fn<typeof fetch>().mockResolvedValue(new Response("err", { status: 503 })),
    });
    await expect(serverErr.plan(input, intent)).rejects.toMatchObject({
      code: "INTERNAL_ERROR",
      retryable: true,
    });
  });
});
