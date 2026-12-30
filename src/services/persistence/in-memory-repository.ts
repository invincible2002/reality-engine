import {
  GenerationJobSchema,
  WorldGraphSchema,
  type GenerationJob,
  type WorldGraph,
  type WorldSpec,
} from "@/core/schema";
import type { WorldGraphSummary, WorldRepository } from "./types";

function clone<T>(value: T): T {
  return structuredClone(value);
}

/**
 * Ephemeral, validated in-memory implementation of WorldRepository.
 * Defensive cloning prevents callers from mutating stored records directly.
 */
export class InMemoryWorldRepository implements WorldRepository {
  private readonly graphs = new Map<string, WorldGraph>();
  private readonly jobs = new Map<string, GenerationJob>();

  async saveGraph(rawGraph: WorldGraph): Promise<WorldGraph> {
    const validated = WorldGraphSchema.parse(rawGraph);
    this.graphs.set(validated.id, clone(validated));
    return clone(validated);
  }

  async getGraph(id: string): Promise<WorldGraph | null> {
    const found = this.graphs.get(id);
    return found ? clone(found) : null;
  }

  async listGraphs(): Promise<WorldGraphSummary[]> {
    return Array.from(this.graphs.values())
      .map((graph) => ({
        id: graph.id,
        title: graph.title,
        rootWorldId: graph.rootWorldId,
        worldCount: graph.worlds.length,
        portalCount: graph.portals.length,
        createdAt: graph.createdAt,
        updatedAt: graph.updatedAt,
      }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async deleteGraph(id: string): Promise<boolean> {
    return this.graphs.delete(id);
  }

  async getWorld(graphId: string, worldId: string): Promise<WorldSpec | null> {
    const graph = this.graphs.get(graphId);
    if (!graph) {
      return null;
    }
    const world = graph.worlds.find((candidate) => candidate.id === worldId);
    return world ? clone(world) : null;
  }

  async saveJob(rawJob: GenerationJob): Promise<GenerationJob> {
    const validated = GenerationJobSchema.parse(rawJob);
    this.jobs.set(validated.id, clone(validated));
    return clone(validated);
  }

  async getJob(id: string): Promise<GenerationJob | null> {
    const found = this.jobs.get(id);
    return found ? clone(found) : null;
  }

  async listJobs(): Promise<GenerationJob[]> {
    return Array.from(this.jobs.values())
      .map((job) => clone(job))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  clear(): void {
    this.graphs.clear();
    this.jobs.clear();
  }
}
