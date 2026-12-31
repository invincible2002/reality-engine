"use client";

import { Canvas } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getOutgoingPortals, getWorldById } from "@/core/graph";
import { useRealityStore } from "@/store";
import { CameraRig } from "./controls/CameraRig";
import { useWebGLCapability } from "./controls/useWebGLCapability";
import { detectClientQualityTier, QUALITY_PRESETS } from "./disposal/quality";
import { RealityErrorBoundary } from "./RealityErrorBoundary";
import { WorldRenderer } from "./scene/WorldRenderer";

function WebGLFallbackView({ reason }: { readonly reason: string }) {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const selectEntity = useRealityStore((s) => s.selectEntity);
  const travelThroughPortal = useRealityStore((s) => s.travelThroughPortal);

  const world = useMemo(
    () => (worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined),
    [worldGraph, activeWorldId],
  );
  const portals = useMemo(
    () => (worldGraph && activeWorldId ? getOutgoingPortals(worldGraph, activeWorldId) : []),
    [worldGraph, activeWorldId],
  );

  return (
    <div
      role="status"
      data-testid="webgl-fallback"
      className="flex h-full w-full flex-col items-center justify-center gap-6 overflow-y-auto bg-slate-950 px-6 py-24 text-center text-slate-100"
    >
      <div className="max-w-lg space-y-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-sky-400 uppercase">
          Fallback Explorer Mode
        </p>
        <h2 className="text-2xl font-semibold">{world?.title ?? "REALITY ENGINE"}</h2>
        <p className="text-sm text-slate-400">{reason}</p>
      </div>

      {world && (
        <div className="w-full max-w-2xl space-y-4 text-left">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <h3 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Interactive Objects
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {world.entities
                .filter((entity) => entity.interactive)
                .map((entity) => (
                  <button
                    key={entity.id}
                    type="button"
                    onClick={() => selectEntity(entity.id, { openInspector: true })}
                    className="rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-200 transition-colors hover:border-sky-400/60"
                  >
                    {entity.label}
                  </button>
                ))}
            </div>
          </div>

          {portals.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <h3 className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Connected Portals
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {portals.map((conn) => (
                  <button
                    key={conn.portal.id}
                    type="button"
                    onClick={() => travelThroughPortal(conn.portal.id)}
                    className="rounded-lg border border-sky-500/50 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/25"
                  >
                    {conn.portal.label} ↗
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Interactive client-only React Three Fiber Canvas with WebGL detection,
 * context-loss recovery, ErrorBoundary, adaptive DPR, and clean pointer deselect.
 */
export function RealityCanvas() {
  const webglState = useWebGLCapability();
  const [contextLost, setContextLost] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const qualitySetting = useRealityStore((s) => s.qualityTier);
  const clearSelection = useRealityStore((s) => s.clearSelection);

  const world = useMemo(
    () => (worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined),
    [worldGraph, activeWorldId],
  );

  const resolvedTier = useMemo(() => detectClientQualityTier(qualitySetting), [qualitySetting]);
  const preset = QUALITY_PRESETS[resolvedTier];

  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    cleanupRef.current?.();
    const canvas = gl.domElement;

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };

    canvas.addEventListener("webglcontextlost", onContextLost, false);
    canvas.addEventListener("webglcontextrestored", onContextRestored, false);

    cleanupRef.current = () => {
      canvas.removeEventListener("webglcontextlost", onContextLost, false);
      canvas.removeEventListener("webglcontextrestored", onContextRestored, false);
    };
    setWebglReady(true);
  }, []);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
      if (typeof document !== "undefined") {
        document.body.style.cursor = "auto";
      }
    };
  }, []);

  if (webglState === "checking") {
    return (
      <div
        role="status"
        className="flex h-full w-full items-center justify-center bg-slate-950 text-sm text-slate-300"
      >
        Initializing 3D environment…
      </div>
    );
  }

  if (webglState === "unsupported") {
    return (
      <WebGLFallbackView reason="WebGL is unavailable in this browser context. You can still inspect objects and travel between worlds using the controls below." />
    );
  }

  return (
    <RealityErrorBoundary>
      <div
        className="relative h-full w-full"
        data-testid="reality-canvas-container"
        data-webgl-ready={webglReady ? "true" : "false"}
      >
        <div
          className={contextLost ? "pointer-events-none h-full w-full opacity-0" : "h-full w-full"}
        >
          <Canvas
            role="img"
            aria-label={`Interactive 3D view of ${world?.title ?? "REALITY ENGINE"}`}
            shadows={preset.shadows}
            dpr={preset.dpr}
            camera={{
              position: world?.camera.position ?? [0, 8, 22],
              fov: world?.camera.fov ?? 50,
              near: 0.1,
              far: 400,
            }}
            gl={{
              antialias: resolvedTier !== "low",
              powerPreference: "high-performance",
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.05,
            }}
            onCreated={handleCreated}
            onPointerMissed={() => clearSelection()}
          >
            <WorldRenderer preset={preset} />
            <CameraRig />
          </Canvas>
        </div>

        {contextLost && (
          <div className="absolute inset-0 z-10">
            <WebGLFallbackView reason="The WebGL graphics context was interrupted. Waiting for recovery, or use the controls below to continue exploring." />
          </div>
        )}
      </div>
    </RealityErrorBoundary>
  );
}
