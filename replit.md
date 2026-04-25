# Workspace

## Overview

This pnpm workspace is a monorepo utilizing TypeScript to develop a comprehensive Reliability Analysis Suite. The suite provides tools for various stages of the Design for Reliability (DfR) lifecycle, including product planning, design and development, verification and validation, and field deployment. It features a React-based frontend, an Express API server, a Python compute engine for specialized statistical tasks, and an AI-powered assistant called ReliAgent. The project aims to empower engineers with advanced reliability analysis capabilities, streamlining workflows and providing intelligent insights.

## User Preferences

- I want iterative development.
- I prefer clear, concise explanations.
- Ask before making major architectural changes.
- Ensure all changes are well-tested.
- Focus on delivering functional features quickly.
- I value clean and maintainable code.
- Provide regular updates on progress.

## System Architecture

The project is structured as a pnpm workspace monorepo, with distinct packages for deployable applications (`artifacts/`) and shared libraries (`lib/`). TypeScript is used throughout, with composite projects configured for efficient type-checking across the monorepo.

**Core Technologies:**
- **Node.js**: v24
- **TypeScript**: v5.9
- **Package Manager**: pnpm
- **API Framework**: Express 5
- **Database**: PostgreSQL with Drizzle ORM
- **Validation**: Zod (v4) and `drizzle-zod`
- **API Codegen**: Orval (from OpenAPI spec)
- **Build Tool**: esbuild (for CJS bundles)

**Monorepo Structure:**
- `artifacts/`: Contains deployable applications like `api-server`, `py-engine`, and `reliability-suite`.
- `lib/`: Houses shared libraries including `api-spec`, `api-client-react`, `api-zod`, and `db`.
- `scripts/`: Contains utility scripts for various tasks.

**Applications:**
- **`artifacts/py-engine`**: A FastAPI service for Python-powered statistical computations, leveraging `pylife` for tasks like Weibull MLE and S-N curve fitting.
- **`artifacts/api-server`**: An Express 5 API server providing CRUD operations for various reliability entities (projects, life-data, RBD, FMEA, FRACAS, S-N analysis) and integrating with the Python engine for advanced calculations. It also handles the backend for the ReliAgent.
- **`artifacts/reliability-suite`**: A React + Vite single-page application serving as the frontend for the Reliability Analysis Suite. It features a dark-mode professional interface, Wouter for routing, Recharts for data visualization, and consumes generated API client hooks. Tools are organized by DfR lifecycle phase (Planning, Design, V&V, Production Screening, Field). Calculator coverage spans the ASQ CRE Body of Knowledge: RBD, FMEA, FTA, Stress-Strength, S-N Curve, HALT, MEOST, ALT (5 models — Arrhenius, Inverse Power Law, Coffin-Manson, Peck, Eyring), Risk Matrix, Reliability Growth, Life Data Analysis, Reliability Demo, Test Planner, Reliability Prediction, Maintainability, Production Screening Planner, FRACAS, Reliability Allocation, Monte Carlo, Derating, Tolerance Analysis, Sample Size, Burn-in Optimizer, Warranty MCF, and RCM. Each tool integrates with the project report via `ToolArtifactToolbar` (save/load) and `ToolArtifactSummary` cards in `project-report.tsx`.

**ReliAgent - AI Orchestrator:**
- **Architecture**: Employs an orchestrator pattern where a single AI orchestrator manages interactions with internal specialist sub-agents (`discovery`, `analysis`, `resolution`) and project-specific domain experts (e.g., `Motor`, `Pump`).
- **Interaction Model**: User interacts with a single entry point, and the orchestrator intelligently routes queries. The frontend displays agent attribution via colored badges.
- **Knowledge Base**: Utilizes a document knowledge base stored in `knowledge_docs` and `knowledge_wiki_pages` tables. Documents (PDF/DOCX/TXT) are uploaded, and their content is compiled into structured wiki pages by an AI model (Claude) for improved context.
- **Memory Model**: Conversation-scoped memory, with message history stored per conversation. Project context is dynamically fetched and injected for each request.
- **Customizable Skills**: Specialist skill definitions are stored in the `agent_configs` table, allowing for dynamic and editable agent behaviors.
- **UI/UX**: Replit-style chat interface with features like conversation list overlay, auto-titling, smart scroll, and quick-start chips.
- **Communication Protocol**: Uses Server-Sent Events (SSE) for real-time streaming of AI responses, status updates, and title updates.

**Database Layer:**
- `lib/db` uses Drizzle ORM with PostgreSQL, defining schema models and providing a Drizzle client. Migrations are handled by Replit in production.

**API Specification and Client Generation:**
- `lib/api-spec` manages the OpenAPI 3.1 spec and Orval configuration. It generates:
    - React Query hooks (`lib/api-client-react`).
    - Zod schemas (`lib/api-zod`) for API validation.

**UI/UX Decisions:**
- **Reliability Suite**: Designed as a professional engineering application with a dark-mode theme. It organizes tools by DfR lifecycle phase, providing a clear roadmap for users. Specific UI components like `SodSlider` for FMEA and Recharts for various plots are used for interactive data visualization.
- **ReliAgent**: Features a responsive chat panel with conversation management, intelligent scrolling, and visual cues for agent attribution.

## External Dependencies

- **PostgreSQL**: Primary database for the application.
- **Claude (via Replit AI proxy)**: AI model for the ReliAgent orchestrator, document compilation, and specialist agent functions.
- **pylife**: Python library used by `py-engine` for advanced statistical computations in reliability engineering.
- **FastAPI**: Python web framework for the `py-engine`.
- **uvicorn**: ASGI server for running FastAPI.
- **scipy**: Python library for scientific computing, used in `py-engine` for statistical functions.
- **numpy**: Python library for numerical operations.
- **pandas**: Python library for data manipulation.
- **React**: Frontend library for `reliability-suite`.
- **Vite**: Build tool for the React frontend.
- **Wouter**: Routing library for the React frontend.
- **Recharts**: Charting library for data visualization in the frontend.
- **Multer**: Node.js middleware for handling multipart/form-data, used for document uploads.