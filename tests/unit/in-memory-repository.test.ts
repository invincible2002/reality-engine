import { describe, expect, it } from "vitest";
import { MockGenerator } from "@/services/ai";
import { InMemoryWorldRepository } from "@/services/persistence";

describe("InMemoryWorldRepository", () => {
  it("supports graph CRUD, world lookup, and defensive cloning", async () => {
    const repo = new InMemoryWorldRepository();
    const generator = new MockGenerator({
      clock: () => new Date("2026-12-29T12:00:00.000Z"),
    });
    const { graph, job } = await generator.generate({
      prompt: "How does plate tectonics shape mountains?",
      seed: 101,
    });

    const saved = await repo.saveGraph(graph);
    saved.title = "MUTATED EXTERNALLY";

    const loaded = await repo.getGraph(graph.id);
    expect(loaded).not.toBeNull();
    expect(loaded?.title).toBe(graph.title);

    const summaries = await repo.listGraphs();
    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({
      id: graph.id,
      rootWorldId: graph.rootWorldId,
      worldCount: 2,
      portalCount: 1,
    });

    const world = await repo.getWorld(graph.id, graph.rootWorldId);
    expect(world?.id).toBe(graph.rootWorldId);
    expect(await repo.getWorld(graph.id, "missing-world")).toBeNull();
    expect(await repo.getWorld("missing-graph", graph.rootWorldId)).toBeNull();

    await repo.saveJob(job);
    const loadedJob = await repo.getJob(job.id);
    expect(loadedJob).toEqual(job);
    expect(await repo.listJobs()).toHaveLength(1);

    expect(await repo.deleteGraph(graph.id)).toBe(true);
    expect(await repo.deleteGraph(graph.id)).toBe(false);
    expect(await repo.getGraph(graph.id)).toBeNull();

    repo.clear();
    expect(await repo.listJobs()).toEqual([]);
  });

  it("orders listed graphs and jobs by updatedAt descending", async () => {
    const repo = new InMemoryWorldRepository();
    const earlier = await new MockGenerator({
      clock: () => new Date("2026-12-29T10:00:00.000Z"),
    }).generate({ prompt: "Earlier world", seed: 1 });
    const later = await new MockGenerator({
      clock: () => new Date("2026-12-29T14:00:00.000Z"),
    }).generate({ prompt: "Later world", seed: 2 });

    await repo.saveGraph(earlier.graph);
    await repo.saveGraph(later.graph);
    await repo.saveJob(earlier.job);
    await repo.saveJob(later.job);

    expect((await repo.listGraphs()).map((g) => g.id)).toEqual([later.graph.id, earlier.graph.id]);
    expect((await repo.listJobs()).map((j) => j.id)).toEqual([later.job.id, earlier.job.id]);
  });

  it("rejects invalid graphs before storing them", async () => {
    const repo = new InMemoryWorldRepository();
    const generator = new MockGenerator();
    const { graph } = await generator.generate({ prompt: "Valid prompt", seed: 9 });

    await expect(repo.saveGraph({ ...graph, rootWorldId: "does-not-exist" })).rejects.toThrow();
    expect(await repo.listGraphs()).toEqual([]);
  });
});
