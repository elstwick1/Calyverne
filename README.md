# CALYVERNE Production OS

CALYVERNE is an owned production management and orchestration layer for original Media & IP. This prototype takes the pilot **THE LAST LIGHTKEEPER — Episode 1 “The Lantern That Remembered”** from shot planning through asset lineage, provider routing, QA, human gates, release packaging, and audience experiments.

It is intentionally more than a marketing page: the application has a persistent relational database, tRPC procedures, seed data, CRUD operations, and server-side transition validation. It does not claim that a finished video exists.

## Run locally

```bash
pnpm install
pnpm db:migrate
pnpm dev
```

Useful commands:

```bash
pnpm check       # TypeScript validation
pnpm test        # Vitest suite
pnpm build       # Vite frontend + Express bundle
pnpm start       # Serve production build
pnpm db:push     # Generate/apply Drizzle migration after intentional schema changes
```

The Webdev runtime uses port `3000` by default and exposes an unauthenticated `/api/health` readiness endpoint. The managed database connection is supplied at runtime; never commit `.env`, API keys, cookies, private contracts, or provider credentials.

## Core architecture

- **Frontend:** React + TypeScript, Wouter, Tailwind v4, Lucide, tRPC React Query.
- **Control plane:** Express + tRPC. Production operations live in `server/db.ts` and `server/routers.ts`.
- **Persistence:** Drizzle ORM over managed MySQL. Metadata and workflow state live in the database; media blobs do not.
- **Provider layer:** `providerRegistry` stores capability/access/pricing/rights posture, while `generationJobs` stores auditable requests and retries. `mock-studio` is a deterministic fixture adapter only.
- **Assembly boundary:** ordered shot records form a provider/editor-independent manifest. FFmpeg/render workers are not connected in this prototype, so assembly is represented as a reproducible plan and remains blocked.
- **Human review:** QA decisions, rights records, approvals, and release package gates are explicit rows. No auto-publish path exists.

## Data model

The schema in `drizzle/schema.ts` includes:

- `projects`, `episodes`, `sequences`, `shots` — project hierarchy and shot-first production contract.
- `assets` — versioned canon references, source/provider/model fields, prompt hash, storage key, provenance and rights state.
- `generationJobs`, `providerRegistry` — adapter metadata, deterministic job records, demo flags, errors and timestamps.
- `qaReviews`, `rightsRecords`, `approvals` — evidence-backed technical/creative checks and human gates.
- `releasePackages`, `audiencePosts` — release checklist/disclosure posture and post-release experiment tracking.

Pilot seed content includes Lumenfall (a city powered by surrendered memories), Mira, Orin, Nox, the future-memory lantern, one sequence, eight shots, canon/reference assets, providers, QA, rights, approvals, release checklist, and an audience hypothesis.

## State and validation

Shot transitions are validated server-side in `updateShotStatus`; invalid transitions return an actionable error and never silently skip a failed, blocked, rejected, or rights-hold state. tRPC inputs use Zod validation for CRUD and review operations. Deleting a project or episode cascades through its owned production records; asset and shot deletion is surfaced as an explicit UI action.

The UI shows mutation errors through toast feedback, keeps rejected/failed work visible, and invalidates the snapshot query after writes. Database writes are not retried when connection loss could make their outcome ambiguous. Read operations may retry through the starter's connection wrapper.

## Rp0-first and demo boundaries

- `mock-studio` creates queue rows only. It does not call an image/video/voice/audio provider, spend credits, return media, or establish rights.
- External providers are intentionally marked `not_connected`, `unknown`, or `unverified` until access, terms, quota, retention, and commercial use are checked at the moment of integration.
- No paid API, subscription, credit, domain, publishing integration, or paid resource is configured.
- Release remains locked until a human reviews creative quality, continuity, rights/provenance, captions, credits, disclosure, and the final master.
- Analytics fields remain blank until an approved release exists. No platform metrics are fabricated.

See `requirements.md` for the product contract and `architecture.md` for the editorial-cinematic design system and technical decisions.
