"use client";

import { useEffect } from "react";
import { useRealityStore } from "@/store";

const EXIT_DURATION_MS = 280;
const ENTER_DURATION_MS = 320;

/**
 * Coordinates portal transition phases outside the WebGL canvas with smooth opacity veil.
 * Honors reducedMotion / motionPaused by completing immediately in store slice.
 */
export function PortalTransitionOverlay() {
  const activeTransition = useRealityStore((s) => s.activeTransition);
  const completePortalTransition = useRealityStore((s) => s.completePortalTransition);

  useEffect(() => {
    if (!activeTransition) return;
    const delay = activeTransition.phase === "exiting" ? EXIT_DURATION_MS : ENTER_DURATION_MS;
    const timer = window.setTimeout(() => {
      completePortalTransition();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [activeTransition, completePortalTransition]);

  const isExiting = activeTransition?.phase === "exiting";
  const isEntering = activeTransition?.phase === "entering";
  const isWarp = activeTransition?.kind === "warp";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 transition-opacity duration-300 ease-out"
      style={{
        opacity: isExiting ? 0.92 : isEntering ? 0.2 : 0,
        background: isWarp
          ? "radial-gradient(circle at center, rgba(96,165,250,0.42), rgba(5,8,20,0.96) 68%)"
          : "radial-gradient(circle at center, rgba(45,212,191,0.34), rgba(8,24,28,0.94) 68%)",
      }}
    />
  );
}
