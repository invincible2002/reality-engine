import { describe, expect, it } from "vitest";
import {
  DeterministicIntentClassifier,
  PipelineError,
  processGenerationInput,
} from "@/core/planning";
import { WORLD_LIMITS } from "@/core/schema";

describe("processGenerationInput", () => {
  it("normalizes whitespace and control characters while preserving originalPrompt", () => {
    const rawPrompt = "  Explain\t\tthe   human\nheart.\u0007  ";
    const input = processGenerationInput({ prompt: rawPrompt });

    expect(input.originalPrompt).toBe(rawPrompt);
    expect(input.normalizedPrompt).toBe("Explain the human heart.");
    expect(input.wordCount).toBe(4);
    expect(input.tokens).toContain("human");
    expect(input.tokens).toContain("heart");
    expect(input.seed).toBeGreaterThanOrEqual(0);
  });

  it("produces deterministic seed for equivalent normalized prompts", () => {
    const a = processGenerationInput({ prompt: "Explore the Milky Way galaxy" });
    const b = processGenerationInput({ prompt: "  explore   the   milky way galaxy  " });

    expect(a.seed).toBe(b.seed);
  });

  it("rejects empty, short, punctuation-only, and overlong prompts with typed codes", () => {
    expect(() => processGenerationInput({ prompt: "   \n\t  " })).toThrowError(PipelineError);
    try {
      processGenerationInput({ prompt: "   \n\t  " });
    } catch (error) {
      expect((error as PipelineError).code).toBe("EMPTY_PROMPT");
    }

    try {
      processGenerationInput({ prompt: "hi" });
    } catch (error) {
      expect((error as PipelineError).code).toBe("PROMPT_TOO_SHORT");
    }

    try {
      processGenerationInput({ prompt: "???!!!" });
    } catch (error) {
      expect((error as PipelineError).code).toBe("INVALID_INPUT");
    }

    try {
      processGenerationInput({ prompt: "a".repeat(WORLD_LIMITS.MAX_PROMPT_LENGTH + 1) });
    } catch (error) {
      expect((error as PipelineError).code).toBe("PROMPT_TOO_LONG");
    }
  });

  it("rejects malformed optional fields and non-object requests", () => {
    expect(() => processGenerationInput("explain an atom")).toThrowError(PipelineError);
    expect(() => processGenerationInput({ prompt: "Explain an atom", seed: -1 })).toThrowError(
      PipelineError,
    );
    expect(() =>
      processGenerationInput({ prompt: "Explain an atom", maxEntities: 999 }),
    ).toThrowError(PipelineError);
    expect(() =>
      processGenerationInput({ prompt: "Explain an atom", preferredMood: "neon-storm" }),
    ).toThrowError(PipelineError);
  });
});

describe("DeterministicIntentClassifier", () => {
  const classifier = new DeterministicIntentClassifier();

  it("classifies all eight specification prompts to their expected domains and templates", async () => {
    const cases = [
      {
        prompt: "Explain the human heart.",
        category: "human-biology",
        templateId: "biology-human-heart",
        kind: "explain",
      },
      {
        prompt: "Explore the Milky Way galaxy.",
        category: "astronomy-space",
        templateId: "astronomy-milky-way",
        kind: "explore",
      },
      {
        prompt: "Show how photosynthesis works.",
        category: "ecology-living",
        templateId: "ecology-photosynthesis",
        kind: "process",
      },
      {
        prompt: "What is inside an atom?",
        category: "physics-atomic",
        templateId: "physics-atom",
        kind: "structure",
      },
      {
        prompt: "Explore the human nervous system.",
        category: "human-biology",
        templateId: "biology-nervous-system",
        kind: "explore",
      },
      {
        prompt: "Explain how an earthquake happens.",
        category: "earth-science",
        templateId: "earth-earthquake",
        kind: "process",
      },
      {
        prompt: "Show the lifecycle of a butterfly.",
        category: "ecology-living",
        templateId: "ecology-butterfly-lifecycle",
        kind: "lifecycle",
      },
      {
        prompt: "Explore the structure of a computer processor.",
        category: "technology-computing",
        templateId: "tech-cpu",
        kind: "structure",
      },
    ] as const;

    for (const item of cases) {
      const input = processGenerationInput({ prompt: item.prompt });
      const intent = await classifier.classify(input);

      expect(intent.subjectCategory).toBe(item.category);
      expect(intent.matchedTemplateId).toBe(item.templateId);
      expect(intent.kind).toBe(item.kind);
      expect(intent.needsClarification).toBe(false);
      expect(intent.classifierMetadata.deterministic).toBe(true);
      expect(intent.contextualConcepts.length).toBeGreaterThan(0);
    }
  });

  it("flags compare intent properly", async () => {
    const input = processGenerationInput({
      prompt: "Compare protons and neutrons inside an atom",
    });
    const intent = await classifier.classify(input);

    expect(intent.kind).toBe("compare");
    expect(intent.subjectCategory).toBe("physics-atomic");
  });

  it("marks out-of-scope and vague prompts clearly", async () => {
    const outOfScope = await classifier.classify(
      processGenerationInput({ prompt: "Write a poem about buying shoes" }),
    );
    expect(outOfScope.subjectCategory).toBe("unsupported");
    expect(outOfScope.needsClarification).toBe(true);

    const vague = await classifier.classify(
      processGenerationInput({ prompt: "Explore something cool" }),
    );
    expect(vague.subjectCategory).toBe("ambiguous");
    expect(vague.needsClarification).toBe(true);

    const unrelated = await classifier.classify(
      processGenerationInput({ prompt: "Medieval taxation policies in Burgundy" }),
    );
    expect(unrelated.subjectCategory).toBe("unsupported");
    expect(unrelated.needsClarification).toBe(true);
  });

  it("honors AbortSignal during classification", async () => {
    const controller = new AbortController();
    controller.abort();
    const input = processGenerationInput({ prompt: "Explore the Milky Way galaxy" });

    await expect(classifier.classify(input, { signal: controller.signal })).rejects.toMatchObject({
      code: "ABORTED",
      stage: "classifying",
    });
  });
});
