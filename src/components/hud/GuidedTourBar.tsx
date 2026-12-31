"use client";

import { useMemo, useState } from "react";
import { getWorldById } from "@/core/graph";
import { IconArrowLeft, IconArrowRight, IconClose, IconPlay } from "@/components/ui/icons";
import { useRealityStore } from "@/store";

interface TourStop {
  readonly entityId: string;
  readonly title: string;
  readonly note: string;
}

/**
 * Collapsible guided tour pill allowing visitors to step through a world's key
 * interactive structures and objectives with synchronized camera focus and inspector notes.
 */
export function GuidedTourBar() {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const customPlansByWorldId = useRealityStore((s) => s.customPlansByWorldId);
  const selectEntity = useRealityStore((s) => s.selectEntity);
  const focusSelectedEntity = useRealityStore((s) => s.focusSelectedEntity);

  const [activeStopIndex, setActiveStopIndex] = useState<number | null>(null);
  const [tourWorldId, setTourWorldId] = useState<string | null>(null);

  const stops = useMemo<TourStop[]>(() => {
    if (!worldGraph || !activeWorldId) return [];
    const world = getWorldById(worldGraph, activeWorldId);
    if (!world) return [];
    const plan = customPlansByWorldId[activeWorldId];
    const interactive = world.entities.filter(
      (entity) => entity.interactive && entity.category !== "portal-anchor",
    );
    return interactive.slice(0, 6).map((entity, idx) => ({
      entityId: entity.id,
      title: entity.label,
      note: plan?.explorationObjectives[idx] ?? entity.description ?? "Inspect this structure.",
    }));
  }, [activeWorldId, customPlansByWorldId, worldGraph]);

  if (stops.length < 2) return null;

  const currentIndex = tourWorldId === activeWorldId ? activeStopIndex : null;
  const activeStop = currentIndex !== null ? stops[currentIndex] : undefined;

  const jumpTo = (index: number) => {
    const target = stops[index];
    if (!target || !activeWorldId) return;
    setTourWorldId(activeWorldId);
    setActiveStopIndex(index);
    selectEntity(target.entityId, { openInspector: true });
    focusSelectedEntity();
  };

  if (currentIndex === null || !activeStop) {
    return (
      <button
        type="button"
        onClick={() => jumpTo(0)}
        data-testid="guided-tour-start"
        className="re-glass pointer-events-auto inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-sky-100 transition-colors hover:border-sky-400/50 hover:bg-sky-500/18"
      >
        <IconPlay className="h-3.5 w-3.5 text-sky-300" />
        <span>Guided Tour</span>
      </button>
    );
  }

  return (
    <div
      role="region"
      aria-label="Guided tour controls"
      data-testid="guided-tour-bar"
      className="re-glass-strong pointer-events-auto flex max-w-md items-center gap-2 rounded-2xl px-3 py-2 text-xs text-slate-100"
    >
      <button
        type="button"
        onClick={() => jumpTo((currentIndex - 1 + stops.length) % stops.length)}
        aria-label="Previous tour stop"
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
      >
        <IconArrowLeft className="h-3.5 w-3.5" />
      </button>

      <div className="min-w-0 flex-1 px-1">
        <p className="font-mono text-[0.625rem] tracking-wider text-sky-300 uppercase">
          Stop {currentIndex + 1} / {stops.length} · {activeStop.title}
        </p>
        <p className="truncate text-[0.6875rem] text-slate-300">{activeStop.note}</p>
      </div>

      <button
        type="button"
        onClick={() => jumpTo((currentIndex + 1) % stops.length)}
        aria-label="Next tour stop"
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-white/10"
      >
        <IconArrowRight className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={() => {
          setActiveStopIndex(null);
          setTourWorldId(null);
        }}
        aria-label="Exit guided tour"
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
      >
        <IconClose className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
