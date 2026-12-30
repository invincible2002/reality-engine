import {
  getOutgoingPortals,
  getRelatedWorlds,
  getWorldBreadcrumbs,
  getWorldById,
  getWorldEntityById,
  type ResolvedPortalConnection,
} from "@/core/graph";
import type { WorldEntity, WorldSpec } from "@/core/schema";
import type { RealityStoreState } from "./types";

export function selectActiveWorld(state: RealityStoreState): WorldSpec | undefined {
  if (!state.worldGraph || !state.activeWorldId) return undefined;
  return getWorldById(state.worldGraph, state.activeWorldId);
}

export function selectSelectedEntity(state: RealityStoreState): WorldEntity | undefined {
  const world = selectActiveWorld(state);
  if (!world || !state.selectedEntityId) return undefined;
  return getWorldEntityById(world, state.selectedEntityId);
}

export function selectOutgoingPortals(state: RealityStoreState): ResolvedPortalConnection[] {
  if (!state.worldGraph || !state.activeWorldId) return [];
  return getOutgoingPortals(state.worldGraph, state.activeWorldId);
}

export function selectRelatedWorlds(state: RealityStoreState): WorldSpec[] {
  if (!state.worldGraph || !state.activeWorldId) return [];
  return getRelatedWorlds(state.worldGraph, state.activeWorldId);
}

export function selectBreadcrumbs(state: RealityStoreState): WorldSpec[] {
  if (!state.worldGraph || !state.activeWorldId) return [];
  const activeHistory =
    state.historyIndex >= 0 ? state.history.slice(0, state.historyIndex + 1) : [];
  return getWorldBreadcrumbs(state.worldGraph, state.activeWorldId, activeHistory);
}
