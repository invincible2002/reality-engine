"use client";

import { useMemo } from "react";
import { getOutgoingPortals } from "@/core/graph";
import { IconArrowLeft, IconArrowRight, IconClose } from "@/components/ui/icons";
import { useRealityStore } from "@/store";

interface PortalNavProps {
  readonly onNavigateHistory: (direction: "back" | "forward") => void;
}

/**
 * Refined glass portal navigation drawer displaying real validated outgoing
 * WorldGraph edges and browser-compatible back/forward history controls.
 */
export function PortalNav({ onNavigateHistory }: PortalNavProps) {
  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const portalDrawerOpen = useRealityStore((s) => s.portalDrawerOpen);
  const history = useRealityStore((s) => s.history);
  const historyIndex = useRealityStore((s) => s.historyIndex);
  const setPortalDrawerOpen = useRealityStore((s) => s.setPortalDrawerOpen);
  const travelThroughPortal = useRealityStore((s) => s.travelThroughPortal);

  const outgoingPortals = useMemo(
    () => (worldGraph && activeWorldId ? getOutgoingPortals(worldGraph, activeWorldId) : []),
    [worldGraph, activeWorldId],
  );

  if (!portalDrawerOpen) return null;

  const canGoBack = historyIndex > 0;
  const canGoForward = historyIndex >= 0 && historyIndex < history.length - 1;

  return (
    <aside
      aria-label="Portal navigation"
      data-testid="portal-drawer"
      className="re-glass-strong re-scroll pointer-events-auto fixed right-3 bottom-3 left-3 z-30 max-h-[60vh] overflow-y-auto rounded-2xl p-4 text-slate-100 sm:top-28 sm:right-4 sm:bottom-auto sm:left-auto sm:max-h-[calc(100dvh-10.5rem)] sm:w-80"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="re-display text-sm font-semibold tracking-wide text-white">
          Connected Portals
        </h2>
        <button
          type="button"
          onClick={() => setPortalDrawerOpen(false)}
          aria-label="Close portals"
          className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/8 hover:text-white"
        >
          <IconClose />
        </button>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={!canGoBack}
          onClick={() => onNavigateHistory("back")}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300/16 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/35 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IconArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <button
          type="button"
          disabled={!canGoForward}
          onClick={() => onNavigateHistory("forward")}
          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300/16 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/35 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Forward
          <IconArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <ul className="mt-4 space-y-2.5">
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
                className="w-full cursor-pointer rounded-xl border border-slate-300/16 bg-slate-900/65 p-3 text-left transition-colors hover:border-sky-400/70 hover:bg-slate-800/80"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{conn.portal.label}</span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: conn.portal.color ?? "#60a5fa" }}
                  />
                </div>
                <p className="mt-1 line-clamp-2 text-[0.6875rem] text-slate-400">
                  {conn.targetWorld.summary}
                </p>
                <div className="mt-2 flex items-center gap-2 text-[0.625rem] tracking-wider text-slate-300 uppercase">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5">
                    {conn.portal.relationship.replace(/-/g, " ")}
                  </span>
                  <span className="text-slate-400">{conn.portal.transition}</span>
                </div>
              </button>
            </li>
          ))
        )}
      </ul>
    </aside>
  );
}
