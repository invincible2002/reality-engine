import { WorldExplorer } from "@/components/hud";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";

export function generateStaticParams() {
  return DEMO_WORLD_GRAPH.worlds.map((world) => ({
    worldId: world.id,
  }));
}

export default async function ExploreWorldPage({
  params,
}: {
  params: Promise<{ worldId: string }>;
}) {
  const { worldId } = await params;
  return <WorldExplorer initialWorldId={worldId} />;
}
