import { describe, expect, it } from "vitest";
import {
  DISCOVERY_CATEGORIES,
  DISCOVERY_EXAMPLES,
  FEATURED_DISCOVERIES,
  PLACEHOLDER_EXAMPLES,
} from "@/core/catalog/discovery";
import {
  DeterministicDemoPlanner,
  DeterministicIntentClassifier,
  DeterministicWorldCompiler,
  processGenerationInput,
} from "@/core/planning";

describe("Discovery catalog prompt compatibility", () => {
  const classifier = new DeterministicIntentClassifier();
  const planner = new DeterministicDemoPlanner();
  const compiler = new DeterministicWorldCompiler();

  const allPrompts = [
    ...DISCOVERY_EXAMPLES.map((item) => item.prompt),
    ...DISCOVERY_CATEGORIES.map((item) => item.starterPrompt),
    ...FEATURED_DISCOVERIES.map((item) => item.prompt),
    ...PLACEHOLDER_EXAMPLES,
  ];

  it("compiles every example, category starter, featured discovery, and placeholder prompt cleanly", async () => {
    for (const prompt of allPrompts) {
      const input = processGenerationInput({ prompt, seed: 2026 });
      const intent = await classifier.classify(input);
      expect(intent.subjectCategory, `category for "${prompt}"`).not.toBe("unsupported");
      expect(intent.subjectCategory, `category for "${prompt}"`).not.toBe("ambiguous");

      const plan = await planner.plan(input, intent);
      const compiled = compiler.compile(plan, {
        seedOverride: 2026,
        clock: () => new Date("2026-12-31T00:00:00.000Z"),
      });
      expect(compiled.ok, `compile failed for "${prompt}"`).toBe(true);
    }
  });

  it("defines 6 unique discovery examples and 6 unique categories", () => {
    expect(DISCOVERY_EXAMPLES).toHaveLength(6);
    expect(DISCOVERY_CATEGORIES).toHaveLength(6);
    expect(new Set(DISCOVERY_CATEGORIES.map((c) => c.category)).size).toBe(6);
  });
});
