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

## ReliAgent — AI Orchestrator Architecture

ReliAgent is a single-entry-point AI reliability engineering assistant. The engineer talks to ONE primary orchestrator — which internally consults specialist sub-agents and project-specific domain experts. Modeled after Replit's agent UX: user never routes themselves.

### Architecture

**Orchestrator Pattern (single Claude call):**
- Engineer sends message → Orchestrator prompt includes ALL specialist knowledge + project context
- Response starts with `<agents>discovery,analysis,domain:Motor</agents>` tag parsed by frontend
- Frontend strips the tag, shows agent attribution as colored badge pills, renders markdown body
- `agentType: "orchestrator"` for all new conversations

**Internal Specialists (handled by orchestrator prompt):**
- `discovery` — Identifies failure modes: FMEA coverage gaps, systemic FRACAS patterns, unmitigated S≥8 risks
- `analysis` — Quantifies: Weibull β/η, RBD system reliability, physics-of-failure, B10 life vs. target
- `resolution` — Removes: corrective actions, verification tests, closure tracking

**Project-Specific Domain Experts:**
- `getProjectSystems()` in `project-context.ts` extracts unique systems from FRACAS + FMEA components
- Orchestrator prompt includes these as domain experts (e.g., `domain:Motor`, `domain:Pump`)
- Auto-adapts per project — Cessna project gets Engine/Avionics experts, Washing Machine gets Motor/Pump experts

**Replit-Style Chat UX:**
- Panel opens directly to most recent conversation (no agent picker)
- Only the LAST exchange is fully expanded; earlier exchanges collapse to preview + expand button
- `≡` button slides in conversation list overlay; conversation title is click-to-edit
- Conversation auto-titled from first 60 chars of first user message
- `title_update` SSE event updates title in real-time after first message
- Quick-start chips in empty state: "What are my top risks?", "Interpret the Weibull β", etc.
- **Smart scroll**: auto-scrolls only when user is within 120px of the bottom (`isNearBottomRef`); if user scrolls up to read during streaming, scrolling stops and a "New content below" pill button appears — clicking it jumps back to the bottom and resumes following

**SSE Event Protocol:**
```
{type: "status", text: "Analyzing your question…"}  — shown while waiting
{type: "content", text: "..."}                       — streaming tokens (includes <agents> tag)
{type: "title_update", title: "..."}                 — fires after first message
{type: "done"}                                       — stream complete
{type: "error", message: "..."}                      — error fallback
```

**Agent Skills (DB-backed, editable):**
- Specialist skill definitions (Discovery/Analysis/Resolution mission text) stored in `agent_configs` table
- Seeded with defaults on first access; editable from Settings → AI Prompts tab
- `buildOrchestratorSystemPrompt()` accepts `SpecialistConfig[]` — reads from DB each request
- `GET /api/agent-configs`, `PUT /api/agent-configs/:type`, `POST /api/agent-configs/reset`

**Document Knowledge Base (Wiki Pattern — Karpathy-style):**
- `knowledge_docs` table: global docs (projectId=null) apply to all agents/projects; project docs (projectId=N) scoped to that project
- `knowledge_wiki_pages` table: compiled pages derived from docs (id, projectId, sourceDocId, slug, title, content markdown, tags, createdAt, updatedAt)
- Upload flow: `POST /api/knowledge-docs/upload` — multer multipart (PDF/DOCX/TXT, max 25 MB) → text extraction → insert doc with `compilationStatus:"pending"` → **immediately triggers async background compilation via Claude**
- Compilation: `runCompilation(docId)` calls `claude-sonnet-4-6` with extracted text → Claude returns JSON `{pages:[{title,slug,content,tags}]}` → deletes old wiki pages for doc → inserts fresh pages → updates `compilationStatus:"compiled"` + `wikiPageCount`
- Manual recompile: `POST /api/knowledge-docs/:id/compile` — re-triggers background compilation (for failed or pending docs)
- `compilationStatus` lifecycle: `pending` → `compiling` → `compiled` | `failed`
- ReliAgent context: fetches compiled wiki pages (structured, dense) instead of raw text; falls back to raw text for docs still in `pending` state
- Wiki pages in system prompt: `## Knowledge Base` block with title, tags, and markdown content per page — much higher signal:noise than raw text dumps
- Toggle `isActive` to include/exclude docs from context; delete doc also removes its wiki pages
- Project detail shows: compilation status badges on each doc, recompile button (wand icon) for failed/pending, Knowledge Wiki card listing all compiled pages with expandable content and tag chips
- Polling: frontend polls every 3s while any doc is `compiling` or `pending`, then fetches wiki pages once all are settled
- `GET /api/knowledge-wiki?projectId=` — list wiki pages (global + project)
- `DELETE /api/knowledge-wiki/by-doc/:docId` — remove all pages for a doc (used internally by delete flow)
- `GET /api/knowledge-docs?projectId=` — list docs without extractedText (includes new compilationStatus/wikiPageCount fields)
- `PATCH /api/knowledge-docs/:id` — update title/isActive
- `DELETE /api/knowledge-docs/:id` — cascade deletes wiki pages then doc

**Memory Model:**
- Conversation-scoped only — message history stored per conversation in `messages` table
- No cross-conversation memory — each new conversation starts fresh
- Project context (FMEA/FRACAS/Weibull/RBD) re-fetched from DB and injected on every request
- `GET /api/anthropic/stats` — total conversations + messages + by-project breakdown
- `DELETE /api/anthropic/conversations` — bulk-clear (optional `?projectId=` param)

### Key Files
- `artifacts/api-server/src/routes/anthropic/index.ts` — Router: CRUD + PATCH title + SSE + stats + bulk-clear
- `artifacts/api-server/src/routes/anthropic/agent-prompts.ts` — `buildOrchestratorSystemPrompt(context, systems, configs)` reads dynamic skill text from DB
- `artifacts/api-server/src/routes/anthropic/project-context.ts` — `buildProjectContext()` (markdown tables), `getProjectSystems()` (unique systems for domain experts)
- `artifacts/api-server/src/routes/agent-configs.ts` — CRUD for editable specialist skill definitions
- `lib/db/src/schema/agent_configs.ts` — `agentConfigsTable` + `DEFAULT_AGENT_CONFIGS` seed
- `artifacts/reliability-suite/src/components/relii-agent-panel.tsx` — Full panel: orchestrator chat, exchange collapsing, conversation list overlay, agent badge parsing

### API Endpoints
- `GET /api/anthropic/conversations?projectId=` — list (newest first)
- `POST /api/anthropic/conversations` — create `{title, projectId, agentType:"orchestrator"}`
- `GET /api/anthropic/conversations/:id` — get with messages
- `PATCH /api/anthropic/conversations/:id` — update title
- `DELETE /api/anthropic/conversations/:id` — delete one
- `DELETE /api/anthropic/conversations?projectId=` — bulk-clear (all or per project)
- `GET /api/anthropic/stats` — `{totalConversations, totalMessages, byProject}`
- `POST /api/anthropic/conversations/:id/messages` — SSE stream (saves user msg → streams Claude → saves assistant msg)
- `GET /api/agent-configs` — list all specialist configs (auto-seeds defaults if empty)
- `PUT /api/agent-configs/:type` — update missionText / isActive for discovery|analysis|resolution
- `POST /api/agent-configs/reset` — reset all to factory defaults

### Integration
- `import { anthropic } from "@workspace/integrations-anthropic-ai"` — Replit AI proxy, no user API key needed
- Model: `claude-sonnet-4-6`, max_tokens: 8192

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
