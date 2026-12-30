export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-16">
      <header className="space-y-3">
        <p
          className="text-xs font-semibold tracking-[0.22em] uppercase"
          style={{ color: "var(--accent)" }}
        >
          Foundation Phase
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">REALITY ENGINE</h1>
        <p className="max-w-2xl text-base leading-relaxed" style={{ color: "var(--ink-muted)" }}>
          Core schemas, deterministic world generation contracts, in-memory persistence, and
          environment validation are initialized. The interactive 3D world renderer starts in the
          next phase.
        </p>
      </header>

      <section aria-label="Foundation status" className="grid gap-4 sm:grid-cols-2">
        <article
          className="rounded-xl border p-5"
          style={{
            backgroundColor: "var(--surface-card)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <h2 className="text-sm font-semibold">Core Schemas</h2>
          <p className="mt-1.5 text-sm" style={{ color: "var(--ink-muted)" }}>
            Zod v4 contracts for WorldEntity, WorldSpec, PortalEdge, WorldGraph, and GenerationJob.
          </p>
        </article>

        <article
          className="rounded-xl border p-5"
          style={{
            backgroundColor: "var(--surface-card)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <h2 className="text-sm font-semibold">Service Boundaries</h2>
          <p className="mt-1.5 text-sm" style={{ color: "var(--ink-muted)" }}>
            WorldGenerator (MockGenerator) and WorldRepository (InMemoryWorldRepository) isolated
            from React and browser APIs.
          </p>
        </article>
      </section>

      <footer className="text-xs" style={{ color: "var(--ink-muted)" }}>
        Health endpoint:{" "}
        <a
          href="/api/health"
          className="underline underline-offset-4"
          style={{ color: "var(--accent)" }}
        >
          /api/health
        </a>
      </footer>
    </main>
  );
}
