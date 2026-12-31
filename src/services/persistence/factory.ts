import type { SemanticWorldPlan } from "@/core/planning";
import type { WorldGraph } from "@/core/schema";
import { getServerEnv } from "@/lib/env";
import { InMemoryWorldRepository } from "./in-memory-repository";
import { SupabaseWorldRepository, type PersistedWorldLookup } from "./supabase-repository";
import type { WorldGraphSummary, WorldRepository } from "./types";

interface ServerPersistenceStore {
  readonly provider: "memory" | "supabase";
  readonly repository: WorldRepository;
  saveGenerated(graph: WorldGraph, plan?: SemanticWorldPlan): Promise<void>;
  findByWorldId(worldId: string): Promise<PersistedWorldLookup | null>;
  listSummaries(): Promise<WorldGraphSummary[]>;
}

const MAX_MEMORY_PLANS = 200;

declare global {
  var __realityEngineMemoryRepo: InMemoryWorldRepository | undefined;
  var __realityEngineMemoryPlans:
    Map<string, { graphId: string; plan: SemanticWorldPlan | null }> | undefined;
}

function getMemoryStore(): ServerPersistenceStore {
  if (!globalThis.__realityEngineMemoryRepo) {
    globalThis.__realityEngineMemoryRepo = new InMemoryWorldRepository();
  }
  if (!globalThis.__realityEngineMemoryPlans) {
    globalThis.__realityEngineMemoryPlans = new Map();
  }
  const repo = globalThis.__realityEngineMemoryRepo;
  const planIndex = globalThis.__realityEngineMemoryPlans;

  return {
    provider: "memory",
    repository: repo,
    async saveGenerated(graph, plan) {
      await repo.saveGraph(graph);
      for (const world of graph.worlds) {
        if (planIndex.size >= MAX_MEMORY_PLANS && !planIndex.has(world.id)) {
          const oldestKey = planIndex.keys().next().value;
          if (oldestKey) planIndex.delete(oldestKey);
        }
        planIndex.set(world.id, { graphId: graph.id, plan: plan ?? null });
      }
    },
    async findByWorldId(worldId) {
      const entry = planIndex.get(worldId);
      if (!entry) return null;
      const graph = await repo.getGraph(entry.graphId);
      if (!graph) {
        planIndex.delete(worldId);
        return null;
      }
      return { graph, plan: entry.plan };
    },
    async listSummaries() {
      return repo.listGraphs();
    },
  };
}

/**
 * Selects Supabase when configured via WORLD_REPOSITORY_PROVIDER="supabase" with valid
 * server credentials, otherwise returns the bounded process-local in-memory singleton.
 */
export function getServerPersistenceStore(): ServerPersistenceStore {
  const env = getServerEnv();
  if (
    env.WORLD_REPOSITORY_PROVIDER === "supabase" &&
    env.NEXT_PUBLIC_SUPABASE_URL &&
    (env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  ) {
    const supabaseRepo = new SupabaseWorldRepository({
      url: env.NEXT_PUBLIC_SUPABASE_URL,
      apiKey: env.SUPABASE_SERVICE_ROLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    });
    return {
      provider: "supabase",
      repository: supabaseRepo,
      async saveGenerated(graph, plan) {
        await supabaseRepo.saveGraph(graph, plan);
      },
      async findByWorldId(worldId) {
        return supabaseRepo.findByWorldId(worldId);
      },
      async listSummaries() {
        return supabaseRepo.listGraphs();
      },
    };
  }

  return getMemoryStore();
}
