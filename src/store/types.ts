import type { GraphIntegrityReport } from "@/core/graph";
import type { SemanticWorldPlan } from "@/core/planning";
import type { GenerationStatus, PortalTransitionKind, Vec3, WorldGraph } from "@/core/schema";

export type QualityTierSetting = "auto" | "high" | "balanced" | "low";
export type ResolvedQualityTier = "high" | "balanced" | "low";

export interface CameraCommand {
  readonly id: number;
  readonly kind: "reset" | "focus-entity" | "focus-portal" | "preset" | "zoom-step";
  readonly position: Vec3;
  readonly target: Vec3;
  readonly fov?: number;
  readonly immediate?: boolean;
  readonly zoomFactor?: number;
}

export interface PortalTransitionState {
  readonly portalId: string;
  readonly fromWorldId: string;
  readonly toWorldId: string;
  readonly kind: PortalTransitionKind;
  readonly phase: "exiting" | "entering";
}

export interface WorldSlice {
  worldGraph: WorldGraph | null;
  activeWorldId: string | null;
  integrityReport: GraphIntegrityReport | null;
  customGraphs: Record<string, WorldGraph>;
  customPlansByWorldId: Record<string, SemanticWorldPlan>;
  loadWorldGraph: (graph: unknown, initialWorldId?: string) => boolean;
  setActiveWorld: (worldId: string, options?: { pushHistory?: boolean }) => boolean;
  registerGeneratedGraph: (graph: WorldGraph, plan?: SemanticWorldPlan) => boolean;
}

export interface SelectionSlice {
  selectedEntityId: string | null;
  hoveredEntityId: string | null;
  selectEntity: (entityId: string | null, options?: { openInspector?: boolean }) => void;
  setHoveredEntity: (entityId: string | null) => void;
  clearSelection: () => void;
  resetSelection: () => void;
}

export interface CameraSlice {
  cameraCommand: CameraCommand | null;
  issueCameraCommand: (command: Omit<CameraCommand, "id">) => void;
  resetCamera: () => void;
  focusSelectedEntity: () => void;
  clearCameraCommand: () => void;
}

export interface NavigationSlice {
  history: string[];
  historyIndex: number;
  activeTransition: PortalTransitionState | null;
  lastError: string | null;
  travelThroughPortal: (portalId: string) => boolean;
  completePortalTransition: () => void;
  navigateBack: () => string | null;
  navigateForward: () => string | null;
  clearNavigationError: () => void;
}

export interface GenerationSlice {
  generationStatus: GenerationStatus | "idle";
  generationProgress: number;
  generationError: string | null;
  setGenerationState: (
    status: GenerationStatus | "idle",
    progress?: number,
    error?: string | null,
  ) => void;
}

export interface UiSlice {
  inspectorOpen: boolean;
  portalDrawerOpen: boolean;
  objectListOpen: boolean;
  qualityTier: QualityTierSetting;
  isFullscreen: boolean;
  reducedMotion: boolean;
  motionPaused: boolean;
  setInspectorOpen: (open: boolean) => void;
  setPortalDrawerOpen: (open: boolean) => void;
  setObjectListOpen: (open: boolean) => void;
  setQualityTier: (tier: QualityTierSetting) => void;
  setIsFullscreen: (fullscreen: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  toggleMotionPaused: () => void;
}

export type RealityStoreState = WorldSlice &
  SelectionSlice &
  CameraSlice &
  NavigationSlice &
  GenerationSlice &
  UiSlice;
