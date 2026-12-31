import type { StateCreator } from "zustand";
import {
  getOutgoingPortals,
  getWorldById,
  getWorldEntityById,
  validatePortalEdge,
  validateWorldGraphIntegrity,
} from "@/core/graph";
import { WORLD_LIMITS, WorldGraphSchema, type Vec3 } from "@/core/schema";
import type {
  CameraSlice,
  GenerationSlice,
  NavigationSlice,
  RealityStoreState,
  SelectionSlice,
  UiSlice,
  WorldSlice,
} from "./types";

let cameraCommandCounter = 0;

function nextCameraCommandId(): number {
  cameraCommandCounter += 1;
  return cameraCommandCounter;
}

function clampCoord(value: number): number {
  return Math.max(-WORLD_LIMITS.MAX_WORLD_BOUND, Math.min(WORLD_LIMITS.MAX_WORLD_BOUND, value));
}

function computeFocusView(
  position: Vec3,
  scale: Vec3,
  cameraPos: Vec3,
): {
  position: Vec3;
  target: Vec3;
} {
  const maxDim = Math.max(scale[0], scale[1], scale[2], 1);
  const distance = Math.min(48, Math.max(6.2, maxDim * 3.1 + 3.2));

  const dx = cameraPos[0] - position[0];
  const dy = cameraPos[1] - position[1];
  const dz = cameraPos[2] - position[2];
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;

  const dirX = dx / len;
  const dirY = Math.max(0.22, Math.min(0.65, dy / len));
  const dirZ = dz / len;
  const normLen = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ) || 1;

  return {
    target: [clampCoord(position[0]), clampCoord(position[1]), clampCoord(position[2])],
    position: [
      clampCoord(position[0] + (dirX / normLen) * distance),
      clampCoord(position[1] + (dirY / normLen) * distance),
      clampCoord(position[2] + (dirZ / normLen) * distance),
    ],
  };
}

export const createWorldSlice: StateCreator<RealityStoreState, [], [], WorldSlice> = (
  set,
  get,
) => ({
  worldGraph: null,
  activeWorldId: null,
  integrityReport: null,
  customGraphs: {},
  customPlansByWorldId: {},

  registerGeneratedGraph: (rawGraph, plan) => {
    const integrityReport = validateWorldGraphIntegrity(rawGraph);
    const parsed = WorldGraphSchema.safeParse(rawGraph);
    if (!parsed.success || !integrityReport.valid) {
      set({
        lastError:
          integrityReport.issues.find((i) => i.severity === "error")?.message ??
          "Generated WorldGraph failed validation.",
      });
      return false;
    }

    const graph = parsed.data;
    set((state) => {
      const nextGraphs = { ...state.customGraphs, [graph.id]: graph };
      const nextPlans = { ...state.customPlansByWorldId };
      if (plan) {
        for (const world of graph.worlds) {
          nextPlans[world.id] = plan;
        }
      }
      return {
        customGraphs: nextGraphs,
        customPlansByWorldId: nextPlans,
        lastError: null,
      };
    });
    return true;
  },

  loadWorldGraph: (rawGraph, initialWorldId) => {
    const integrityReport = validateWorldGraphIntegrity(rawGraph);
    const parsed = WorldGraphSchema.safeParse(rawGraph);

    if (!parsed.success || !integrityReport.valid) {
      const errorMsg =
        integrityReport.issues.find((i) => i.severity === "error")?.message ??
        "Invalid WorldGraph data.";
      set({
        integrityReport,
        lastError: errorMsg,
      });
      return false;
    }

    const graph = parsed.data;
    const requestedWorld =
      initialWorldId && getWorldById(graph, initialWorldId) ? initialWorldId : graph.rootWorldId;
    const initialWorld = getWorldById(graph, requestedWorld);

    set({
      worldGraph: graph,
      activeWorldId: requestedWorld,
      integrityReport,
      selectedEntityId: null,
      hoveredEntityId: null,
      inspectorOpen: false,
      history: [requestedWorld],
      historyIndex: 0,
      activeTransition: null,
      lastError: null,
      cameraCommand: initialWorld
        ? {
            id: nextCameraCommandId(),
            kind: "reset",
            position: initialWorld.camera.position,
            target: initialWorld.camera.target,
            fov: initialWorld.camera.fov,
            immediate: true,
          }
        : null,
    });

    return true;
  },

  setActiveWorld: (worldId, options) => {
    const { worldGraph, history, historyIndex, activeWorldId } = get();
    if (!worldGraph) {
      set({ lastError: "No world graph loaded." });
      return false;
    }

    const targetWorld = getWorldById(worldGraph, worldId);
    if (!targetWorld) {
      set({ lastError: `World "${worldId}" does not exist in the active graph.` });
      return false;
    }

    const pushHistory = options?.pushHistory ?? true;
    let nextHistory = history;
    let nextIndex = historyIndex;

    if (pushHistory && activeWorldId !== worldId) {
      const truncated = history.slice(0, historyIndex + 1);
      nextHistory = [...truncated, worldId];
      nextIndex = nextHistory.length - 1;
    }

    set({
      activeWorldId: worldId,
      selectedEntityId: null,
      hoveredEntityId: null,
      inspectorOpen: false,
      portalDrawerOpen: false,
      objectListOpen: false,
      history: nextHistory,
      historyIndex: nextIndex,
      lastError: null,
      cameraCommand: {
        id: nextCameraCommandId(),
        kind: "reset",
        position: targetWorld.camera.position,
        target: targetWorld.camera.target,
        fov: targetWorld.camera.fov,
        immediate: true,
      },
    });
    return true;
  },
});

export const createSelectionSlice: StateCreator<RealityStoreState, [], [], SelectionSlice> = (
  set,
  get,
) => ({
  selectedEntityId: null,
  hoveredEntityId: null,

  selectEntity: (entityId, options) => {
    if (entityId === null) {
      set({ selectedEntityId: null, inspectorOpen: false });
      return;
    }

    const { worldGraph, activeWorldId } = get();
    const activeWorld =
      worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined;
    if (!activeWorld || !getWorldEntityById(activeWorld, entityId)) {
      return;
    }

    const openInspector = options?.openInspector ?? true;
    set((state) => ({
      selectedEntityId: entityId,
      inspectorOpen: openInspector,
      portalDrawerOpen: openInspector ? false : state.portalDrawerOpen,
      objectListOpen: openInspector ? false : state.objectListOpen,
    }));
  },

  setHoveredEntity: (entityId) => {
    if (get().hoveredEntityId !== entityId) {
      set({ hoveredEntityId: entityId });
    }
  },

  clearSelection: () => {
    set({ selectedEntityId: null, hoveredEntityId: null, inspectorOpen: false });
  },

  resetSelection: () => {
    set({ selectedEntityId: null, hoveredEntityId: null, inspectorOpen: false });
  },
});

export const createCameraSlice: StateCreator<RealityStoreState, [], [], CameraSlice> = (
  set,
  get,
) => ({
  cameraCommand: null,

  issueCameraCommand: (command) => {
    set({
      cameraCommand: {
        ...command,
        id: nextCameraCommandId(),
      },
    });
  },

  resetCamera: () => {
    const { worldGraph, activeWorldId } = get();
    if (!worldGraph || !activeWorldId) return;
    const world = getWorldById(worldGraph, activeWorldId);
    if (!world) return;

    set({
      cameraCommand: {
        id: nextCameraCommandId(),
        kind: "reset",
        position: world.camera.position,
        target: world.camera.target,
        fov: world.camera.fov,
      },
    });
  },

  focusSelectedEntity: () => {
    const { worldGraph, activeWorldId, selectedEntityId } = get();
    if (!worldGraph || !activeWorldId || !selectedEntityId) return;
    const world = getWorldById(worldGraph, activeWorldId);
    if (!world) return;
    const entity = getWorldEntityById(world, selectedEntityId);
    if (!entity) return;

    const view = computeFocusView(
      entity.transform.position,
      entity.transform.scale,
      world.camera.position,
    );
    set({
      cameraCommand: {
        id: nextCameraCommandId(),
        kind: "focus-entity",
        position: view.position,
        target: view.target,
      },
    });
  },

  clearCameraCommand: () => {
    set({ cameraCommand: null });
  },
});

export const createNavigationSlice: StateCreator<RealityStoreState, [], [], NavigationSlice> = (
  set,
  get,
) => ({
  history: [],
  historyIndex: -1,
  activeTransition: null,
  lastError: null,

  travelThroughPortal: (portalId) => {
    const { worldGraph, activeWorldId, history, historyIndex, reducedMotion, motionPaused } = get();
    if (!worldGraph || !activeWorldId) {
      set({ lastError: "Cannot travel: no active world loaded." });
      return false;
    }

    const outgoing = getOutgoingPortals(worldGraph, activeWorldId);
    const connection = outgoing.find((candidate) => candidate.portal.id === portalId);
    if (!connection) {
      set({
        lastError: `Portal "${portalId}" is not reachable from "${activeWorldId}".`,
      });
      return false;
    }

    const portalIssues = validatePortalEdge(worldGraph, connection.portal);
    if (portalIssues.length > 0) {
      set({ lastError: portalIssues[0]?.message ?? "Portal reference failed validation." });
      return false;
    }

    const targetWorld = connection.targetWorld;
    const nextHistory = [...history.slice(0, historyIndex + 1), targetWorld.id];
    const nextIndex = nextHistory.length - 1;
    const spawnPos = connection.portal.targetSpawnPosition ?? targetWorld.camera.position;

    if (reducedMotion || motionPaused || connection.portal.transition === "instant") {
      set({
        activeWorldId: targetWorld.id,
        selectedEntityId: null,
        hoveredEntityId: null,
        inspectorOpen: false,
        portalDrawerOpen: false,
        history: nextHistory,
        historyIndex: nextIndex,
        activeTransition: null,
        lastError: null,
        cameraCommand: {
          id: nextCameraCommandId(),
          kind: "reset",
          position: spawnPos,
          target: targetWorld.camera.target,
          fov: targetWorld.camera.fov,
          immediate: true,
        },
      });
      return true;
    }

    set({
      portalDrawerOpen: false,
      objectListOpen: false,
      inspectorOpen: false,
      lastError: null,
      activeTransition: {
        portalId: connection.portal.id,
        fromWorldId: activeWorldId,
        toWorldId: targetWorld.id,
        kind: connection.portal.transition,
        phase: "exiting",
      },
    });
    return true;
  },

  completePortalTransition: () => {
    const { activeTransition, worldGraph, history, historyIndex } = get();
    if (!activeTransition || !worldGraph) {
      set({ activeTransition: null });
      return;
    }

    if (activeTransition.phase === "exiting") {
      const targetWorld = getWorldById(worldGraph, activeTransition.toWorldId);
      const portal = worldGraph.portals.find((p) => p.id === activeTransition.portalId);
      if (!targetWorld) {
        set({ activeTransition: null, lastError: "Destination world is no longer available." });
        return;
      }

      const nextHistory = [...history.slice(0, historyIndex + 1), targetWorld.id];
      const nextIndex = nextHistory.length - 1;
      const spawnPos = portal?.targetSpawnPosition ?? targetWorld.camera.position;

      set({
        activeWorldId: targetWorld.id,
        selectedEntityId: null,
        hoveredEntityId: null,
        inspectorOpen: false,
        portalDrawerOpen: false,
        objectListOpen: false,
        history: nextHistory,
        historyIndex: nextIndex,
        activeTransition: { ...activeTransition, phase: "entering" },
        cameraCommand: {
          id: nextCameraCommandId(),
          kind: "reset",
          position: spawnPos,
          target: targetWorld.camera.target,
          fov: targetWorld.camera.fov,
          immediate: true,
        },
      });
      return;
    }

    set({ activeTransition: null });
  },

  navigateBack: () => {
    const { history, historyIndex, worldGraph } = get();
    if (!worldGraph || historyIndex <= 0) return null;

    const targetIndex = historyIndex - 1;
    const targetId = history[targetIndex];
    if (!targetId) return null;
    const targetWorld = getWorldById(worldGraph, targetId);
    if (!targetWorld) return null;

    set({
      activeWorldId: targetId,
      historyIndex: targetIndex,
      selectedEntityId: null,
      hoveredEntityId: null,
      inspectorOpen: false,
      portalDrawerOpen: false,
      objectListOpen: false,
      activeTransition: null,
      lastError: null,
      cameraCommand: {
        id: nextCameraCommandId(),
        kind: "reset",
        position: targetWorld.camera.position,
        target: targetWorld.camera.target,
        fov: targetWorld.camera.fov,
        immediate: true,
      },
    });
    return targetId;
  },

  navigateForward: () => {
    const { history, historyIndex, worldGraph } = get();
    if (!worldGraph || historyIndex >= history.length - 1) return null;

    const targetIndex = historyIndex + 1;
    const targetId = history[targetIndex];
    if (!targetId) return null;
    const targetWorld = getWorldById(worldGraph, targetId);
    if (!targetWorld) return null;

    set({
      activeWorldId: targetId,
      historyIndex: targetIndex,
      selectedEntityId: null,
      hoveredEntityId: null,
      inspectorOpen: false,
      portalDrawerOpen: false,
      objectListOpen: false,
      activeTransition: null,
      lastError: null,
      cameraCommand: {
        id: nextCameraCommandId(),
        kind: "reset",
        position: targetWorld.camera.position,
        target: targetWorld.camera.target,
        fov: targetWorld.camera.fov,
        immediate: true,
      },
    });
    return targetId;
  },

  clearNavigationError: () => {
    set({ lastError: null });
  },
});

export const createGenerationSlice: StateCreator<RealityStoreState, [], [], GenerationSlice> = (
  set,
) => ({
  generationStatus: "idle",
  generationProgress: 0,
  generationError: null,

  setGenerationState: (status, progress, error = null) => {
    set({
      generationStatus: status,
      generationProgress: progress ?? (status === "completed" ? 100 : 0),
      generationError: error,
    });
  },
});

export const createUiSlice: StateCreator<RealityStoreState, [], [], UiSlice> = (set) => ({
  inspectorOpen: false,
  portalDrawerOpen: false,
  objectListOpen: false,
  qualityTier: "auto",
  isFullscreen: false,
  reducedMotion: false,
  motionPaused: false,

  setInspectorOpen: (open) => set({ inspectorOpen: open }),
  setPortalDrawerOpen: (open) =>
    set((state) => ({
      portalDrawerOpen: open,
      objectListOpen: open ? false : state.objectListOpen,
      inspectorOpen: open ? false : state.inspectorOpen,
    })),
  setObjectListOpen: (open) =>
    set((state) => ({
      objectListOpen: open,
      portalDrawerOpen: open ? false : state.portalDrawerOpen,
      inspectorOpen: open ? false : state.inspectorOpen,
    })),
  setQualityTier: (tier) => set({ qualityTier: tier }),
  setIsFullscreen: (fullscreen) => set({ isFullscreen: fullscreen }),
  setReducedMotion: (reduced) => set({ reducedMotion: reduced }),
  toggleMotionPaused: () => set((state) => ({ motionPaused: !state.motionPaused })),
});
