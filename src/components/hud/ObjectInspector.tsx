"use client";

import { useMemo } from "react";
import { getWorldById, getWorldEntityById } from "@/core/graph";
import { IconClose, IconFocus, IconInfo } from "@/components/ui/icons";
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
 * Right-side interactive inspector showing selected entity details, category,
 * relationships (from generated semantic plans when present), metadata, and disclosure notes.
 */
export function ObjectInspector() {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const selectedEntityId = useRealityStore((s) => s.selectedEntityId);
  const inspectorOpen = useRealityStore((s) => s.inspectorOpen);
  const customPlansByWorldId = useRealityStore((s) => s.customPlansByWorldId);
  const clearSelection = useRealityStore((s) => s.clearSelection);
  const focusSelectedEntity = useRealityStore((s) => s.focusSelectedEntity);

  const world = useMemo(
    () => (worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined),
    [worldGraph, activeWorldId],
  );

  const entity = useMemo(() => {
    if (!world || !selectedEntityId) return undefined;
    return getWorldEntityById(world, selectedEntityId);
  }, [world, selectedEntityId]);

  const relatedLinks = useMemo(() => {
    if (!activeWorldId || !selectedEntityId || !world) return [];
    const plan = customPlansByWorldId[activeWorldId];
    if (!plan) return [];

    return plan.relationships
      .filter(
        (rel) => rel.sourceEntityId === selectedEntityId || rel.targetEntityId === selectedEntityId,
      )
      .map((rel) => {
        const isOutgoing = rel.sourceEntityId === selectedEntityId;
        const otherId = isOutgoing ? rel.targetEntityId : rel.sourceEntityId;
        const other = getWorldEntityById(world, otherId);
        return {
          id: rel.id,
          isOutgoing,
          type: rel.type.replace(/-/g, " "),
          label: rel.label,
          otherName: other?.label ?? otherId,
        };
      });
  }, [activeWorldId, customPlansByWorldId, selectedEntityId, world]);

  if (!inspectorOpen || !entity) return null;

  const isIllustrative = entity.metadata?.illustrative === true;
  const disclosureNote =
    typeof entity.metadata?.scaleNote === "string"
      ? entity.metadata.scaleNote
      : typeof entity.metadata?.disclosure === "string"
        ? entity.metadata.disclosure
        : undefined;
  const educationalInfo =
    typeof entity.metadata?.educationalInfo === "string"
      ? entity.metadata.educationalInfo
      : undefined;

  const displayMetadata = Object.entries(entity.metadata ?? {}).filter(
    ([key]) =>
      !HIDDEN_METADATA_KEYS.has(key) &&
      key !== "scaleNote" &&
      key !== "disclosure" &&
      key !== "educationalInfo",
  );

  return (
    <aside
      aria-label="Object inspector"
      data-testid="object-inspector"
      className="re-glass-strong re-scroll pointer-events-auto fixed right-3 bottom-3 left-3 z-30 max-h-[55vh] overflow-y-auto rounded-2xl p-4 text-slate-100 sm:top-28 sm:right-4 sm:bottom-auto sm:left-auto sm:max-h-[calc(100dvh-10.5rem)] sm:w-80"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-block rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-0.5 text-[0.6875rem] font-medium tracking-wider text-sky-200 uppercase">
            {entity.category.replace("-", " ")}
          </span>
          <h2 className="re-display mt-2 text-base font-semibold leading-snug text-white">
            {entity.label}
          </h2>
        </div>
        <button
          type="button"
          onClick={clearSelection}
          aria-label="Close inspector"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/8 hover:text-white"
        >
          <IconClose />
        </button>
      </div>

      {isIllustrative && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/[0.08] px-3 py-2.5 text-[0.6875rem] leading-relaxed text-amber-200">
          <IconInfo className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
          <p>{disclosureNote ?? "Illustrative visualization — not to exact physical scale."}</p>
        </div>
      )}

      {entity.description && (
        <p className="mt-3 text-xs leading-relaxed text-slate-300">{entity.description}</p>
      )}

      {educationalInfo && (
        <p className="mt-2.5 rounded-xl border border-sky-400/18 bg-sky-500/[0.06] px-3 py-2 text-[0.72rem] leading-relaxed text-slate-200">
          {educationalInfo}
        </p>
      )}

      {relatedLinks.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-slate-400 uppercase">
            Relationships
          </p>
          <ul className="space-y-1.5">
            {relatedLinks.map((link) => (
              <li
                key={link.id}
                className="rounded-xl border border-slate-300/12 bg-slate-900/60 px-3 py-2 text-xs"
              >
                {link.isOutgoing ? (
                  <>
                    <span className="font-medium text-sky-200 capitalize">{link.type}</span>{" "}
                    <span className="text-slate-300">→ {link.otherName}</span>
                  </>
                ) : (
                  <>
                    <span className="text-slate-200">{link.otherName}</span>{" "}
                    <span className="font-medium text-sky-200">· {link.type}</span>
                  </>
                )}
                <p className="mt-0.5 text-[0.6875rem] text-slate-400">{link.label}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {displayMetadata.length > 0 && (
        <dl className="mt-4 divide-y divide-slate-300/10 rounded-xl border border-slate-300/12 bg-[#060c1b]/70 px-3 py-1">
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
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-3 py-2 text-xs font-medium text-sky-100 transition-colors hover:bg-sky-500/25"
        >
          <IconFocus className="h-3.5 w-3.5" />
          Focus Camera
        </button>
        <button
          type="button"
          onClick={clearSelection}
          className="cursor-pointer rounded-xl border border-slate-300/16 bg-slate-900/75 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-300/35 hover:text-white"
        >
          Reset
        </button>
      </div>
    </aside>
  );
}
