"use client";

import Link from "next/link";
import { useMemo } from "react";
import { getWorldBreadcrumbs, getWorldById } from "@/core/graph";
import { BrandLogo } from "@/components/site";
import {
  IconCompass,
  IconHome,
  IconLayers,
  IconMaximize,
  IconMinimize,
  IconPause,
  IconPlay,
  IconReset,
  IconSearch,
  IconZoomIn,
  IconZoomOut,
} from "@/components/ui/icons";
import { useRealityStore, type QualityTierSetting } from "@/store";
import { GuidedTourBar } from "./GuidedTourBar";
import { ObjectInspector } from "./ObjectInspector";
import { ObjectListPanel } from "./ObjectListPanel";
import { PortalNav } from "./PortalNav";

interface ExplorationHudProps {
  readonly onToggleFullscreen: () => void;
  readonly onNavigateHistory: (direction: "back" | "forward") => void;
  readonly onSelectBreadcrumb: (worldId: string) => void;
}

/**
 * Refined translucent exploration HUD keeping the 3D world dominant while providing
 * top navigation, collapsible left world-navigation drawer, right inspector, and
 * bottom camera assistance bar.
 */
export function ExplorationHud({
  onToggleFullscreen,
  onNavigateHistory,
  onSelectBreadcrumb,
}: ExplorationHudProps) {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const history = useRealityStore((s) => s.history);
  const historyIndex = useRealityStore((s) => s.historyIndex);
  const portalDrawerOpen = useRealityStore((s) => s.portalDrawerOpen);
  const objectListOpen = useRealityStore((s) => s.objectListOpen);
  const qualityTier = useRealityStore((s) => s.qualityTier);
  const isFullscreen = useRealityStore((s) => s.isFullscreen);
  const motionPaused = useRealityStore((s) => s.motionPaused);
  const reducedMotion = useRealityStore((s) => s.reducedMotion);
  const lastError = useRealityStore((s) => s.lastError);

  const setPortalDrawerOpen = useRealityStore((s) => s.setPortalDrawerOpen);
  const setObjectListOpen = useRealityStore((s) => s.setObjectListOpen);
  const setQualityTier = useRealityStore((s) => s.setQualityTier);
  const toggleMotionPaused = useRealityStore((s) => s.toggleMotionPaused);
  const resetCamera = useRealityStore((s) => s.resetCamera);
  const issueCameraCommand = useRealityStore((s) => s.issueCameraCommand);
  const clearNavigationError = useRealityStore((s) => s.clearNavigationError);

  const world = useMemo(
    () => (worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined),
    [worldGraph, activeWorldId],
  );

  const breadcrumbs = useMemo(() => {
    if (!worldGraph || !activeWorldId) return [];
    const slice = historyIndex >= 0 ? history.slice(0, historyIndex + 1) : [];
    return getWorldBreadcrumbs(worldGraph, activeWorldId, slice);
  }, [worldGraph, activeWorldId, history, historyIndex]);

  const showIllustrativeBadge =
    world?.themeTags.some(
      (tag) =>
        tag === "illustrative-scale" || tag === "illustrative-model" || tag === "illustrative",
    ) ?? false;

  const isAnimationPaused = motionPaused || reducedMotion;

  const handleZoom = (factor: number) => {
    if (!world) return;
    issueCameraCommand({
      kind: "zoom-step",
      position: world.camera.position,
      target: world.camera.target,
      zoomFactor: factor,
    });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <header className="flex flex-wrap items-start justify-between gap-2.5">
        {/* Brand, Title & Breadcrumbs */}
        <div className="re-glass pointer-events-auto max-w-[min(100%,28rem)] rounded-2xl px-3.5 py-2.5 text-slate-100 sm:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <BrandLogo compact />
            {showIllustrativeBadge && (
              <span className="rounded-full border border-amber-400/35 bg-amber-500/12 px-2 py-0.5 text-[0.625rem] font-medium tracking-wider text-amber-200 uppercase">
                Illustrative
              </span>
            )}
          </div>

          <h1
            data-testid="active-world-title"
            className="re-display mt-1 truncate text-base font-semibold tracking-tight text-white sm:text-lg"
          >
            {world?.title ?? "Loading…"}
          </h1>

          {breadcrumbs.length > 0 && (
            <nav aria-label="World breadcrumbs" className="mt-1 flex flex-wrap items-center gap-1">
              {breadcrumbs.length > 4 && (
                <span
                  className="flex items-center gap-1 text-[0.6875rem] text-slate-500"
                  aria-hidden="true"
                >
                  <span>…</span>
                  <span>/</span>
                </span>
              )}
              {breadcrumbs.slice(-4).map((crumb, index, visible) => {
                const isLast = index === visible.length - 1;
                return (
                  <span
                    key={`${crumb.id}-${index}`}
                    className="flex items-center gap-1 text-[0.6875rem]"
                  >
                    {index > 0 && <span className="text-slate-500">/</span>}
                    {isLast ? (
                      <span className="font-medium text-slate-200">{crumb.title}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectBreadcrumb(crumb.id)}
                        className="cursor-pointer text-slate-400 underline-offset-2 transition-colors hover:text-sky-200 hover:underline"
                      >
                        {crumb.title}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>
          )}
        </div>

        {/* Action Controls */}
        <div
          role="toolbar"
          aria-label="Exploration controls"
          className="re-glass pointer-events-auto flex flex-wrap items-center gap-1 rounded-2xl p-1.5 text-slate-100"
        >
          <button
            type="button"
            onClick={() => setPortalDrawerOpen(!portalDrawerOpen)}
            aria-expanded={portalDrawerOpen}
            aria-label="Portals"
            title="Portals"
            className={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
              portalDrawerOpen
                ? "border border-sky-400/40 bg-sky-500/20 text-sky-100"
                : "border border-transparent hover:bg-white/8"
            }`}
          >
            <IconCompass className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Portals</span>
          </button>

          <button
            type="button"
            onClick={() => setObjectListOpen(!objectListOpen)}
            aria-expanded={objectListOpen}
            aria-label="Objects"
            title="Objects"
            className={`flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
              objectListOpen
                ? "border border-sky-400/40 bg-sky-500/20 text-sky-100"
                : "border border-transparent hover:bg-white/8"
            }`}
          >
            <IconLayers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Objects</span>
          </button>

          <Link
            href="/explore"
            aria-label="Back to discovery"
            title="Back to discovery"
            className="flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/8 hover:text-white"
          >
            <IconSearch className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Discovery</span>
          </Link>

          <span className="mx-0.5 hidden h-5 w-px bg-slate-300/15 sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset camera"
            title="Reset camera (R)"
            className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl text-slate-200 transition-colors hover:bg-white/8"
          >
            <IconReset className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleMotionPaused}
            aria-label={isAnimationPaused ? "Play scene motion" : "Pause scene motion"}
            title={isAnimationPaused ? "Play motion" : "Pause motion"}
            disabled={reducedMotion}
            className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl text-slate-200 transition-colors hover:bg-white/8 disabled:opacity-45"
          >
            {isAnimationPaused ? (
              <IconPlay className="h-4 w-4" />
            ) : (
              <IconPause className="h-4 w-4" />
            )}
          </button>

          <label className="hidden items-center md:flex">
            <span className="sr-only">Render quality</span>
            <select
              value={qualityTier}
              onChange={(event) => setQualityTier(event.target.value as QualityTierSetting)}
              className="min-h-9 cursor-pointer rounded-xl border border-slate-300/18 bg-[#070e1f]/90 px-2.5 py-1 text-[0.6875rem] text-slate-200"
            >
              <option value="auto">Auto</option>
              <option value="high">High</option>
              <option value="balanced">Balanced</option>
              <option value="low">Low</option>
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl text-slate-200 transition-colors hover:bg-white/8"
          >
            {isFullscreen ? (
              <IconMinimize className="h-4 w-4" />
            ) : (
              <IconMaximize className="h-4 w-4" />
            )}
          </button>

          <Link
            href="/"
            aria-label="Return to home"
            title="Return to home"
            className="flex min-h-9 min-w-9 items-center justify-center rounded-xl text-slate-200 transition-colors hover:bg-white/8"
          >
            <IconHome className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Error Toast */}
      {lastError && (
        <div
          role="alert"
          className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-rose-500/50 bg-rose-950/90 px-4 py-2.5 text-xs text-rose-100 shadow-lg backdrop-blur-md"
        >
          <span>{lastError}</span>
          <button
            type="button"
            onClick={clearNavigationError}
            className="cursor-pointer rounded border border-rose-400/40 px-2 py-0.5 text-[11px] hover:bg-rose-800/50"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Bottom Interaction Area */}
      <footer className="hidden items-end justify-between gap-3 sm:flex">
        <div className="re-glass pointer-events-auto flex items-center gap-1 rounded-full px-2 py-1 text-slate-200">
          <button
            type="button"
            onClick={() => handleZoom(0.76)}
            aria-label="Zoom in"
            title="Zoom in"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-white/10"
          >
            <IconZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.3)}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-white/10"
          >
            <IconZoomOut className="h-4 w-4" />
          </button>
          <span className="mx-1 h-4 w-px bg-slate-300/16" aria-hidden="true" />
          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset view"
            className="cursor-pointer rounded-full px-2.5 py-1 text-[0.6875rem] font-medium transition-colors hover:bg-white/10"
          >
            Reset View
          </button>
        </div>

        <GuidedTourBar />

        <p className="re-glass hidden rounded-full px-3.5 py-1.5 text-[0.6875rem] text-slate-300 xl:block">
          Drag to orbit · Scroll to zoom · Right-drag to pan · Click objects or portals ·{" "}
          <kbd className="font-mono text-sky-300">R</kbd> reset ·{" "}
          <kbd className="font-mono text-sky-300">F</kbd> focus
        </p>
      </footer>

      {/* Collapsible Side Drawers */}
      <PortalNav onNavigateHistory={onNavigateHistory} />
      <ObjectListPanel />
      <ObjectInspector />
    </div>
  );
}
