import { describe, expect, it, vi } from "vitest";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";
import { SupabaseWorldRepository } from "@/services/persistence";

describe("SupabaseWorldRepository", () => {
  it("upserts graphs and world_index rows with server auth headers", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 201 }));
    const repo = new SupabaseWorldRepository({
      url: "https://example.supabase.co",
      apiKey: "test-server-key",
      fetchImpl: fetchMock,
    });

    const saved = await repo.saveGraph(DEMO_WORLD_GRAPH);
    expect(saved.id).toBe(DEMO_WORLD_GRAPH.id);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const [firstUrl, firstInit] = fetchMock.mock.calls[0]!;
    expect(String(firstUrl)).toBe(
      "https://example.supabase.co/rest/v1/world_graphs?on_conflict=id",
    );
    expect((firstInit?.headers as Record<string, string>).apikey).toBe("test-server-key");

    const [secondUrl] = fetchMock.mock.calls[1]!;
    expect(String(secondUrl)).toBe(
      "https://example.supabase.co/rest/v1/world_index?on_conflict=world_id",
    );
  });

  it("reads graphs and resolves worldId via world_index with Zod validation", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            { world_id: "origin-world", graph_id: DEMO_WORLD_GRAPH.id, plan_json: null },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: DEMO_WORLD_GRAPH.id,
              root_world_id: DEMO_WORLD_GRAPH.rootWorldId,
              title: DEMO_WORLD_GRAPH.title,
              graph_json: DEMO_WORLD_GRAPH,
              created_at: DEMO_WORLD_GRAPH.createdAt,
              updated_at: DEMO_WORLD_GRAPH.updatedAt,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );

    const repo = new SupabaseWorldRepository({
      url: "https://example.supabase.co",
      apiKey: "test-server-key",
      fetchImpl: fetchMock,
    });

    const found = await repo.findByWorldId("origin-world");
    expect(found?.graph.id).toBe(DEMO_WORLD_GRAPH.id);
    expect(found?.plan).toBeNull();
  });

  it("handles HTTP errors cleanly and supports delete/listGraphs", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: "g1" }]), { status: 200 }))
      .mockResolvedValueOnce(new Response("boom", { status: 500 }));

    const repo = new SupabaseWorldRepository({
      url: "https://example.supabase.co",
      apiKey: "test-server-key",
      fetchImpl: fetchMock,
    });

    expect(await repo.deleteGraph("g1")).toBe(true);
    await expect(repo.listGraphs()).rejects.toThrow(/HTTP 500/);
  });
});
