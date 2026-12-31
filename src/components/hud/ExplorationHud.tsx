"use client";

import Link from "next/link";
import { useMemo } from "react";
import { getWorldBreadcrumbs, getWorldById } from "@/core/graph";
import {
  IconCompass,
  IconHome,
  IconLayers,
  IconMaximize,
  IconMinimize,
  IconPause,
  IconPlay,
  IconReset,
} from "@/components/ui/icons";
import { useRealityStore, type QualityTierSetting } from "@/store";
import { ObjectInspector } from "./ObjectInspector";
import { ObjectListPanel } from "./ObjectListPanel";
import { PortalNav } from "./PortalNav";

interface ExplorationHudProps {
  readonly onToggleFullscreen: () => void;
  readonly onNavigateHistory: (direction: "back" | "forward") => void;
  readonly onSelectBreadcrumb: (worldId: string) => void;
}

/**
 * Minimal translucent exploration HUD layered cleanly outside the Three.js canvas
 * so the 3D world remains the dominant visual element across desktop, tablet, and mobile.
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
    world?.themeTags.some((tag) => tag === "illustrative-scale" || tag === "illustrative-model") ??
    false;

  const isAnimationPaused = motionPaused || reducedMotion;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        {/* Title & Breadcrumbs */}
        <div className="pointer-events-auto max-w-[min(100%,26rem)] rounded-2xl border border-slate-700/60 bg-slate-950/72 px-3.5 py-2.5 text-slate-100 shadow-lg backdrop-blur-xl sm:px-4">
          <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-sky-300 uppercase">
            <Link
              href="/"
              className="hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
            >
              REALITY ENGINE
            </Link>
            {showIllustrativeBadge && (
              <span className="rounded-full border border-amber-400/35 bg-amber-500/12 px-2 py-0.5 text-[9px] font-medium tracking-wider text-amber-200">
                Illustrative
              </span>
            )}
          </div>

          <h1
            data-testid="active-world-title"
            className="mt-0.5 truncate text-base font-semibold tracking-tight text-white sm:text-lg"
          >
            {world?.title ?? "Loading…"}
          </h1>

          {breadcrumbs.length > 0 && (
            <nav aria-label="World breadcrumbs" className="mt-1 flex flex-wrap items-center gap-1">
              {breadcrumbs.length > 4 && (
                <span
                  className="flex items-center gap-1 text-[11px] text-slate-500"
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
                    className="flex items-center gap-1 text-[11px]"
                  >
                    {index > 0 && <span className="text-slate-500">/</span>}
                    {isLast ? (
                      <span className="font-medium text-slate-200">{crumb.title}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectBreadcrumb(crumb.id)}
                        className="cursor-pointer text-slate-400 underline-offset-2 transition-colors hover:text-sky-200 hover:underline focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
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
          className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-700/60 bg-slate-950/72 p-1.5 text-slate-100 shadow-lg backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={() => setPortalDrawerOpen(!portalDrawerOpen)}
            aria-expanded={portalDrawerOpen}
            aria-label="Portals"
            title="Portals"
            className="flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
            style={{
              backgroundColor: portalDrawerOpen ? "rgba(14,165,233,0.22)" : undefined,
            }}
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
            className="flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
            style={{
              backgroundColor: objectListOpen ? "rgba(14,165,233,0.22)" : undefined,
            }}
          >
            <IconLayers className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Objects</span>
          </button>

          <button
            type="button"
            onClick={resetCamera}
            aria-label="Reset camera"
            title="Reset camera (R)"
            className="cursor-pointer rounded-xl p-1.5 text-slate-200 transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            <IconReset className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleMotionPaused}
            aria-label={isAnimationPaused ? "Play scene motion" : "Pause scene motion"}
            title={isAnimationPaused ? "Play motion" : "Pause motion"}
            disabled={reducedMotion}
            className="cursor-pointer rounded-xl p-1.5 text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-45 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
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
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900/90 px-2 py-1 text-[11px] text-slate-200 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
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
            className="cursor-pointer rounded-xl p-1.5 text-slate-200 transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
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
            className="rounded-xl p-1.5 text-slate-200 transition-colors hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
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

      {/* Bottom Controls Hint */}
      <footer className="hidden items-end justify-between sm:flex">
        <p className="rounded-full border border-slate-700/50 bg-slate-950/60 px-3 py-1 text-[11px] text-slate-300 backdrop-blur-md">
          Drag to orbit · Scroll to zoom · Right-drag to pan · Click objects or portals ·{" "}
          <kbd className="font-mono text-sky-300">R</kbd> reset ·{" "}
          <kbd className="font-mono text-sky-300">F</kbd> focus
        </p>
      </footer>

      {/* Floating Drawers */}
      <PortalNav onNavigateHistory={onNavigateHistory} />
      <ObjectListPanel />
      <ObjectInspector />
    </div>
  );
}
