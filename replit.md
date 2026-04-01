# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   └── api-server/         # Express API server
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts (single workspace package)
│   └── src/                # Individual .ts scripts, run via `pnpm --filter @workspace/scripts run <script>`
├── pnpm-workspace.yaml     # pnpm workspace (artifacts/*, lib/*, lib/integrations/*, scripts)
├── tsconfig.base.json      # Shared TS options (composite, bundler resolution, es2022)
├── tsconfig.json           # Root TS project references
└── package.json            # Root package with hoisted devDeps
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/py-engine` (Python Compute Engine)

FastAPI service providing Python-powered statistical computations using pylife (Bosch Research).

- Runs on port 8000 (env var `PORT`; API server calls via `PY_ENGINE_URL` defaulting to `http://localhost:8000`)
- Entry: `main.py` — uvicorn startup
- Endpoints:
  - `GET /health` — liveness check
  - `POST /compute/weibull-mle` — MLE Weibull fitting with censored-data support (scipy)
  - `POST /compute/sn-curve` — Wöhler S-N curve fitting (pylife `MaxLikeFull`)
  - `POST /compute/failure-probability` — load-strength failure probability (pylife `FailureProbability`)
- Key deps: `pylife==2.2.1`, `fastapi`, `uvicorn`, `scipy`, `numpy`, `pandas`

### `artifacts/reliability-suite` (`@workspace/reliability-suite`)

React + Vite frontend for the Reliability Analysis Suite (dark-mode, professional engineering app).

- Routing: Wouter, all routes declared in `src/App.tsx`
- Pages: `src/pages/` — dashboard, projects, life-data, life-data-detail, rbd, rbd-detail, fmea, fmea-detail, fracas, sn-analysis, sn-analysis-detail
- Layout: `src/components/layout.tsx` — sidebar + top bar shell wrapping all pages
- Hooks: `src/hooks/` — thin wrappers around generated API client hooks + custom hooks for S-N analysis (`use-sn-analysis.ts`)
- Data fetching: `@workspace/api-client-react` (generated React Query hooks) + custom fetch hooks for S-N
- Charts: Recharts (reliability curves, probability plots, scatter, Wöhler S-N log-log)

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server for the Reliability Analysis Suite. Routes live in `src/routes/`.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — mounts CORS, JSON/urlencoded parsing, routes at `/api`
- Routes: `src/routes/index.ts` mounts all sub-routers:
  - `health.ts` — `GET /api/health`
  - `projects.ts` — CRUD for projects with counts
  - `life-data.ts` — CRUD + `POST /api/life-data/:id/compute` (Weibull/Exp/Lognormal/Normal fitting)
  - `rbd.ts` — CRUD + `POST /api/rbd/:id/compute` (system reliability, Birnbaum importance)
  - `fmea.ts` — CRUD for studies and failure modes (RPN computed server-side)
  - `fracas.ts` — CRUD for failure reports with lifecycle status
  - `dashboard.ts` — `GET /api/dashboard/summary` (KPI metrics + recent activity)
  - `sn-analysis.ts` — CRUD + `POST /api/sn-analysis/:id/compute` (pylife MaxLikeFull Wöhler fitting)
- Math library: `src/lib/reliability-math.ts` — Weibull/Exp/Lognormal/Normal fitting (MLE + RRX)
- Python integration: `pyWeibullMle()` helper in `life-data.ts` — calls py-engine for Weibull MLE, falls back to TypeScript
- Depends on: `@workspace/db`, `@workspace/api-zod`
### `artifacts/reliability-suite` (ReliaSuite Web App)

React + Vite SPA. Tools organized by DfR lifecycle phase:
- **Product Planning**: Life Data Analysis (Weibull), RBD, Maintainability
- **Design & Development**: FMEA, FTA, Stress-Strength, S-N Curve, HALT, Reliability Prediction (Parts Count / MIL-HDBK-217 style)
- **Verification & Validation**: MEOST, ALT — Arrhenius, Risk Matrix, Reliability Growth (Crow-AMSAA), Reliability Demo (Test Time / Binomial / SPRT)
- **Field & Deployment**: FRACAS, Training hub (Process Map, Courses, ASQ CRE prep, Practice Questions)

Phase banners in `dfr-dd-banner.tsx`; sidebar in `layout.tsx`.
HALT and MEOST are client-side only tools (no DB backend).
Calc tools (Reliability Growth, Prediction, Demo) use server-side endpoints in `calc.ts`.

**Project Detail Page** (`/projects/:id`) shows a 4-phase DfR Lifecycle Roadmap at the top — every tool listed in its phase step with direct links, so an engineer can follow the full washing machine reliability workflow.

**calc.ts endpoints** (all under `/api/calc/`):
- `POST /calc/fta` — FTA top event probability + Birnbaum importance
- `POST /calc/alt` — Arrhenius OR Inverse Power Law (IPL) acceleration factor + projected life with 90% chi-squared MTBF confidence bounds + curve points for chart
- `POST /calc/stress-strength` — Normal/Lognormal interference relief probability + distribution points for Recharts AreaChart
- `POST /calc/maintainability` — System MTBF, MTTR, inherent availability + per-component contribution %  + availability % details
- `POST /calc/reliability-growth` — Crow-AMSAA MLE (β, λ, MTBF instantaneous, projection to goal)
- `GET /calc/reliability-prediction/categories` — Part categories + env/quality factor tables
- `POST /calc/reliability-prediction` — Parts count MTBF prediction (MIL-HDBK-217 style)
- `POST /calc/reliability-demo` — Test planning: time-terminated (χ²), binomial sample size, sequential SPRT boundaries

## ReliAgent — AI Multi-Agent System

ReliAgent is an embedded AI reliability engineering assistant using Claude (Anthropic) via Replit AI Integrations. It appears as a floating "ReliAgent" button on the project detail page and opens a slide-out panel.

### Architecture
- **Three Mission Agents** (not tool-centric):
  - `discovery` (amber) — 01 Identifying Failure Modes: surfaces FMEA coverage gaps, systemic FRACAS patterns
  - `analysis` (blue) — 02 Understanding Failure Modes: Weibull interpretation, RBD reliability, ALT adequacy
  - `resolution` (emerald) — 03 Removing Failure Modes: corrective action plans, verification tests, closure tracking
- **SSE Streaming**: `anthropic.messages.stream()` → `data: {content}` → `data: {done:true}` via `fetch` + `ReadableStream` (NOT EventSource)
- **Project Context**: `project-context.ts` builds a rich markdown context from DB (FMEA, FRACAS, life data, RBD) injected into system prompt
- **Conversation DB**: `conversations` + `messages` tables with `agentType` and `projectId` columns

### Key Files
- `artifacts/api-server/src/routes/anthropic/index.ts` — Express router (conversations CRUD + SSE message endpoint)
- `artifacts/api-server/src/routes/anthropic/agent-prompts.ts` — System prompts for 3 agents with escalation triggers
- `artifacts/api-server/src/routes/anthropic/project-context.ts` — DB context builder (markdown tables for FMEA/FRACAS/life data/RBD)
- `artifacts/reliability-suite/src/components/relii-agent-panel.tsx` — Full panel UI: agent selector, conversation list, SSE chat view
- `lib/db/src/schema/conversations.ts` — conversations table (id, title, agentType, projectId, timestamps)
- `lib/db/src/schema/messages.ts` — messages table (id, conversationId, role, content, createdAt)

### API Endpoints
- `GET /api/anthropic/conversations?projectId=` — list conversations
- `POST /api/anthropic/conversations` — create (title, agentType, projectId)
- `GET /api/anthropic/conversations/:id` — get with messages
- `DELETE /api/anthropic/conversations/:id` — delete
- `POST /api/anthropic/conversations/:id/messages` — SSE streaming (user content → Claude → streamed tokens)

### Integrations
- Uses `@workspace/integrations-anthropic-ai` — `import { anthropic } from "@workspace/integrations-anthropic-ai"`
- No API key needed — billed to Replit credits via AI_INTEGRATIONS_ANTHROPIC_BASE_URL + AI_INTEGRATIONS_ANTHROPIC_API_KEY
- Model: `claude-sonnet-4-6`

**Key UI improvements (latest)**:
- **ALT page**: Arrhenius + IPL model selector; Recharts LineChart showing AF-vs-stress curve with test/use reference lines; 90% CI on MTBF; IPL presets (vibration n≈4, voltage n≈9)
- **Stress-Strength page**: Recharts AreaChart with gradients (amber=stress, emerald=strength), dashed interference reference lines, tooltips, washing machine bearing example
- **FMEA detail page**: `SodSlider` range-input component with color gradient (green→amber→red) for S/O/D in Add/Edit dialogs; live RPN preview; color-coded S/O/D badges in worksheet table; delete button per row
- **Maintainability page**: Recharts BarChart (3-tab: Failure Contribution % / MTBF yr / Availability %) + component detail table; 5 washing machine parts pre-loaded

- `pnpm --filter @workspace/api-server run dev` — run the dev server
- `pnpm --filter @workspace/api-server run build` — production esbuild bundle (`dist/index.cjs`)
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
