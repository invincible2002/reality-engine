import Link from "next/link";
import {
  DISCOVERY_EXAMPLES,
  FEATURED_WORLD_META,
  HOW_IT_WORKS_STEPS,
} from "@/core/catalog/discovery";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";
import { IconArrowRight, IconArrowUpRight, IconInfo, IconSpark } from "@/components/ui/icons";
import { HeroScene, WorldPreviewArt } from "@/components/visuals";

export function LandingContent() {
  return (
    <main id="main-content" className="relative overflow-x-clip">
      {/* Subtle atmospheric field backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] bg-[radial-gradient(ellipse_at_68%_32%,rgba(56,189,248,0.16),transparent_56%),radial-gradient(ellipse_at_24%_22%,rgba(99,102,241,0.13),transparent_54%),linear-gradient(180deg,#040712_0%,#060b19_100%)]"
      />
      <div
        aria-hidden="true"
        className="re-ambient-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem] [mask-image:linear-gradient(180deg,rgba(0,0,0,0.45)_0%,transparent_100%)]"
      />

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 md:pt-14 lg:px-8 lg:pb-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div className="space-y-6">
            <p className="re-enter inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-500/10 px-3.5 py-1.5 text-xs font-medium tracking-wide text-sky-200">
              <IconSpark className="h-3.5 w-3.5 text-sky-300" />
              <span>Interactive 3D Exploration Prototype</span>
            </p>

            <h1
              className="re-display re-enter re-delay-1 font-semibold tracking-tight text-white"
              style={{
                fontSize: "clamp(2.35rem, 1.4rem + 3.4vw, 4.4rem)",
                lineHeight: 1.06,
              }}
            >
              Explore Anything.
              <br />
              <span className="bg-gradient-to-r from-sky-200 via-blue-300 to-violet-300 bg-clip-text text-transparent">
                Understand Everything.
              </span>
            </h1>

            <p className="re-body-copy re-enter re-delay-2 text-base leading-relaxed text-slate-300 sm:text-lg">
              Transform questions into immersive worlds. Travel through space, explore living
              systems, and uncover the structures behind everything.
            </p>

            <div className="re-enter re-delay-3 flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/explore"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-sky-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_12px_36px_-12px_rgba(56,189,248,0.6)] transition-all hover:-translate-y-0.5 hover:bg-sky-300"
              >
                <span>Start Exploring</span>
                <IconArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#featured-worlds"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300/20 bg-slate-900/55 px-5 py-3 text-sm font-medium text-slate-100 transition-colors hover:border-sky-300/45 hover:bg-slate-800/75"
              >
                <span>Discover Worlds</span>
              </a>
            </div>

            <div className="re-enter re-delay-3 flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400" aria-hidden="true" />
                Live Three.js WebGL Engine
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />3
                Interconnected Worlds Ready
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden="true" />
                Offline Deterministic Planner
              </span>
            </div>
          </div>

          {/* Interactive 3D Hero Stage */}
          <div className="relative mx-auto aspect-square w-full max-w-[30rem] lg:max-w-none">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.18)_0%,rgba(99,102,241,0.1)_46%,transparent_72%)] blur-2xl"
            />
            <div className="relative h-full w-full rounded-[2rem] border border-slate-300/12 bg-[radial-gradient(circle_at_50%_45%,rgba(14,24,48,0.72)_0%,rgba(5,9,22,0.45)_72%,transparent_100%)]">
              <HeroScene />
              <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/15 bg-[#050a18]/78 px-3 py-1 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
                  Live 3D Orbital Core
                </span>
                <span className="hidden rounded-full border border-slate-300/10 bg-[#050a18]/72 px-2.5 py-1 sm:inline">
                  Move pointer to parallax
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery Examples */}
      <section id="discover" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.2em] text-sky-300 uppercase">
              Discovery Examples
            </p>
            <h2
              className="re-display font-semibold tracking-tight text-white"
              style={{ fontSize: "clamp(1.6rem, 1.1rem + 1.6vw, 2.35rem)" }}
            >
              Start with a question.
            </h2>
            <p className="re-body-copy text-sm text-slate-400 sm:text-base">
              Select any example prompt to open the exploration hub and preview how the prototype
              organizes subjects into structured 3D worlds.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-sky-300 transition-colors hover:text-sky-200"
          >
            <span>Open Discovery Hub</span>
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DISCOVERY_EXAMPLES.map((item) => (
            <li key={item.id}>
              <Link
                href={`/explore?q=${encodeURIComponent(item.prompt)}`}
                className="group re-surface flex h-full flex-col justify-between gap-4 rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-300/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-2 text-xs font-medium"
                    style={{ color: item.accent }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.accent }}
                      aria-hidden="true"
                    />
                    {item.label}
                  </span>
                  <IconArrowUpRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-sky-300" />
                </div>
                <p className="text-base font-medium leading-snug text-slate-100">{item.prompt}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured Worlds */}
      <section
        id="featured-worlds"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-indigo-300 uppercase">
            Featured Live Environments
          </p>
          <h2
            className="re-display font-semibold tracking-tight text-white"
            style={{ fontSize: "clamp(1.6rem, 1.1rem + 1.6vw, 2.35rem)" }}
          >
            Interconnected 3D realms ready to enter.
          </h2>
          <p className="re-body-copy text-sm text-slate-400 sm:text-base">
            These three worlds run live in WebGL with direct pointer object inspection, camera
            orbiting, and spatial portal transitions.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {FEATURED_WORLD_META.map((meta) => {
            const world = DEMO_WORLD_GRAPH.worlds.find((candidate) => candidate.id === meta.id);
            if (!world) return null;

            return (
              <article
                key={world.id}
                className="group re-surface flex flex-col overflow-hidden rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300/35"
              >
                <WorldPreviewArt
                  kind={meta.previewKind}
                  accent={meta.accent}
                  className="aspect-[16/9] w-full"
                />

                <div className="mt-4 flex flex-1 flex-col justify-between gap-5 px-1 pb-1">
                  <div>
                    <p
                      className="text-[0.6875rem] font-semibold tracking-[0.16em] uppercase"
                      style={{ color: meta.accent }}
                    >
                      {meta.kicker}
                    </p>
                    <h3 className="re-display mt-2 text-lg font-semibold text-white">
                      {world.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{world.summary}</p>
                    <ul className="mt-4 flex flex-wrap gap-1.5">
                      {meta.highlights.map((tag) => (
                        <li
                          key={tag}
                          className="rounded-md border border-slate-300/12 bg-slate-900/60 px-2.5 py-1 text-[0.6875rem] text-slate-300"
                        >
                          {tag}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={`/explore/${world.id}`}
                    className="inline-flex min-h-10 w-full items-center justify-between rounded-xl border border-slate-300/16 bg-slate-900/65 px-4 py-2.5 text-sm font-medium text-slate-100 transition-colors hover:border-sky-400/50 hover:bg-sky-500/14 hover:text-white"
                  >
                    <span>Enter {world.title}</span>
                    <IconArrowUpRight className="h-4 w-4 text-sky-300" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="border-t border-slate-300/12 pt-16">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold tracking-[0.2em] text-teal-300 uppercase">
              How It Works
            </p>
            <h2
              className="re-display font-semibold tracking-tight text-white"
              style={{ fontSize: "clamp(1.6rem, 1.1rem + 1.6vw, 2.35rem)" }}
            >
              From question to spatial understanding.
            </h2>
          </div>

          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <li key={step.index} className="space-y-3 border-l border-slate-300/16 pl-5">
                <span className="font-mono text-xs font-semibold tracking-[0.18em] text-sky-300">
                  STEP {step.index}
                </span>
                <h3 className="re-display text-xl font-semibold text-white">{step.title}</h3>
                <p className="text-sm leading-relaxed text-slate-300">{step.description}</p>
                <p className="text-xs leading-relaxed text-slate-400">{step.detail}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] px-4 py-3.5 text-xs leading-relaxed text-amber-100/90 sm:max-w-3xl">
            <IconInfo className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <p>
              <strong className="font-semibold text-amber-200">Intended product workflow:</strong>{" "}
              This website prototype demonstrates the complete exploration experience using curated
              local blueprints and deterministic compilation. Real external AI world generation is
              not connected yet.
            </p>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section
        id="about"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-6 pb-20 sm:px-6 lg:px-8"
      >
        <div className="re-surface grid gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <p className="text-xs font-semibold tracking-[0.2em] text-violet-300 uppercase">
              About REALITY ENGINE
            </p>
            <h2
              className="re-display font-semibold tracking-tight text-white"
              style={{ fontSize: "clamp(1.5rem, 1.05rem + 1.4vw, 2.15rem)" }}
            >
              Clarity over spectacle. Spatial depth over static walls of text.
            </h2>
            <p className="re-body-copy text-sm leading-relaxed text-slate-300 sm:text-base">
              REALITY ENGINE treats complex topics as navigable maps of structures and
              relationships. Rather than masking uncertainty behind photorealistic claims, every
              demonstration separates established concepts from simplified visual metaphors and
              clearly marks illustrative scales.
            </p>
          </div>

          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-xl border border-slate-300/12 bg-[#060c1b]/80 px-4 py-3.5">
              <dt className="text-[0.6875rem] font-semibold tracking-[0.16em] text-sky-300 uppercase">
                Architecture
              </dt>
              <dd className="mt-1 text-sm text-slate-200">
                Validated World Graph IR compiled deterministically into Three.js / React Three
                Fiber scenes.
              </dd>
            </div>
            <div className="rounded-xl border border-slate-300/12 bg-[#060c1b]/80 px-4 py-3.5">
              <dt className="text-[0.6875rem] font-semibold tracking-[0.16em] text-teal-300 uppercase">
                Accessibility &amp; Stability
              </dt>
              <dd className="mt-1 text-sm text-slate-200">
                Supports reduced motion, keyboard shortcuts, WebGL context recovery, and interactive
                fallback controls.
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </main>
  );
}
