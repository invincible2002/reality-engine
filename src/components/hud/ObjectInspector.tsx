"use client";

import { useMemo } from "react";
import { getWorldById, getWorldEntityById } from "@/core/graph";
import { IconClose, IconFocus } from "@/components/ui/icons";
import { useRealityStore } from "@/store";

const HIDDEN_METADATA_KEYS = new Set([
  "textureKind",
  "floatAmplitude",
  "floatSpeed",
  "spinSpeed",
  "orbitPhase",
  "orbitSpeed",
  "orbitInclination",
  "ringColor",
  "ringInnerScale",
  "ringOuterScale",
  "hasRings",
  "illustrative",
]);

function formatMetadataKey(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[-_]/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

/**
 * DOM-based interactive inspector displaying metadata and controls for the selected 3D object.
 */
export function ObjectInspector() {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const selectedEntityId = useRealityStore((s) => s.selectedEntityId);
  const inspectorOpen = useRealityStore((s) => s.inspectorOpen);
  const clearSelection = useRealityStore((s) => s.clearSelection);
  const focusSelectedEntity = useRealityStore((s) => s.focusSelectedEntity);

  const entity = useMemo(() => {
    if (!worldGraph || !activeWorldId || !selectedEntityId) return undefined;
    const world = getWorldById(worldGraph, activeWorldId);
    return world ? getWorldEntityById(world, selectedEntityId) : undefined;
  }, [worldGraph, activeWorldId, selectedEntityId]);

  if (!inspectorOpen || !entity) return null;

  const isIllustrative = entity.metadata?.illustrative === true;
  const scaleNote =
    typeof entity.metadata?.scaleNote === "string" ? entity.metadata.scaleNote : undefined;

  const displayMetadata = Object.entries(entity.metadata ?? {}).filter(
    ([key]) => !HIDDEN_METADATA_KEYS.has(key) && key !== "scaleNote",
  );

  return (
    <aside
      aria-label="Object inspector"
      data-testid="object-inspector"
      className="pointer-events-auto fixed right-3 bottom-3 left-3 z-30 max-h-[55vh] overflow-y-auto rounded-2xl border border-slate-700/70 bg-slate-950/85 p-4 text-slate-100 shadow-2xl backdrop-blur-xl sm:top-20 sm:right-4 sm:bottom-auto sm:left-auto sm:w-80 sm:max-h-[calc(100dvh-7rem)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-block rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium tracking-wider text-sky-200 uppercase">
            {entity.category.replace("-", " ")}
          </span>
          <h2 className="mt-2 text-base font-semibold leading-snug text-white">{entity.label}</h2>
        </div>
        <button
          type="button"
          onClick={clearSelection}
          aria-label="Close inspector"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          <IconClose />
        </button>
      </div>

      {isIllustrative && (
        <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
          {scaleNote ?? "Illustrative visualization — not to exact physical scale."}
        </p>
      )}

      {entity.description && (
        <p className="mt-3 text-xs leading-relaxed text-slate-300">{entity.description}</p>
      )}

      {displayMetadata.length > 0 && (
        <dl className="mt-4 divide-y divide-slate-800/80 rounded-xl border border-slate-800/80 bg-slate-900/55 px-3 py-1">
          {displayMetadata.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between gap-3 py-2 text-xs">
              <dt className="text-slate-400">{formatMetadataKey(key)}</dt>
              <dd className="text-right font-medium text-slate-100">{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={focusSelectedEntity}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-3 py-2 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/25 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          <IconFocus className="h-3.5 w-3.5" />
          Focus Camera
        </button>
        <button
          type="button"
          onClick={clearSelection}
          className="cursor-pointer rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
        >
          Reset
        </button>
      </div>
    </aside>
  );
}
