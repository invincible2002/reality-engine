"use client";

import { useMemo, useState } from "react";
import { getOutgoingPortals, getWorldById } from "@/core/graph";
import { IconArrowUpRight, IconClose, IconInfo } from "@/components/ui/icons";
import { useRealityStore } from "@/store";

type NavTab = "objects" | "overview" | "portals";

/**
 * Collapsible left-side world navigation panel exposing interactive objects,
 * world overview, related concepts, and available spatial portals.
 */
export function ObjectListPanel() {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const selectedEntityId = useRealityStore((s) => s.selectedEntityId);
  const objectListOpen = useRealityStore((s) => s.objectListOpen);
  const customPlansByWorldId = useRealityStore((s) => s.customPlansByWorldId);
  const selectEntity = useRealityStore((s) => s.selectEntity);
  const focusSelectedEntity = useRealityStore((s) => s.focusSelectedEntity);
  const setObjectListOpen = useRealityStore((s) => s.setObjectListOpen);
  const travelThroughPortal = useRealityStore((s) => s.travelThroughPortal);

  const [tab, setTab] = useState<NavTab>("objects");

  const world = useMemo(
    () => (worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined),
    [worldGraph, activeWorldId],
  );

  const activePlan = activeWorldId ? customPlansByWorldId[activeWorldId] : undefined;

  const entities = useMemo(
    () => (world ? world.entities.filter((entity) => entity.interactive) : []),
    [world],
  );

  const outgoingPortals = useMemo(
    () => (worldGraph && activeWorldId ? getOutgoingPortals(worldGraph, activeWorldId) : []),
    [worldGraph, activeWorldId],
  );

  if (!objectListOpen || !world) return null;

  const relatedConcepts = activePlan?.relatedConcepts ?? world.themeTags;

  return (
    <aside
      aria-label="World navigation"
      data-testid="object-list-panel"
      className="re-glass-strong re-scroll pointer-events-auto fixed right-3 bottom-3 left-3 z-30 max-h-[60vh] overflow-y-auto rounded-2xl p-4 text-slate-100 sm:top-28 sm:right-auto sm:bottom-auto sm:left-4 sm:max-h-[calc(100dvh-10.5rem)] sm:w-80"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="re-display text-sm font-semibold tracking-wide text-white">
          World Navigation
        </h2>
        <button
          type="button"
          onClick={() => setObjectListOpen(false)}
          aria-label="Close object list"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/8 hover:text-white"
        >
          <IconClose />
        </button>
      </div>

      {/* Section tabs */}
      <div
        role="tablist"
        aria-label="Navigation sections"
        className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-300/12 bg-[#060c1b]/80 p-1 text-xs"
      >
        {(
          [
            ["objects", "Objects"],
            ["overview", "Overview"],
            ["portals", "Portals"],
          ] as const
        ).map(([id, label]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`cursor-pointer rounded-lg px-2 py-1.5 font-medium transition-colors ${
                active ? "bg-sky-400/20 text-sky-100" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {tab === "objects" && (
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
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                    isSelected
                      ? "border-sky-400/65 bg-sky-500/16 text-white"
                      : "border-slate-300/12 bg-slate-900/60 text-slate-200 hover:border-slate-300/30 hover:bg-slate-800/75"
                  }`}
                >
                  <span className="font-medium">{entity.label}</span>
                  <span className="shrink-0 text-[0.625rem] tracking-wider text-slate-400 uppercase">
                    {entity.category.replace("-", " ")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {tab === "overview" && (
        <div className="mt-3 space-y-4 text-xs">
          <p className="leading-relaxed text-slate-300">{world.summary}</p>

          {activePlan?.disclosure && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/[0.06] p-3 text-amber-100/90">
              <IconInfo className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
              <p className="leading-relaxed">{activePlan.disclosure.scientificNotice}</p>
            </div>
          )}

          {relatedConcepts.length > 0 && (
            <div className="space-y-2">
              <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                Related Concepts
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {relatedConcepts.map((concept) => (
                  <li
                    key={concept}
                    className="rounded-md border border-slate-300/12 bg-slate-900/65 px-2.5 py-1 text-[0.6875rem] text-slate-300"
                  >
                    {concept}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === "portals" && (
        <ul className="mt-3 space-y-2">
          {outgoingPortals.length === 0 ? (
            <li className="rounded-xl border border-slate-300/12 bg-slate-900/50 p-3 text-xs text-slate-400">
              No outgoing portals are linked from this world.
            </li>
          ) : (
            outgoingPortals.map((conn) => (
              <li key={conn.portal.id}>
                <button
                  type="button"
                  onClick={() => travelThroughPortal(conn.portal.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-300/15 bg-slate-900/65 p-3 text-left text-xs transition-colors hover:border-sky-400/60 hover:bg-slate-800/80"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{conn.portal.label}</p>
                    <p className="mt-0.5 text-[0.6875rem] text-slate-400">
                      {conn.portal.relationship.replace(/-/g, " ")}
                    </p>
                  </div>
                  <IconArrowUpRight className="h-4 w-4 shrink-0 text-sky-300" />
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </aside>
  );
}
