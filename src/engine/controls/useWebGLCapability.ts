"use client";

import { useSyncExternalStore } from "react";

export type WebGLSupportState = "checking" | "supported" | "unsupported";

let cachedSupport: Exclude<WebGLSupportState, "checking"> | null = null;

function probeWebGLSupport(): Exclude<WebGLSupportState, "checking"> {
  if (cachedSupport !== null) {
    return cachedSupport;
  }

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("experimental-webgl");

    if (!gl) {
      cachedSupport = "unsupported";
      return cachedSupport;
    }

    const loseContext = (gl as WebGLRenderingContext).getExtension?.("WEBGL_lose_context");
    loseContext?.loseContext();
    cachedSupport = "supported";
    return cachedSupport;
  } catch {
    cachedSupport = "unsupported";
    return cachedSupport;
  }
}

const subscribeNoop = () => () => {};

/**
 * Probes WebGL / WebGL2 support on the client only via useSyncExternalStore
 * and immediately releases the probe context without triggering effect cascades.
 */
export function useWebGLCapability(): WebGLSupportState {
  return useSyncExternalStore(subscribeNoop, probeWebGLSupport, () => "checking");
}
