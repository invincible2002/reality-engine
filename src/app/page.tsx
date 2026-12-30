import Link from "next/link";
import { COSMIC_WORLD_ID, DEMO_WORLD_GRAPH, MICRO_WORLD_ID, ORIGIN_WORLD_ID } from "@/core/worlds";

const REALM_PREVIEW = [
  {
    id: ORIGIN_WORLD_ID,
    kicker: "Central Nexus",
    accent: "#d4a373",
  },
  {
    id: COSMIC_WORLD_ID,
    kicker: "Macro Scale · Illustrative",
    accent: "#60a5fa",
  },
  {
    id: MICRO_WORLD_ID,
    kicker: "Micro Scale · Illustrative",
    accent: "#2dd4bf",
  },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center gap-12 px-6 py-16">
      <header className="space-y-4">
        <p
          className="text-xs font-semibold tracking-[0.26em] uppercase"
          style={{ color: "var(--accent)" }}
        >
          Interactive 3D Exploration Engine
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">REALITY ENGINE</h1>
        <p className="text-lg font-medium sm:text-xl" style={{ color: "var(--ink-primary)" }}>
          Explore Anything. Understand Everything.
        </p>
        <p
          className="max-w-2xl text-sm leading-relaxed sm:text-base"
          style={{ color: "var(--ink-muted)" }}
        >
          Step inside deterministic, interconnected 3D environments rendered directly from validated
          World Graph IR schemas. Orbit freely, inspect objects, and travel between worlds through
          live spatial portals.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href={`/explore/${ORIGIN_WORLD_ID}`}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Enter The Origin World
            <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/api/health"
            className="inline-flex items-center rounded-xl border px-4 py-3 text-sm font-medium transition-colors hover:opacity-80 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
            style={{
              borderColor: "var(--border-subtle)",
              color: "var(--ink-primary)",
            }}
          >
            System Health
          </Link>
        </div>
      </header>

      <section aria-label="Available demonstration worlds" className="grid gap-4 md:grid-cols-3">
        {REALM_PREVIEW.map((entry) => {
          const world = DEMO_WORLD_GRAPH.worlds.find((candidate) => candidate.id === entry.id);
          if (!world) return null;

          return (
            <Link
              key={world.id}
              href={`/explore/${world.id}`}
              className="group flex flex-col justify-between rounded-2xl border p-5 transition-colors hover:border-sky-400/60 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
              style={{
                backgroundColor: "var(--surface-card)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[10px] font-semibold tracking-[0.18em] uppercase"
                    style={{ color: entry.accent }}
                  >
                    {entry.kicker}
                  </span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: entry.accent }}
                    aria-hidden="true"
                  />
                </div>
                <h2 className="mt-3 text-base font-semibold">{world.title}</h2>
                <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--ink-muted)" }}>
                  {world.summary}
                </p>
              </div>
              <p className="mt-4 text-xs font-medium" style={{ color: "var(--accent)" }}>
                Launch realm <span aria-hidden="true">↗</span>
              </p>
            </Link>
          );
        })}
      </section>

      <footer
        className="flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-xs"
        style={{
          borderColor: "var(--border-subtle)",
          color: "var(--ink-muted)",
        }}
      >
        <span>Step 3A: Deterministic World Graph IR &amp; Interactive 3D Engine</span>
        <span>AI generation &amp; Supabase persistence planned for subsequent phases.</span>
      </footer>
    </main>
  );
}
