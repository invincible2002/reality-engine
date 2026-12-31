"use client";

import { GENERATION_DISPLAY_STAGES } from "@/core/catalog/discovery";
import type { GenerationIntent, SemanticWorldPlan } from "@/core/planning";
import type { WorldGraph } from "@/core/schema";
import { IconAlert, IconArrowRight, IconCheck, IconInfo, IconSpark } from "@/components/ui/icons";

export interface GeneratedPayload {
  readonly intent: GenerationIntent;
  readonly plan: SemanticWorldPlan;
  readonly graph: WorldGraph;
}

export type GenerationFlowStatus = "idle" | "running" | "success" | "unsupported" | "error";

interface GenerationFlowPanelProps {
  readonly status: GenerationFlowStatus;
  readonly submittedPrompt: string;
  readonly activeStageIndex: number;
  readonly progress: number;
  readonly errorMessage: string | null;
  readonly errorCode: string | null;
  readonly generated: GeneratedPayload | null;
  readonly onCancel: () => void;
  readonly onReset: () => void;
  readonly onLaunchWorld: (generated: GeneratedPayload) => void;
  readonly onSelectFallbackPrompt: (prompt: string) => void;
}

const SUPPORTED_SUGGESTIONS = [
  "Explore the Milky Way galaxy.",
  "Show me the human heart.",
  "Discover the structure of an atom.",
  "Explain how an earthquake happens.",
  "How does a computer processor work?",
  "How does photosynthesis happen?",
] as const;

export function GenerationFlowPanel({
  status,
  submittedPrompt,
  activeStageIndex,
  progress,
  errorMessage,
  errorCode,
  generated,
  onCancel,
  onReset,
  onLaunchWorld,
  onSelectFallbackPrompt,
}: GenerationFlowPanelProps) {
  if (status === "idle") return null;

  const currentStage = GENERATION_DISPLAY_STAGES[activeStageIndex];

  return (
    <section
      aria-label="World generation experience"
      data-testid="generation-flow-panel"
      className="re-glass-strong mt-8 rounded-3xl p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300/12 pb-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-[0.6875rem] font-medium tracking-wide text-sky-200">
            <IconSpark className="h-3.5 w-3.5 text-sky-300" />
            <span>Deterministic Prototype · Offline Planner (No External AI)</span>
          </div>
          <p className="text-xs font-medium tracking-[0.14em] text-slate-400 uppercase">
            Submitted Question
          </p>
          <p className="re-display text-lg font-medium text-white sm:text-xl">
            &ldquo;{submittedPrompt}&rdquo;
          </p>
        </div>

        {status === "running" ? (
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-xl border border-slate-300/20 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/40 hover:text-white"
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer rounded-xl border border-slate-300/20 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/40 hover:text-white"
          >
            Edit Question
          </button>
        )}
      </div>

      {/* Running state with native <progress> and 5 clear stages */}
      {status === "running" && (
        <div className="mt-6 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span role="status" aria-live="polite" className="font-medium text-sky-200">
                {currentStage?.label ?? "Preparing exploration world…"}
              </span>
              <span className="font-mono text-xs text-slate-400">{Math.round(progress)}%</span>
            </div>
            <progress
              className="re-progress"
              max={100}
              value={progress}
              aria-label="World generation progress"
            />
          </div>

          <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {GENERATION_DISPLAY_STAGES.map((stage, idx) => {
              const isDone = idx < activeStageIndex;
              const isActive = idx === activeStageIndex;
              return (
                <li
                  key={stage.id}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-3 text-xs transition-colors ${
                    isDone
                      ? "border-teal-400/35 bg-teal-500/10 text-teal-100"
                      : isActive
                        ? "border-sky-400/45 bg-sky-500/14 text-white"
                        : "border-slate-300/10 bg-slate-900/40 text-slate-500"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                      isDone
                        ? "border-teal-300 bg-teal-400 text-slate-950"
                        : isActive
                          ? "border-sky-300 bg-sky-400/20 text-sky-200"
                          : "border-slate-600 text-slate-500"
                    }`}
                    aria-hidden="true"
                  >
                    {isDone ? <IconCheck className="h-2.5 w-2.5" /> : idx + 1}
                  </span>
                  <span className="leading-snug">{stage.label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Unsupported / ambiguous / validation error */}
      {(status === "unsupported" || status === "error") && (
        <div
          role="alert"
          data-testid="generation-error"
          className="mt-6 space-y-5 rounded-2xl border border-amber-400/30 bg-amber-500/[0.06] p-5"
        >
          <div className="flex items-start gap-3">
            <IconAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-amber-100">
                {status === "unsupported"
                  ? "This topic is outside the offline prototype catalog"
                  : "Could not prepare this world"}
              </h3>
              <p className="text-sm leading-relaxed text-slate-300">
                {errorMessage ??
                  "Please choose one of the supported educational topics below to generate a deterministic demonstration world."}
              </p>
              {errorCode && (
                <p className="font-mono text-[11px] text-slate-400">Status code: {errorCode}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-300">Try a supported subject instead:</p>
            <div className="flex flex-wrap gap-2">
              {SUPPORTED_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onSelectFallbackPrompt(suggestion)}
                  className="cursor-pointer rounded-lg border border-slate-300/18 bg-slate-900/75 px-3 py-1.5 text-xs text-slate-200 transition-colors hover:border-sky-400/50 hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Success preview card */}
      {status === "success" && generated && (
        <div className="mt-6 space-y-6" data-testid="generation-result">
          <div className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/12 px-2.5 py-0.5 text-[0.6875rem] font-medium text-teal-200">
                  <IconCheck className="h-3 w-3" />
                  Demo World Ready
                </span>
                <span className="rounded-full border border-slate-300/15 bg-slate-900/70 px-2.5 py-0.5 text-[0.6875rem] text-slate-300">
                  {generated.plan.subjectCategory.replace(/-/g, " ")}
                </span>
                <span className="rounded-full border border-slate-300/15 bg-slate-900/70 px-2.5 py-0.5 text-[0.6875rem] text-slate-300">
                  Layout: {generated.plan.layoutStrategy}
                </span>
              </div>

              <div>
                <h2 className="re-display text-2xl font-semibold text-white">
                  {generated.plan.worldTitle}
                </h2>
                <p className="re-body-copy mt-2 text-sm leading-relaxed text-slate-300">
                  {generated.plan.worldDescription}
                </p>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/[0.06] px-3.5 py-3 text-xs leading-relaxed text-amber-100/90">
                <IconInfo className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <p>
                  {generated.plan.disclosure.scientificNotice}{" "}
                  <span className="text-amber-200/80">{generated.plan.disclosure.scaleNotice}</span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.14em] text-slate-400 uppercase">
                  Included Structures ({generated.plan.entities.length})
                </p>
                <ul className="flex flex-wrap gap-2">
                  {generated.plan.entities.slice(0, 8).map((entity) => (
                    <li
                      key={entity.id}
                      className="rounded-lg border border-slate-300/12 bg-slate-900/65 px-2.5 py-1 text-xs text-slate-200"
                    >
                      {entity.name}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-300/12 bg-[#060c1c]/85 p-5">
              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-300/10 bg-slate-900/50 p-3">
                  <dt className="text-slate-400">Worlds</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-white">
                    {generated.graph.worlds.length}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-300/10 bg-slate-900/50 p-3">
                  <dt className="text-slate-400">Portals</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-white">
                    {generated.graph.portals.length}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-300/10 bg-slate-900/50 p-3">
                  <dt className="text-slate-400">Relations</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold text-white">
                    {generated.plan.relationships.length}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-300/10 bg-slate-900/50 p-3">
                  <dt className="text-slate-400">Mood</dt>
                  <dd className="mt-1 text-sm font-semibold text-sky-200 capitalize">
                    {generated.plan.atmosphereMood}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => onLaunchWorld(generated)}
                  className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300"
                >
                  <span>Launch Interactive 3D World</span>
                  <IconArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-slate-300/16 bg-slate-900/60 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-300/35 hover:text-white"
                >
                  Explore Another Question
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
