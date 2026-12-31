"use client";

import dynamic from "next/dynamic";

const DynamicHeroCanvas = dynamic(
  () => import("./HeroSceneCanvas").then((mod) => ({ default: mod.HeroSceneCanvas })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center" aria-hidden="true">
        <div className="h-56 w-56 rounded-full border border-sky-400/25 bg-sky-500/5" />
      </div>
    ),
  },
);

export function HeroScene() {
  return <DynamicHeroCanvas />;
}
