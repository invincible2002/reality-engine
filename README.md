# REALITY ENGINE

**Explore Anything. Understand Everything.**

REALITY ENGINE is an interactive 3D exploration platform prototype built with Next.js, Three.js, React Three Fiber, and a validated World Graph IR. It lets visitors browse scientific and educational questions, preview how concepts are structured into spatial worlds using a deterministic offline planner, and step directly inside interconnected 3D environments with pointer inspection and portal navigation.

## Prototype Status

> **Offline Deterministic Prototype:** World generation in this release runs entirely locally through curated domain blueprints and deterministic compilation (`POST /api/worlds/generate`). Live external AI generation (Gemini/OpenAI/Anthropic), authentication, and Supabase database persistence are **not** connected in this version. Scientific and astronomical visualizations are illustrative models and labeled transparently.

## Features

- **Landing Experience (`/`)** — Sticky navigation, interactive Three.js orbital centerpiece (with reduced-motion support and SVG fallback), six clickable discovery example prompts, featured live world previews, three-step product overview, and prototype transparency notes.
- **Discovery Hub (`/explore`)** — Validated natural-language prompt input, five-stage deterministic generation preview flow with cancel/edit controls, honest refusal feedback for unsupported topics, six scientific category cards, and curated featured discoveries.
- **Interactive 3D Explorer (`/explore/[worldId]`)** — Full-viewport WebGL rendering powered by React Three Fiber and Drei:
  - **The Origin World** (`/explore/origin-world`) — Central nexus connecting macro and micro realms via live spatial portals.
  - **Cosmic World** (`/explore/cosmic-world`) — Illustrative planetary system with central star, ringed giant, and orbital paths.
  - **Micro World** (`/explore/micro-world`) — Illustrative cellular environment with translucent membrane, organelles, and molecular helix.
  - **Session-Generated Demo Worlds** — Launch compiled worlds directly from `/explore` across six offline categories (_Universe & Astronomy_, _Human Biology_, _Physics & Matter_, _Earth & Geology_, _Technology & Computing_, and _Nature & Ecology_).
- **Exploration Controls** — Direct 3D raycast object selection, orbit/zoom/pan with drag guard, camera focus (`F`) and reset (`R`), bottom zoom assistance controls, browser Back/Forward history sync, collapsible left World Navigation panel (_Objects_, _Overview_, _Portals_), right Object Inspector with disclosures and relationships, fullscreen toggle, quality selector, WebGL context-loss recovery, and accessible fallback mode.
- **Provider-Independent Planning Engine (`src/core/planning/`)** — Input normalization, extensible `IntentClassifier` and `WorldPlanningService` contracts, strict Zod v4 `SemanticWorldPlan` validation with epistemic status separation, deterministic `DeterministicWorldCompiler`, and `WorldGenerationOrchestrator` with `AbortSignal` support.
- **API Endpoints**
  - `GET /api/health` — Non-sensitive runtime status check.
  - `POST /api/worlds/generate` — Validates prompts and returns structured `intent`, `plan`, and `WorldGraph` JSON without external AI calls or persistence.

## Technology Stack

- **Framework:** Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 6.0.3 (strict mode)
- **Styling:** Tailwind CSS 4.3.5
- **3D Engine:** Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9
- **State & Validation:** Zustand 5.1.1, Zod 4.6.7
- **Testing & Tooling:** Vitest 5.1.2, Testing Library, Playwright 1.66.1, ESLint 9, Prettier 3
- **Package Manager:** `pnpm` (Node.js `>= 22.0.0`)

## Installation

```bash
git clone https://github.com/invincible2002/reality-engine.git
cd reality-engine
pnpm install --frozen-lockfile
```

Optionally copy `.env.example` to `.env.local` for local customization. No API keys or database credentials are required for the current offline prototype:

```bash
cp .env.example .env.local
```

Default runtime configuration:

- `WORLD_GENERATOR_PROVIDER=mock`
- `WORLD_REPOSITORY_PROVIDER=memory`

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

- **Deterministic offline planner only:** No external language models or live research APIs are called. Prompts outside the six supported educational domains return a clear catalog refusal rather than generating unrelated scenes.
- **Session-only generated worlds:** Worlds created from `/explore` are stored in client memory for the current session only. Refreshing a generated `/explore/world-...` URL displays a recovery view linking back to `/explore` and `/explore/origin-world`.
- **Illustrative scientific visuals:** Planetary distances, atomic shells, geological strata, biological chambers, and cellular geometry are simplified conceptual visuals and not exact scientific reconstructions or medical advice.
- **No user accounts or cloud storage:** Authentication, saved libraries, and Supabase integration are deferred to future phases.

## Deployment

This project is configured for **Vercel** with Next.js App Router and `pnpm`:

- **Repository:** `https://github.com/invincible2002/reality-engine` (public, branch `main`)
- **Framework Preset:** Next.js
- **Root Directory:** `.`
- **Install Command:** `pnpm install --frozen-lockfile`
- **Build Command:** `pnpm build`
- **Required Environment Variables:** None for the offline prototype (defaults safely to `mock` generator and `memory` repository).

## License

All rights reserved by the repository owner unless a separate license file is added later.
