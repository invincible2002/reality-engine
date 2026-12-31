"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { DEMO_WORLD_GRAPH, ORIGIN_WORLD_ID } from "@/core/worlds";
import { PortalTransitionOverlay, RealityViewer } from "@/engine";
import { useRealityStore } from "@/store";
import { ExplorationHud } from "./ExplorationHud";

interface WorldExplorerProps {
  readonly initialWorldId: string;
}

/**
 * Coordinates graph hydration (both built-in demo worlds and session-generated
 * WorldGraphs), browser history synchronization, reduced-motion listening,
 * fullscreen API toggling, and keyboard shortcuts around the full-viewport 3D canvas.
 */
export function WorldExplorer({ initialWorldId }: WorldExplorerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPushedWorldRef = useRef<string | null>(null);

  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const customGraphs = useRealityStore((s) => s.customGraphs);
  const loadWorldGraph = useRealityStore((s) => s.loadWorldGraph);
  const setActiveWorld = useRealityStore((s) => s.setActiveWorld);
  const setReducedMotion = useRealityStore((s) => s.setReducedMotion);
  const setIsFullscreen = useRealityStore((s) => s.setIsFullscreen);
  const resetCamera = useRealityStore((s) => s.resetCamera);
  const focusSelectedEntity = useRealityStore((s) => s.focusSelectedEntity);
  const clearSelection = useRealityStore((s) => s.clearSelection);
  const setPortalDrawerOpen = useRealityStore((s) => s.setPortalDrawerOpen);
  const setObjectListOpen = useRealityStore((s) => s.setObjectListOpen);
  const navigateBack = useRealityStore((s) => s.navigateBack);
  const navigateForward = useRealityStore((s) => s.navigateForward);

  const resolvedGraph = useMemo(() => {
    if (DEMO_WORLD_GRAPH.worlds.some((w) => w.id === initialWorldId)) {
      return DEMO_WORLD_GRAPH;
    }
    return Object.values(customGraphs).find((graph) =>
      graph.worlds.some((w) => w.id === initialWorldId),
    );
  }, [customGraphs, initialWorldId]);

  const validInitialWorld = Boolean(resolvedGraph);

  useEffect(() => {
    if (!resolvedGraph) return;
    loadWorldGraph(resolvedGraph, initialWorldId);
    lastPushedWorldRef.current = initialWorldId;
  }, [initialWorldId, loadWorldGraph, resolvedGraph]);

  // Keep browser URL aligned when travelling between worlds via portals
  useEffect(() => {
    if (!validInitialWorld || !activeWorldId) return;
    if (lastPushedWorldRef.current === activeWorldId) return;

    const targetPath = `/explore/${activeWorldId}`;
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ worldId: activeWorldId }, "", targetPath);
    }
    lastPushedWorldRef.current = activeWorldId;
  }, [activeWorldId, validInitialWorld]);

  // Respond to browser Back / Forward buttons
  useEffect(() => {
    if (!resolvedGraph) return;
    const onPopState = () => {
      const match = window.location.pathname.match(/^\/explore\/([^/]+)$/);
      const urlWorldId = match?.[1];
      if (!urlWorldId) return;
      if (resolvedGraph.worlds.some((w) => w.id === urlWorldId)) {
        lastPushedWorldRef.current = urlWorldId;
        setActiveWorld(urlWorldId, { pushHistory: false });
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [resolvedGraph, setActiveWorld]);

  // Respect system prefers-reduced-motion preference dynamically
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [setReducedMotion]);

  // Sync fullscreen state
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, [setIsFullscreen]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Fullscreen may be disallowed in certain browser policies; ignore gracefully.
    }
  }, []);

  const handleNavigateHistory = useCallback(
    (direction: "back" | "forward") => {
      const targetId = direction === "back" ? navigateBack() : navigateForward();
      if (!targetId) return;
      lastPushedWorldRef.current = targetId;
      const targetPath = `/explore/${targetId}`;
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({ worldId: targetId }, "", targetPath);
      }
    },
    [navigateBack, navigateForward],
  );

  const handleSelectBreadcrumb = useCallback(
    (worldId: string) => {
      if (setActiveWorld(worldId, { pushHistory: true })) {
        lastPushedWorldRef.current = worldId;
        const targetPath = `/explore/${worldId}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState({ worldId }, "", targetPath);
        }
      }
    },
    [setActiveWorld],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.key === "r" || event.key === "R") {
        resetCamera();
      } else if (event.key === "f" || event.key === "F") {
        focusSelectedEntity();
      } else if (event.key === "Escape") {
        clearSelection();
        setPortalDrawerOpen(false);
        setObjectListOpen(false);
      } else if (event.altKey && event.key === "ArrowLeft") {
        handleNavigateHistory("back");
      } else if (event.altKey && event.key === "ArrowRight") {
        handleNavigateHistory("forward");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    clearSelection,
    focusSelectedEntity,
    handleNavigateHistory,
    resetCamera,
    setObjectListOpen,
    setPortalDrawerOpen,
  ]);

  if (!validInitialWorld) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#060b19] px-6 text-center text-slate-100">
        <p className="text-xs font-semibold tracking-[0.2em] text-amber-300 uppercase">
          World Not Found
        </p>
        <h1 className="re-display text-3xl font-semibold">Unknown World Identifier</h1>
        <p className="max-w-md text-sm leading-relaxed text-slate-400">
          The requested world &ldquo;{initialWorldId}&rdquo; does not exist in the active World
          Graph. Generated prototype worlds are stored for the current browser session only.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/explore"
            className="rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
          >
            Back to Discovery
          </Link>
          <Link
            href={`/explore/${ORIGIN_WORLD_ID}`}
            className="rounded-xl border border-sky-400/45 bg-sky-500/12 px-5 py-2.5 text-sm font-medium text-sky-100 transition-colors hover:bg-sky-500/24"
          >
            Enter The Origin World
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div ref={containerRef} className="relative h-dvh w-screen overflow-hidden bg-[#060b19]">
      <RealityViewer />
      <PortalTransitionOverlay />
      <ExplorationHud
        onToggleFullscreen={handleToggleFullscreen}
        onNavigateHistory={handleNavigateHistory}
        onSelectBreadcrumb={handleSelectBreadcrumb}
      />
    </div>
  );
}
