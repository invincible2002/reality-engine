# REALITY ENGINE

**Explore Anything. Understand Everything.**

REALITY ENGINE is an interactive 3D exploration platform prototype built with Next.js, Three.js, React Three Fiber, and a validated World Graph IR. It lets visitors browse scientific and educational questions, preview how concepts are structured into spatial worlds using a deterministic offline planner, and step directly inside interconnected 3D environments with pointer inspection and portal navigation.

## Prototype Status

> **Offline Deterministic Prototype (Cloud & AI Ready):** By default, world generation runs locally through curated domain blueprints and deterministic compilation (`WORLD_GENERATOR_PROVIDER=mock`, `WORLD_REPOSITORY_PROVIDER=memory`). Server-only adapters for Supabase persistence and Gemini / OpenAI / Anthropic planners are built in and activate only when matching environment variables and credentials are configured. Scientific and astronomical visualizations are illustrative models and labeled transparently.

## Features

- **Landing Experience (`/`)** — Sticky navigation, interactive Three.js orbital centerpiece (with reduced-motion support and SVG fallback), six clickable discovery example prompts, featured live world previews, three-step product overview, and prototype transparency notes.
- **Discovery Hub (`/explore`)** — Validated natural-language prompt input, live SSE progress stream (`POST /api/worlds/generate?stream=1`) with safe cancellation and JSON fallback parsing, honest refusal feedback for unsupported or unsafe prompts, six scientific category cards, and curated featured discoveries.
- **Interactive 3D Explorer (`/explore/[worldId]`)** — Full-viewport WebGL rendering powered by React Three Fiber and Drei:
  - **The Origin World** (`/explore/origin-world`) — Central nexus connecting macro and micro realms via live spatial portals.
  - **Cosmic World** (`/explore/cosmic-world`) — Illustrative planetary system with central star, ringed giant, and orbital paths.
  - **Micro World** (`/explore/micro-world`) — Illustrative cellular environment with translucent membrane, organelles, and molecular helix.
  - **Generated Worlds & Guided Tours** — Launch compiled worlds directly from `/explore` across six offline categories (_Universe & Astronomy_, _Human Biology_, _Physics & Matter_, _Earth & Geology_, _Technology & Computing_, and _Nature & Ecology_) with multi-portal companion worlds (`maxCompanionWorlds`), curved 3D `RelationshipEdges` with animated pulses, and a collapsible `GuidedTourBar` stepping through key entities and objectives.
- **Exploration Controls** — Direct 3D raycast object selection, orbit/zoom/pan with drag guard, camera focus (`F`) and reset (`R`), bottom zoom assistance controls, browser Back/Forward history sync, collapsible left World Navigation panel (_Objects_, _Overview_, _Portals_), right Object Inspector with disclosures and relationships, fullscreen toggle, quality selector, WebGL context-loss recovery (`data-webgl-ready` readiness guard), and accessible fallback mode.
- **Provider-Independent Planning Engine (`src/core/planning/`)** — Input normalization, prompt safety guardrails (`evaluatePromptSafety`), extensible `IntentClassifier` and `WorldPlanningService` contracts, strict Zod v4 `SemanticWorldPlan` validation with epistemic status separation and optional HTTPS-only `citations`, deterministic `DeterministicWorldCompiler`, and `WorldGenerationOrchestrator` with `AbortSignal` support.
- **Server Persistence, AI Adapters & Protection (`src/services/`)**
  - `src/services/persistence/` — `getServerPersistenceStore()` selecting `SupabaseWorldRepository` (PostgREST + Zod validation, migration in `supabase/migrations/0001_reality_engine_init.sql` with RLS policies) when configured, else a bounded process-local `InMemoryWorldRepository` fallback.
  - `src/services/ai/` — `createServerOrchestrator()` switching between `DeterministicDemoPlanner` and server-only `LlmWorldPlanningService` (Gemini Interactions API, OpenAI, Anthropic), plus bounded `SlidingWindowRateLimiter` and `GenerationResultCache` TTL caching.
- **SEO, Security Headers & Telemetry** — Security response headers in `next.config.ts`, `metadataBase` in `src/app/layout.tsx`, dynamic `src/app/opengraph-image.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`, bounded sensitive-key-scrubbing `src/lib/telemetry.ts`, and GitHub Actions CI (`.github/workflows/ci.yml`).
- **API Endpoints**
  - `GET /api/health` — Non-sensitive runtime status check.
  - `GET /api/worlds` — Lists built-in demo worlds and saved world summaries.
  - `GET /api/worlds/[worldId]` — Validates `worldId` and returns `{ graph, plan }` for built-in or persisted worlds.
  - `POST /api/worlds/generate` — Validates prompts, applies safety/rate-limit/cache checks, persists non-fatally, and returns JSON or live Server-Sent Events when `?stream=1` (or `Accept: text/event-stream`) is requested.

## Technology Stack

- **Framework:** Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 6.0.3 (strict mode)
- **Styling:** Tailwind CSS 4.3.5
- **3D Engine:** Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9
- **State & Validation:** Zustand 5.1.1, Zod 4.6.7
- **Testing & Tooling:** Vitest 5.1.2, Testing Library, Playwright 1.66.1, ESLint 9, Prettier 3, GitHub Actions CI
- **Package Manager:** `pnpm` (Node.js `>= 22.0.0`)

## Installation

```bash
git clone https://github.com/invincible2002/reality-engine.git
cd reality-engine
pnpm install --frozen-lockfile
```

Optionally copy `.env.example` to `.env.local` for local customization. No API keys or database credentials are required for the default offline mode:

```bash
cp .env.example .env.local
```

Default runtime configuration:

- `WORLD_GENERATOR_PROVIDER=mock` (set to `gemini`, `openai`, or `anthropic` with `AI_API_KEY` to enable live LLM planning)
- `WORLD_REPOSITORY_PROVIDER=memory` (set to `supabase` with Supabase URL/key and apply `supabase/migrations/0001_reality_engine_init.sql` to enable database persistence)

## Development

```bash
pnpm dev
```

Open `http://localhost:3000` in a WebGL-capable browser.

### Quality & Test Commands

```bash
pnpm typecheck      # next typegen && tsc --noEmit
pnpm lint           # eslint .
pnpm format:check   # prettier --check .
pnpm test           # vitest run
pnpm test:e2e       # playwright test
```

On headless Linux environments without a GPU, run Playwright with system Chrome:

```bash
PLAYWRIGHT_USE_SYSTEM_CHROME=1 pnpm test:e2e
```

## Production Build

```bash
pnpm build
pnpm start
```

## Current Limitations

- **Default offline planner:** Without `AI_API_KEY` and a configured `WORLD_GENERATOR_PROVIDER`, no external language models or live research APIs are called. Prompts outside the six supported educational domains return a clear catalog refusal rather than generating unrelated scenes.
- **Process-local fallback storage:** Without Supabase credentials configured, generated worlds are persisted in server memory (and client Zustand state) rather than a durable cloud database, so they reset on server restart or across serverless instances.
- **Illustrative scientific visuals:** Planetary distances, atomic shells, geological strata, biological chambers, and cellular geometry are simplified conceptual visuals and not exact scientific reconstructions or medical advice. Orbital `RelationshipEdges` currently anchor to static entity `transform.position` coordinates rather than updating per frame for moving electrons.
- **Authentication not yet wired:** User sign-in and account-scoped bookmark APIs are deferred until Supabase Auth is configured.

## Deployment

This project is configured for **Vercel** with Next.js App Router and `pnpm`:

- **Repository:** `https://github.com/invincible2002/reality-engine` (public, branch `main`)
- **Framework Preset:** Next.js
- **Root Directory:** `.`
- **Install Command:** `pnpm install --frozen-lockfile`
- **Build Command:** `pnpm build`
- **Required Environment Variables:** None for default offline mode (safely defaults to `mock` generator and `memory` repository). Optional production variables: `NEXT_PUBLIC_APP_URL`, `WORLD_GENERATOR_PROVIDER` + `AI_API_KEY`, and `WORLD_REPOSITORY_PROVIDER=supabase` + Supabase project credentials.

## License

All rights reserved by the repository owner unless a separate license file is added later.
