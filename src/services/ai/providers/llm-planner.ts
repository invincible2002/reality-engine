import {
  PipelineError,
  SemanticWorldPlanSchema,
  type GenerationInput,
  type GenerationIntent,
  type PlanningOptions,
  type SemanticWorldPlan,
  type WorldPlanningService,
} from "@/core/planning";

export type ExternalLlmProvider = "gemini" | "openai" | "anthropic";

export interface LlmPlannerConfig {
  readonly provider: ExternalLlmProvider;
  readonly apiKey: string;
  readonly model?: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

const DEFAULT_MODELS: Readonly<Record<ExternalLlmProvider, string>> = {
  gemini: "gemini-3.8-flash",
  openai: "gpt-4o-mini",
  anthropic: "claude-sonnet-4-5",
};

const SYSTEM_INSTRUCTIONS = [
  "You are the REALITY ENGINE semantic planner.",
  "Return ONLY valid JSON matching SemanticWorldPlan schemaVersion 1.",
  "Separate established facts, proposed visuals, illustrative models, and needs-verification notes honestly.",
  "Never put URLs inside descriptions or sourceNote; place verified https:// references only in citations.",
  "Only use supported geometrySuggestion values: box, sphere, cylinder, cone, torus, torus-knot, icosahedron, octahedron, dodecahedron, capsule, plane, ring.",
].join(" ");

function buildUserPrompt(input: GenerationInput, intent: GenerationIntent): string {
  return JSON.stringify({
    question: input.normalizedPrompt,
    subjectCategory: intent.subjectCategory,
    mainSubject: intent.mainSubject,
    intentKind: intent.kind,
    seed: input.seed,
    maxEntities: input.maxEntities ?? 10,
    preferredMood: input.preferredMood ?? null,
    contextualConcepts: intent.contextualConcepts,
  });
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

/**
 * Provider-neutral server-only WorldPlanningService adapter supporting Gemini
 * Interactions API, OpenAI Chat Completions, and Anthropic Messages REST APIs.
 * Every model output is strictly validated via SemanticWorldPlanSchema before use.
 */
export class LlmWorldPlanningService implements WorldPlanningService {
  readonly provider: ExternalLlmProvider;
  readonly deterministic = false;
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(config: LlmPlannerConfig) {
    this.provider = config.provider;
    this.apiKey = config.apiKey.trim();
    if (!this.apiKey) {
      throw new Error(`AI API key is required for provider "${config.provider}".`);
    }
    this.model = config.model?.trim() || DEFAULT_MODELS[config.provider];
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.timeoutMs = config.timeoutMs ?? 25_000;
  }

  private async callProvider(promptText: string, signal?: AbortSignal): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener("abort", onExternalAbort, { once: true });

    try {
      let response: Response;

      if (this.provider === "gemini") {
        response = await this.fetchImpl(
          "https://generativelanguage.googleapis.com/v1beta/interactions",
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": this.apiKey,
            },
            body: JSON.stringify({
              model: this.model,
              input: `${SYSTEM_INSTRUCTIONS}\n\n${promptText}`,
              response_format: {
                type: "text",
                mime_type: "application/json",
                schema: { type: "object" },
              },
            }),
          },
        );
      } else if (this.provider === "openai") {
        response = await this.fetchImpl("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: this.model,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: SYSTEM_INSTRUCTIONS },
              { role: "user", content: promptText },
            ],
          }),
        });
      } else {
        response = await this.fetchImpl("https://api.anthropic.com/v1/messages", {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/json",
            "x-api-key": this.apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: this.model,
            max_tokens: 4096,
            system: SYSTEM_INSTRUCTIONS,
            messages: [{ role: "user", content: promptText }],
          }),
        });
      }

      if (!response.ok) {
        throw new PipelineError({
          code: "INTERNAL_ERROR",
          stage: "planning",
          message: `External AI provider returned HTTP ${response.status}.`,
          retryable: response.status >= 500 || response.status === 429,
        });
      }

      const data = (await response.json()) as Record<string, unknown>;
      if (this.provider === "gemini") {
        const direct = data.output_text;
        if (typeof direct === "string" && direct.trim().length > 0) return direct;
        const outputs = Array.isArray(data.outputs)
          ? (data.outputs as Array<{ text?: unknown }>)
          : [];
        const lastText = outputs.at(-1)?.text;
        if (typeof lastText === "string" && lastText.trim().length > 0) return lastText;
      } else if (this.provider === "openai") {
        const choices = Array.isArray(data.choices)
          ? (data.choices as Array<{ message?: { content?: unknown } }>)
          : [];
        const content = choices[0]?.message?.content;
        if (typeof content === "string" && content.trim().length > 0) return content;
      } else {
        const content = Array.isArray(data.content)
          ? (data.content as Array<{ type?: string; text?: unknown }>)
          : [];
        const textBlock = content.find(
          (block) => block.type === "text" && typeof block.text === "string",
        );
        if (textBlock && typeof textBlock.text === "string") return textBlock.text;
      }

      throw new PipelineError({
        code: "INVALID_PLAN",
        stage: "planning",
        message: "AI provider response did not include plan JSON content.",
        retryable: true,
      });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onExternalAbort);
    }
  }

  async plan(
    input: GenerationInput,
    intent: GenerationIntent,
    options?: PlanningOptions,
  ): Promise<SemanticWorldPlan> {
    if (options?.signal?.aborted) {
      throw new PipelineError({
        code: "ABORTED",
        stage: "planning",
        message: "World planning was cancelled.",
        retryable: true,
      });
    }

    const rawText = await this.callProvider(buildUserPrompt(input, intent), options?.signal);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(extractJsonText(rawText));
    } catch {
      throw new PipelineError({
        code: "INVALID_PLAN",
        stage: "planning",
        message: "AI provider returned malformed JSON for the semantic plan.",
        retryable: true,
      });
    }

    const validated = SemanticWorldPlanSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new PipelineError({
        code: "INVALID_PLAN",
        stage: "planning",
        message: validated.error.issues[0]?.message ?? "AI plan failed schema validation.",
        issues: validated.error.issues.map((issue) => ({
          code: "INVALID_PLAN",
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    return {
      ...validated.data,
      plannerMetadata: {
        ...validated.data.plannerMetadata,
        provider: this.provider,
        deterministic: false,
      },
    };
  }
}
