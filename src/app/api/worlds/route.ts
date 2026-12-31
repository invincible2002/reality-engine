import { NextResponse } from "next/server";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";
import { getServerPersistenceStore } from "@/services/persistence";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const store = getServerPersistenceStore();
    const saved = await store.listSummaries();
    const demoSummary = {
      id: DEMO_WORLD_GRAPH.id,
      title: DEMO_WORLD_GRAPH.title,
      rootWorldId: DEMO_WORLD_GRAPH.rootWorldId,
      worldCount: DEMO_WORLD_GRAPH.worlds.length,
      portalCount: DEMO_WORLD_GRAPH.portals.length,
      createdAt: DEMO_WORLD_GRAPH.createdAt,
      updatedAt: DEMO_WORLD_GRAPH.updatedAt,
      builtIn: true,
    };

    return NextResponse.json(
      {
        status: "ok",
        repository: store.provider,
        graphs: [demoSummary, ...saved.map((entry) => ({ ...entry, builtIn: false }))],
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        error: { code: "INTERNAL_ERROR", message: "Could not list saved worlds." },
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
