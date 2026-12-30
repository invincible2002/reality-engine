import type { GenerationJob, WorldGraph, WorldSpec } from "@/core/schema";

export interface WorldGraphSummary {
  readonly id: string;
  readonly title: string;
  readonly rootWorldId: string;
  readonly worldCount: number;
  readonly portalCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

/**
 * Persistence boundary for WorldGraphs, Worlds, and GenerationJobs.
 * Implemented in-memory during foundation phase and backed by Supabase later.
 */
export interface WorldRepository {
  saveGraph(graph: WorldGraph): Promise<WorldGraph>;
  getGraph(id: string): Promise<WorldGraph | null>;
  listGraphs(): Promise<WorldGraphSummary[]>;
  deleteGraph(id: string): Promise<boolean>;

  getWorld(graphId: string, worldId: string): Promise<WorldSpec | null>;

  saveJob(job: GenerationJob): Promise<GenerationJob>;
  getJob(id: string): Promise<GenerationJob | null>;
  listJobs(): Promise<GenerationJob[]>;
}
