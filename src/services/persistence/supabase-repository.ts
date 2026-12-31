import { SemanticWorldPlanSchema, type SemanticWorldPlan } from "@/core/planning";
import {
  GenerationJobSchema,
  WorldGraphSchema,
  type GenerationJob,
  type WorldGraph,
  type WorldSpec,
} from "@/core/schema";
import type { WorldGraphSummary, WorldRepository } from "./types";

export interface SupabaseRepositoryConfig {
  readonly url: string;
  readonly apiKey: string;
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

export interface PersistedWorldLookup {
  readonly graph: WorldGraph;
  readonly plan: SemanticWorldPlan | null;
}

interface GraphRow {
  id: string;
  root_world_id: string;
  title: string;
  graph_json: unknown;
  created_at: string;
  updated_at: string;
}

interface WorldIndexRow {
  world_id: string;
  graph_id: string;
  plan_json: unknown;
}

interface JobRow {
  id: string;
  job_json: unknown;
}

function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://")) {
    throw new Error("Supabase URL must start with http:// or https://.");
  }
  return trimmed;
}

/**
 * Dependency-free Supabase PostgREST adapter fulfilling the WorldRepository contract.
 * Keeps secrets strictly server-side; all reads and writes are validated via Zod.
 */
export class SupabaseWorldRepository implements WorldRepository {
  private readonly restBase: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  constructor(config: SupabaseRepositoryConfig) {
    this.restBase = `${normalizeBaseUrl(config.url)}/rest/v1`;
    this.apiKey = config.apiKey.trim();
    if (!this.apiKey) {
      throw new Error("Supabase API key is required.");
    }
    this.fetchImpl = config.fetchImpl ?? fetch;
    this.timeoutMs = config.timeoutMs ?? 8000;
  }

  private async request(path: string, init: RequestInit = {}): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      return await this.fetchImpl(`${this.restBase}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          apikey: this.apiKey,
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async saveGraph(rawGraph: WorldGraph, plan?: SemanticWorldPlan): Promise<WorldGraph> {
    const validated = WorldGraphSchema.parse(rawGraph);
    const validatedPlan = plan ? SemanticWorldPlanSchema.parse(plan) : undefined;

    const graphResponse = await this.request("/world_graphs?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        id: validated.id,
        root_world_id: validated.rootWorldId,
        title: validated.title,
        graph_json: validated,
        is_public: true,
        created_at: validated.createdAt,
        updated_at: validated.updatedAt,
      }),
    });

    if (!graphResponse.ok) {
      throw new Error(`Supabase saveGraph failed with HTTP ${graphResponse.status}.`);
    }

    const indexRows = validated.worlds.map((world) => ({
      world_id: world.id,
      graph_id: validated.id,
      plan_json: validatedPlan ?? null,
    }));

    const indexResponse = await this.request("/world_index?on_conflict=world_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(indexRows),
    });

    if (!indexResponse.ok) {
      throw new Error(`Supabase world_index upsert failed with HTTP ${indexResponse.status}.`);
    }

    return validated;
  }

  async getGraph(id: string): Promise<WorldGraph | null> {
    const response = await this.request(
      `/world_graphs?id=eq.${encodeURIComponent(id)}&select=id,root_world_id,title,graph_json,created_at,updated_at&limit=1`,
    );
    if (!response.ok) {
      throw new Error(`Supabase getGraph failed with HTTP ${response.status}.`);
    }
    const rows = (await response.json()) as GraphRow[];
    const first = rows[0];
    if (!first) return null;
    return WorldGraphSchema.parse(first.graph_json);
  }

  async findByWorldId(worldId: string): Promise<PersistedWorldLookup | null> {
    const indexResponse = await this.request(
      `/world_index?world_id=eq.${encodeURIComponent(worldId)}&select=world_id,graph_id,plan_json&limit=1`,
    );
    if (!indexResponse.ok) {
      throw new Error(`Supabase findByWorldId failed with HTTP ${indexResponse.status}.`);
    }
    const indexRows = (await indexResponse.json()) as WorldIndexRow[];
    const indexRow = indexRows[0];
    if (!indexRow) return null;

    const graph = await this.getGraph(indexRow.graph_id);
    if (!graph) return null;

    const parsedPlan = indexRow.plan_json
      ? SemanticWorldPlanSchema.safeParse(indexRow.plan_json)
      : null;

    return {
      graph,
      plan: parsedPlan?.success ? parsedPlan.data : null,
    };
  }

  async listGraphs(): Promise<WorldGraphSummary[]> {
    const response = await this.request(
      "/world_graphs?select=id,root_world_id,title,graph_json,created_at,updated_at&order=updated_at.desc&limit=50",
    );
    if (!response.ok) {
      throw new Error(`Supabase listGraphs failed with HTTP ${response.status}.`);
    }
    const rows = (await response.json()) as GraphRow[];
    const summaries: WorldGraphSummary[] = [];
    for (const row of rows) {
      const parsed = WorldGraphSchema.safeParse(row.graph_json);
      if (!parsed.success) continue;
      const g = parsed.data;
      summaries.push({
        id: g.id,
        title: g.title,
        rootWorldId: g.rootWorldId,
        worldCount: g.worlds.length,
        portalCount: g.portals.length,
        createdAt: g.createdAt,
        updatedAt: g.updatedAt,
      });
    }
    return summaries;
  }

  async deleteGraph(id: string): Promise<boolean> {
    const response = await this.request(`/world_graphs?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    });
    if (!response.ok) {
      throw new Error(`Supabase deleteGraph failed with HTTP ${response.status}.`);
    }
    const deleted = (await response.json()) as unknown[];
    return deleted.length > 0;
  }

  async getWorld(graphId: string, worldId: string): Promise<WorldSpec | null> {
    const graph = await this.getGraph(graphId);
    if (!graph) return null;
    return graph.worlds.find((candidate) => candidate.id === worldId) ?? null;
  }

  async saveJob(rawJob: GenerationJob): Promise<GenerationJob> {
    const validated = GenerationJobSchema.parse(rawJob);
    const response = await this.request("/generation_jobs?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({
        id: validated.id,
        status: validated.status,
        provider: validated.provider,
        result_graph_id: validated.resultGraphId ?? null,
        job_json: validated,
        created_at: validated.createdAt,
        updated_at: validated.updatedAt,
      }),
    });
    if (!response.ok) {
      throw new Error(`Supabase saveJob failed with HTTP ${response.status}.`);
    }
    return validated;
  }

  async getJob(id: string): Promise<GenerationJob | null> {
    const response = await this.request(
      `/generation_jobs?id=eq.${encodeURIComponent(id)}&select=id,job_json&limit=1`,
    );
    if (!response.ok) {
      throw new Error(`Supabase getJob failed with HTTP ${response.status}.`);
    }
    const rows = (await response.json()) as JobRow[];
    const first = rows[0];
    if (!first) return null;
    return GenerationJobSchema.parse(first.job_json);
  }

  async listJobs(): Promise<GenerationJob[]> {
    const response = await this.request(
      "/generation_jobs?select=id,job_json&order=updated_at.desc&limit=50",
    );
    if (!response.ok) {
      throw new Error(`Supabase listJobs failed with HTTP ${response.status}.`);
    }
    const rows = (await response.json()) as JobRow[];
    const jobs: GenerationJob[] = [];
    for (const row of rows) {
      const parsed = GenerationJobSchema.safeParse(row.job_json);
      if (parsed.success) jobs.push(parsed.data);
    }
    return jobs;
  }
}
