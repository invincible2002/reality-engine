import { describe, expect, it } from "vitest";
import { MockGenerator } from "@/services/ai";

const FIXED_DATE = new Date("2026-12-29T12:00:00.000Z");

describe("MockGenerator", () => {
  it("generates deterministic, schema-valid interconnected graphs", async () => {
    const generator = new MockGenerator({ clock: () => FIXED_DATE });
    const progressEvents: Array<[number, string]> = [];

    const first = await generator.generate(
      {
        prompt: "How do coral reefs sustain marine biodiversity?",
        seed: 2026,
        maxEntities: 4,
        preferredMood: "daylight",
      },
      {
        onProgress: (progress, status) => progressEvents.push([progress, status]),
      },
    );

    const second = await generator.generate({
      prompt: "How do coral reefs sustain marine biodiversity?",
      seed: 2026,
      maxEntities: 4,
      preferredMood: "daylight",
    });

    expect(first).toEqual(second);
    expect(first.graph.worlds).toHaveLength(2);
    expect(first.graph.portals).toHaveLength(1);
    expect(first.graph.worlds[0]?.entities).toHaveLength(4);
    expect(first.graph.worlds[0]?.environment.mood).toBe("daylight");
    expect(first.job.status).toBe("completed");
    expect(first.job.provider).toBe("mock");
    expect(first.job.resultGraphId).toBe(first.graph.id);
    expect(progressEvents).toEqual([
      [25, "generating"],
      [75, "validating"],
      [100, "completed"],
    ]);
  });

  it("produces different layouts for different seeds", async () => {
    const generator = new MockGenerator({ clock: () => FIXED_DATE });
    const a = await generator.generate({ prompt: "Explore ancient trade routes", seed: 1 });
    const b = await generator.generate({ prompt: "Explore ancient trade routes", seed: 2 });

    expect(a.graph.worlds[0]?.entities[0]?.transform.position).not.toEqual(
      b.graph.worlds[0]?.entities[0]?.transform.position,
    );
  });

  it("rejects prompts shorter than 3 characters", async () => {
    const generator = new MockGenerator();
    await expect(generator.generate({ prompt: "hi" })).rejects.toThrow();
  });

  it("aborts immediately when AbortSignal is already aborted", async () => {
    const generator = new MockGenerator();
    const controller = new AbortController();
    controller.abort();

    await expect(
      generator.generate({ prompt: "Explore deep ocean vents" }, { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});
