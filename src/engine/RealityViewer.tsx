"use client";

import dynamic from "next/dynamic";

const DynamicRealityCanvas = dynamic(
  () => import("./RealityCanvas").then((mod) => ({ default: mod.RealityCanvas })),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="flex h-full w-full items-center justify-center bg-slate-950 text-sm tracking-wide text-slate-300"
      >
        Loading 3D engine…
      </div>
    ),
  },
);

/**
 * SSR-safe dynamic wrapper ensuring Three.js and React Three Fiber never execute on the server.
 */
export function RealityViewer() {
  return <DynamicRealityCanvas />;
}
