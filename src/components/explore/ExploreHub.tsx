"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  DISCOVERY_CATEGORIES,
  FEATURED_DISCOVERIES,
  FEATURED_WORLD_META,
  GENERATION_DISPLAY_STAGES,
  PLACEHOLDER_EXAMPLES,
} from "@/core/catalog/discovery";
import { WORLD_LIMITS } from "@/core/schema";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconClose,
  IconSearch,
  IconSpark,
} from "@/components/ui/icons";
import { WorldPreviewArt } from "@/components/visuals";
import { useRealityStore } from "@/store";
import {
  GenerationFlowPanel,
  type GeneratedPayload,
  type GenerationFlowStatus,
} from "./GenerationFlowPanel";

const MIN_STAGE_DURATION_MS = 230;

function delay(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0 || signal.aborted) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

function validateClientPrompt(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return "Please enter a topic or question you would like to explore.";
  }
  if (trimmed.length < 3) {
    return "Please enter at least 3 characters describing a subject.";
  }
  if (trimmed.length > WORLD_LIMITS.MAX_PROMPT_LENGTH) {
    return `Please keep your question under ${WORLD_LIMITS.MAX_PROMPT_LENGTH} characters.`;
  }
  return null;
}

export function ExploreHub() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registerGeneratedGraph = useRealityStore((s) => s.registerGeneratedGraph);

  const initialQuery = searchParams.get("q") ?? "";
  const [prompt, setPrompt] = useState(initialQuery);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [status, setStatus] = useState<GenerationFlowStatus>("idle");
  const [submittedPrompt, setSubmittedPrompt] = useState("");
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedPayload | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastAutoQueryRef = useRef<string | null>(null);
  const panelAnchorRef = useRef<HTMLDivElement>(null);

  const cancelActiveRun = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const runGeneration = useCallback(
    async (rawQuestion: string) => {
      const clientError = validateClientPrompt(rawQuestion);
      if (clientError) {
        setValidationError(clientError);
        return;
      }

      const cleanedPrompt = rawQuestion.trim();
      cancelActiveRun();
      const controller = new AbortController();
      abortRef.current = controller;

      setValidationError(null);
      setErrorMessage(null);
      setErrorCode(null);
      setGenerated(null);
      setSubmittedPrompt(cleanedPrompt);
      setActiveStageIndex(0);
      setProgress(GENERATION_DISPLAY_STAGES[0]?.targetProgress ?? 18);
      setStatus("running");

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stepDelay = prefersReduced ? 0 : MIN_STAGE_DURATION_MS;

      panelAnchorRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "nearest",
      });

      const parseSseFrame = (
        rawFrame: string,
      ): { eventName: string; parsed: Record<string, unknown> } | null => {
        const lines = rawFrame.split(/\r?\n/);
        let eventName = "message";
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith(":")) continue;
          if (line.startsWith("event:")) {
            eventName = line.slice(6).trim() || "message";
          } else if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trimStart());
          }
        }

        if (dataLines.length === 0) return null;

        try {
          const parsed = JSON.parse(dataLines.join("\n")) as unknown;
          if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
            return null;
          }
          return { eventName, parsed: parsed as Record<string, unknown> };
        } catch {
          return null;
        }
      };

      let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

      try {
        const response = await fetch("/api/worlds/generate?stream=1", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify({ prompt: cleanedPrompt }),
          signal: controller.signal,
        });

        const contentType = response.headers.get("content-type") ?? "";
        let finalPayload: Record<string, unknown> | null = null;
        let finalErrorPayload: Record<string, unknown> | null = null;

        if (contentType.includes("text/event-stream") && response.body) {
          reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          const handleFrame = async (rawFrame: string) => {
            const frame = parseSseFrame(rawFrame);
            if (!frame) return;

            if (frame.eventName === "stage") {
              const stageName = typeof frame.parsed.stage === "string" ? frame.parsed.stage : "";
              const matchIdx = GENERATION_DISPLAY_STAGES.findIndex((s) =>
                s.matches.includes(stageName as (typeof s.matches)[number]),
              );
              if (matchIdx >= 0) {
                setActiveStageIndex(matchIdx);
                setProgress(
                  GENERATION_DISPLAY_STAGES[matchIdx]?.targetProgress ??
                    (typeof frame.parsed.progress === "number" ? frame.parsed.progress : 50),
                );
                await delay(stepDelay, controller.signal);
              }
            } else if (frame.eventName === "result") {
              finalPayload = frame.parsed;
            } else if (frame.eventName === "error") {
              finalErrorPayload = frame.parsed;
            }
          };

          while (true) {
            const { done, value } = await reader.read();
            if (controller.signal.aborted) {
              await reader.cancel().catch(() => {});
              return;
            }
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split(/\r?\n\r?\n/);
            buffer = frames.pop() ?? "";
            for (const frame of frames) {
              if (controller.signal.aborted) {
                await reader.cancel().catch(() => {});
                return;
              }
              await handleFrame(frame);
            }
          }

          buffer += decoder.decode();
          if (buffer.trim() && !controller.signal.aborted) {
            await handleFrame(buffer);
          }
        } else {
          for (let i = 1; i < GENERATION_DISPLAY_STAGES.length - 1; i += 1) {
            await delay(stepDelay, controller.signal);
            if (controller.signal.aborted) return;
            setActiveStageIndex(i);
            setProgress(GENERATION_DISPLAY_STAGES[i]?.targetProgress ?? 60);
          }

          let json: Record<string, unknown> = {};
          try {
            const rawJson = (await response.json()) as unknown;
            if (typeof rawJson === "object" && rawJson !== null && !Array.isArray(rawJson)) {
              json = rawJson as Record<string, unknown>;
            }
          } catch {
            json = {
              status: "error",
              error: {
                code: "INVALID_RESPONSE",
                message: "Server returned an unreadable response. Please try again.",
              },
            };
          }

          if (response.ok && json.status === "ok") {
            finalPayload = json;
          } else {
            finalErrorPayload = json;
          }
        }

        if (controller.signal.aborted) return;

        if (finalErrorPayload || !finalPayload || finalPayload.status !== "ok") {
          const errSource = (finalErrorPayload ?? finalPayload ?? {}) as {
            error?: { code?: string; message?: string };
          };
          const code = errSource.error?.code ?? "GENERATION_FAILED";
          setErrorCode(code);
          setErrorMessage(errSource.error?.message ?? "This request could not be processed.");
          setStatus(
            code === "UNSUPPORTED_SUBJECT" || code === "AMBIGUOUS_PROMPT" ? "unsupported" : "error",
          );
          return;
        }

        setActiveStageIndex(GENERATION_DISPLAY_STAGES.length - 1);
        setProgress(100);
        setGenerated({
          intent: finalPayload.intent as GeneratedPayload["intent"],
          plan: finalPayload.plan as GeneratedPayload["plan"],
          graph: finalPayload.graph as GeneratedPayload["graph"],
        });
        setStatus("success");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setErrorCode("NETWORK_ERROR");
        setErrorMessage("Could not reach the local generation endpoint. Please try again.");
        setStatus("error");
      } finally {
        if (reader && controller.signal.aborted) {
          void reader.cancel().catch(() => {});
        }
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [cancelActiveRun],
  );

  // Trigger automatically when arriving from a landing-page example (?q=...)
  useEffect(() => {
    const q = searchParams.get("q");
    if (!q || q.trim().length < 3 || lastAutoQueryRef.current === q) return;
    lastAutoQueryRef.current = q;
    const timer = window.setTimeout(() => {
      setPrompt(q);
      void runGeneration(q);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [runGeneration, searchParams]);

  useEffect(() => {
    return () => {
      cancelActiveRun();
    };
  }, [cancelActiveRun]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runGeneration(prompt);
  };

  const handleReset = () => {
    cancelActiveRun();
    setStatus("idle");
    setErrorMessage(null);
    setErrorCode(null);
    setGenerated(null);
    setProgress(0);
    setActiveStageIndex(0);
  };

  const handleLaunchWorld = (payload: GeneratedPayload) => {
    const registered = registerGeneratedGraph(payload.graph, payload.plan);
    if (!registered) {
      setErrorCode("VALIDATION_FAILED");
      setErrorMessage("Compiled world failed integrity validation before launch.");
      setStatus("error");
      return;
    }
    router.push(`/explore/${payload.graph.rootWorldId}`);
  };

  const handlePickPrompt = (nextPrompt: string) => {
    setPrompt(nextPrompt);
    void runGeneration(nextPrompt);
  };

  return (
    <main id="main-content" className="relative overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(ellipse_at_50%_0%,rgba(56,189,248,0.14),transparent_62%),radial-gradient(ellipse_at_80%_20%,rgba(129,140,248,0.1),transparent_50%)]"
      />

      <div className="mx-auto max-w-7xl px-4 pt-10 pb-20 sm:px-6 md:pt-14 lg:px-8">
        {/* Discovery Header & Main Prompt Input */}
        <section className="mx-auto max-w-4xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1 text-xs font-medium text-sky-200">
            <IconSpark className="h-3.5 w-3.5 text-sky-300" />
            <span>Discovery Hub · Deterministic Prototype</span>
          </p>

          <h1
            className="re-display mt-5 font-semibold tracking-tight text-white"
            style={{
              fontSize: "clamp(2rem, 1.3rem + 2.4vw, 3.4rem)",
              lineHeight: 1.08,
            }}
          >
            What would you like to explore?
          </h1>
          <p className="re-body-copy mx-auto mt-3 text-sm text-slate-300 sm:text-base">
            Enter a question to preview our offline world-planning pipeline across six scientific
            domains, or jump straight into one of the three live WebGL worlds below.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="re-glass mt-8 rounded-2xl p-2.5 text-left sm:p-3"
          >
            <label htmlFor="explore-prompt" className="sr-only">
              What would you like to explore?
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex flex-1 items-center">
                <IconSearch className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="explore-prompt"
                  name="prompt"
                  type="text"
                  value={prompt}
                  onChange={(event) => {
                    setPrompt(event.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder={PLACEHOLDER_EXAMPLES[0]}
                  maxLength={WORLD_LIMITS.MAX_PROMPT_LENGTH + 50}
                  aria-invalid={Boolean(validationError)}
                  aria-describedby={
                    validationError ? "explore-prompt-error" : "explore-prompt-hint"
                  }
                  className="min-h-12 w-full rounded-xl border border-transparent bg-[#060c1c]/80 py-3 pr-10 pl-10 text-sm text-white placeholder:text-slate-400 focus:border-sky-400/50 focus:outline-none sm:text-base"
                />
                {prompt.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPrompt("");
                      setValidationError(null);
                    }}
                    aria-label="Clear input"
                    className="absolute right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                  >
                    <IconClose className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={status === "running"}
                className="inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{status === "running" ? "Preparing…" : "Generate Preview"}</span>
                <IconArrowRight className="h-4 w-4" />
              </button>
            </div>

            {validationError ? (
              <p
                id="explore-prompt-error"
                role="alert"
                className="mt-2 px-2 text-xs font-medium text-rose-300"
              >
                {validationError}
              </p>
            ) : (
              <p id="explore-prompt-hint" className="mt-2 px-2 text-xs text-slate-400">
                Try: {PLACEHOLDER_EXAMPLES.join(" · ")}
              </p>
            )}
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {PLACEHOLDER_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => handlePickPrompt(example)}
                className="cursor-pointer rounded-full border border-slate-300/14 bg-slate-900/55 px-3.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-sky-400/45 hover:text-white"
              >
                {example}
              </button>
            ))}
          </div>
        </section>

        {/* Live Mock Generation Panel */}
        <div ref={panelAnchorRef}>
          <GenerationFlowPanel
            status={status}
            submittedPrompt={submittedPrompt}
            activeStageIndex={activeStageIndex}
            progress={progress}
            errorMessage={errorMessage}
            errorCode={errorCode}
            generated={generated}
            onCancel={handleReset}
            onReset={handleReset}
            onLaunchWorld={handleLaunchWorld}
            onSelectFallbackPrompt={handlePickPrompt}
          />
        </div>

        {/* Direct Access to Existing Live Worlds */}
        <section aria-labelledby="live-worlds-heading" className="mt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] text-amber-300 uppercase">
                Ready Right Now
              </p>
              <h2
                id="live-worlds-heading"
                className="re-display mt-1 text-2xl font-semibold text-white"
              >
                Existing Interactive 3D Worlds
              </h2>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {FEATURED_WORLD_META.map((meta) => {
              const world = DEMO_WORLD_GRAPH.worlds.find((candidate) => candidate.id === meta.id);
              if (!world) return null;
              return (
                <Link
                  key={world.id}
                  href={`/explore/${world.id}`}
                  className="group re-surface flex flex-col rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300/35"
                >
                  <WorldPreviewArt
                    kind={meta.previewKind}
                    accent={meta.accent}
                    className="aspect-[16/9] w-full"
                  />
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <span
                      className="text-[0.6875rem] font-semibold tracking-[0.14em] uppercase"
                      style={{ color: meta.accent }}
                    >
                      {meta.kicker}
                    </span>
                    <IconArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-300" />
                  </div>
                  <h3 className="re-display mt-1.5 text-base font-semibold text-white">
                    {world.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400 line-clamp-2">
                    {world.summary}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Suggested Exploration Categories */}
        <section aria-labelledby="categories-heading" className="mt-20">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-sky-300 uppercase">
              Six Offline Domains
            </p>
            <h2
              id="categories-heading"
              className="re-display mt-1 text-2xl font-semibold text-white"
            >
              Suggested Exploration Categories
            </h2>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {DISCOVERY_CATEGORIES.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => handlePickPrompt(category.starterPrompt)}
                className="group re-surface flex cursor-pointer flex-col rounded-2xl p-4 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300/35"
              >
                <WorldPreviewArt
                  kind={category.previewKind}
                  accent={category.accent}
                  className="aspect-[16/8.5] w-full"
                />
                <div className="mt-4 flex items-center justify-between gap-2">
                  <h3 className="re-display text-base font-semibold text-white">
                    {category.title}
                  </h3>
                  <IconArrowRight
                    className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {category.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {category.visualMotifs.map((motif) => (
                    <span
                      key={motif}
                      className="rounded-md border px-2 py-0.5 text-[0.6875rem] font-medium"
                      style={{
                        borderColor: `${category.accent}40`,
                        backgroundColor: category.surfaceTint,
                        color: category.accent,
                      }}
                    >
                      {motif}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Featured Discoveries */}
        <section aria-labelledby="discoveries-heading" className="mt-20">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-300 uppercase">
              Curated Blueprints
            </p>
            <h2
              id="discoveries-heading"
              className="re-display mt-1 text-2xl font-semibold text-white"
            >
              Featured Discoveries
            </h2>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURED_DISCOVERIES.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-300/12 bg-[#091021]/85 p-5 transition-colors hover:border-slate-300/28"
              >
                <div className="space-y-2">
                  <p
                    className="text-[0.6875rem] font-semibold tracking-[0.14em] uppercase"
                    style={{ color: item.accent }}
                  >
                    {item.categoryLabel}
                  </p>
                  <h3 className="re-display text-base font-semibold text-white">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-400">{item.description}</p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-300/10 pt-3">
                  <span className="text-[0.6875rem] text-slate-500">{item.illustrativeNote}</span>
                  <button
                    type="button"
                    onClick={() => handlePickPrompt(item.prompt)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/12 px-3 py-1.5 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-500/24 hover:text-white"
                  >
                    <span>Preview</span>
                    <IconArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
