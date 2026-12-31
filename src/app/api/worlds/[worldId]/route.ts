import { NextResponse } from "next/server";
import { WorldIdSchema } from "@/core/schema";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";
import { getServerPersistenceStore } from "@/services/persistence";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ worldId: string }> }) {
  const { worldId } = await context.params;
  const parsedId = WorldIdSchema.safeParse(worldId);
  if (!parsedId.success) {
    return NextResponse.json(
      {
        status: "error",
        error: { code: "INVALID_WORLD_ID", message: "World identifier format is invalid." },
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const demoMatch = DEMO_WORLD_GRAPH.worlds.find((world) => world.id === parsedId.data);
  if (demoMatch) {
    return NextResponse.json(
      {
        status: "ok",
        repository: "built-in",
        graph: DEMO_WORLD_GRAPH,
        plan: null,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const store = getServerPersistenceStore();
    const found = await store.findByWorldId(parsedId.data);
    if (!found) {
      return NextResponse.json(
        {
          status: "error",
          error: { code: "WORLD_NOT_FOUND", message: "World was not found." },
        },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        repository: store.provider,
        graph: found.graph,
        plan: found.plan,
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        error: { code: "INTERNAL_ERROR", message: "Could not retrieve world." },
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
