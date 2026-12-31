"use client";

import { useMemo } from "react";
import { getWorldById } from "@/core/graph";
import { IconClose } from "@/components/ui/icons";
import { useRealityStore } from "@/store";

/**
 * Accessible quick-list of interactive objects in the active world, synchronized
 * with the same Zustand selection and camera-focus state as direct 3D clicking.
 */
export function ObjectListPanel() {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const selectedEntityId = useRealityStore((s) => s.selectedEntityId);
  const objectListOpen = useRealityStore((s) => s.objectListOpen);
  const selectEntity = useRealityStore((s) => s.selectEntity);
  const focusSelectedEntity = useRealityStore((s) => s.focusSelectedEntity);
  const setObjectListOpen = useRealityStore((s) => s.setObjectListOpen);

  const entities = useMemo(() => {
    if (!worldGraph || !activeWorldId) return [];
    const world = getWorldById(worldGraph, activeWorldId);
    return world ? world.entities.filter((entity) => entity.interactive) : [];
  }, [worldGraph, activeWorldId]);

  if (!objectListOpen) return null;

  return (
    <aside
      aria-label="Interactive objects"
      data-testid="object-list-panel"
      className="pointer-events-auto fixed right-3 bottom-3 left-3 z-30 max-h-[60vh] overflow-y-auto rounded-2xl border border-slate-700/70 bg-slate-950/88 p-4 text-slate-100 shadow-2xl backdrop-blur-xl sm:top-24 sm:right-4 sm:bottom-auto sm:left-auto sm:max-h-[calc(100dvh-8rem)] sm:w-80"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-wide text-white">World Objects</h2>
        <button
          type="button"
          onClick={() => setObjectListOpen(false)}
          aria-label="Close object list"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          <IconClose />
        </button>
      </div>

      <ul className="mt-3 space-y-1.5">
        {entities.map((entity) => {
          const isSelected = selectedEntityId === entity.id;
          return (
            <li key={entity.id}>
              <button
                type="button"
                onClick={() => {
                  selectEntity(entity.id, { openInspector: true });
                  setObjectListOpen(false);
                  focusSelectedEntity();
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
                style={{
                  borderColor: isSelected ? "rgba(56,189,248,0.65)" : "rgba(51,65,85,0.7)",
                  backgroundColor: isSelected ? "rgba(14,165,233,0.16)" : "rgba(15,23,42,0.65)",
                }}
              >
                <span className="font-medium text-slate-100">{entity.label}</span>
                <span className="shrink-0 text-[10px] tracking-wider text-slate-400 uppercase">
                  {entity.category.replace("-", " ")}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
