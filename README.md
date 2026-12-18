# CALYVERNE Production OS
## Independent Media & Intellectual Property Venture

**Brand decision:** CALYVERNE  
**Market:** Global + Indonesia  
**Operating principle:** Rp0-first; no paid services, credits, domains, registrations, or publishing spend without explicit approval.

CALYVERNE is an independent media and original-IP venture built to develop, produce, own or properly license, distribute, and monetize distinctive stories and creative worlds across formats. This repository contains both the venture operating system and the owned production management/orchestration application.

It is intended to become a scalable media/IP company—not merely a YouTube channel, an AI-content farm, or a production studio for hire.

## Production OS application

The full-stack application takes the pilot **THE LAST LIGHTKEEPER — Episode 1 “The Lantern That Remembered”** from shot planning through asset lineage, provider routing, QA, human gates, release packaging, and audience experiments.

It is intentionally more than a marketing page: the application has a persistent relational database, tRPC procedures, seed data, CRUD operations, and server-side transition validation. It does not claim that a finished video exists.

### Run locally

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
pnpm worker:types # Generate Cloudflare binding types from wrangler.toml
pnpm worker:check # Type-check the Cloudflare Worker path
pnpm worker:migrate:local # Apply D1 migrations to Wrangler's local database only
pnpm worker:dev   # Run local Worker development server
pnpm worker:build # Wrangler bundle/dry-run only; does not deploy
```

The Webdev runtime uses port `3000` by default and exposes an unauthenticated `/api/health` readiness endpoint. The managed database connection is supplied at runtime; never commit `.env`, API keys, cookies, private contracts, or provider credentials.

### Core architecture

- **Frontend:** React + TypeScript, Wouter, Tailwind v4, Lucide, tRPC React Query.
- **Control plane:** Express + tRPC. Production operations live in `server/db.ts` and `server/routers.ts`.
- **Persistence:** Drizzle ORM over managed MySQL. Metadata and workflow state live in the database; media blobs do not.
- **Provider layer:** `providerRegistry` stores capability/access/pricing/rights posture, while `generationJobs` stores auditable requests, modes (`mock`, `manual`, `live`), and idempotent retries. Provider-neutral contracts live in `server/providerAdapters.ts` and `shared/production-contract.ts`; `mock-studio` is a deterministic fixture adapter only.
- **Assembly boundary:** ordered shot records form a provider/editor-independent manifest. FFmpeg/render workers are not connected in this prototype, so assembly is represented as a reproducible plan and remains blocked.
- **Security and human review:** Production snapshot reads and mutations are protected by the server-side authenticated tRPC boundary. QA decisions, rights records, approvals, and release package gates are explicit rows. No auto-publish path exists.

### Selected target stack — Worker foundation (local/non-production)

The venture's selected target is Cloudflare Workers + D1 + R2 + Cloudflare Workflows, Clerk for server-verified identity and workspace/project RBAC, and LangGraph + LangChain for the policy/tool workflow. A separate implementation slice now exists under `worker/` with D1 migrations in `migrations/d1/`, and R2/Workflow bindings in `wrangler.toml`. The Worker verifies Clerk session JWTs server-side, fails closed without the pinned JWT key/authorized-party allowlist, applies workspace/project roles, validates manual media intake, and runs a rights-review graph with human approval checkpoints.

**This is not a production migration or deployment.** The new Worker path has been type-checked and its D1 migration was applied only to Wrangler's local database. No Cloudflare account resources, Clerk credentials, domains, billing, provider calls, production writes or deployments are configured. Existing React/Express/MySQL remains the current application/data path; no dual writes or production D1 cutover has occurred. See [docs/36 — Target Stack Compliance & Gap Closure](docs/36-target-stack-compliance-and-gap-closure.md) for evidence, rollback and remaining blockers.

```bash
pnpm worker:types
pnpm worker:check
pnpm worker:migrate:local
pnpm worker:dev
```

Do not use `wrangler deploy` or `--remote` migrations until the owner has verified free-tier eligibility, account resources, backup/restore and explicit cutover approval. Do not commit `.dev.vars` or secret keys.

### Data model

The schema in `drizzle/schema.ts` includes:

- `projects`, `episodes`, `sequences`, `shots` — project hierarchy and shot-first production contract.
- `assets` — versioned canon references, source/provider/model fields, prompt hash, storage key, provenance and rights state.
- `generationJobs`, `providerRegistry` — adapter metadata, deterministic job records, demo flags, errors and timestamps.
- `qaReviews`, `rightsRecords`, `approvals` — evidence-backed technical/creative checks and human gates.
- `releasePackages`, `audiencePosts` — release checklist/disclosure posture and post-release experiment tracking.

Pilot seed content includes Lumenfall (a city powered by surrendered memories), Mira, Orin, Nox, the future-memory lantern, one sequence, eight shots, canon/reference assets, providers, QA, rights, approvals, release checklist, and an audience hypothesis.

### State and validation

Shot transitions are validated server-side in `updateShotStatus`; invalid transitions return an actionable `BAD_REQUEST` and never silently skip a failed, blocked, rejected, or rights-hold state. tRPC inputs use Zod validation for CRUD and review operations. Deleting a project or episode cascades through its owned production records; asset and shot deletion is surfaced as an explicit UI action.

The UI shows mutation errors through toast feedback, keeps rejected/failed work visible, and invalidates the snapshot query after writes. Database writes are not retried when connection loss could make their outcome ambiguous. Read operations may retry through the starter's connection wrapper.

### Rp0-first and demo boundaries

- `mock-studio` creates queue rows only. It does not call an image/video/voice/audio provider, spend credits, return media, or establish rights.
- External providers are intentionally marked `not_connected`, `unknown`, or `unverified` until access, terms, quota, retention, and commercial use are checked at the moment of integration.
- No paid API, subscription, credit, domain, publishing integration, or paid resource is configured.
- Release remains locked until a human reviews creative quality, continuity, rights/provenance, captions, credits, disclosure, and the final master.
- Analytics fields remain blank until an approved release exists. No platform metrics are fabricated.

The current implementation status and exact verification results are recorded in [docs/36 — Target Stack Compliance & Gap Closure](docs/36-target-stack-compliance-and-gap-closure.md), which supersedes the previous MySQL-only target decision in docs/35 while preserving the safety rule that no production data is moved without an approved backup and cutover. A Genspark-ready handoff, with direct-access limitations stated, is in [docs/37 — Genspark Execution Brief](docs/37-genspark-execution-brief.md).

## Strategic pillars

- Original storytelling and fictional worlds
- Animation and visual narrative
- Documentary and factual storytelling
- Educational media
- Reusable, extensible intellectual property
- Audience and distribution development
- Responsible AI-assisted production with human creative direction and rights controls

## Repository map

- [01 — Venture Strategy](docs/01-venture-strategy.md)
- [02 — Brand Platform](docs/02-brand-platform.md)
- [03 — Business Model](docs/03-business-model.md)
- [04 — Content & IP Strategy](docs/04-content-ip-strategy.md)
- [05 — Copyright & Rights Governance](docs/05-copyright-rights-governance.md)
- [06 — Production Workflow](docs/06-production-workflow.md)
- [07 — Distribution & Growth](docs/07-distribution-growth.md)
- [08 — Execution Roadmap](docs/08-roadmap.md)
- [09 — Risk Register](docs/09-risk-register.md)
- [10 — Legal Status & Disclaimer](docs/10-legal-status-and-disclaimers.md)
- [11 — Reference Site Analysis: LiorPozin.com (inspiration only)](docs/11-reference-site-analysis-liorpozin.md)
- [12 — Website & Digital Presence Blueprint](docs/12-calyverne-website-blueprint.md)
- [13 — Brand Identity & Creative System](docs/13-brand-identity-and-creative-system.md)
- [14 — Instagram Reference Benchmark](docs/14-instagram-reference-benchmark.md)
- [15 — First Original IP Series Bible: The Last Lightkeeper](docs/15-first-original-ip-series-bible.md)
- [16 — Pilot Script & Storyboard](docs/16-pilot-script-and-storyboard.md)
- [17 — Character, World & Asset Production System](docs/17-character-world-asset-production-system.md)
- [18 — Production Technical Stack & Pipeline](docs/18-production-tech-stack-and-pipeline.md)
- [19 — Audience Launch & Content Engine](docs/19-audience-launch-and-content-engine.md)
- [20 — Monetization, IP Value & Partnerships](docs/20-monetization-ip-value-and-partnerships.md)
- [21 — 30-Day Build, Publish & Review Sprint](docs/21-30-day-build-publish-and-review-sprint.md)
- [22 — Platform Policy & AI Disclosure Checklist](docs/22-platform-policy-and-ai-disclosure-checklist.md)
- [23 — Project Management, Data Hygiene & Secret Handling](docs/23-project-management-data-hygiene-and-secret-handling.md)
- [24 — Season Zero Pilot Batch Scripts](docs/24-season-zero-pilot-batch-scripts.md)
- [25 — Visual Asset Briefs & Original Creation Guidance](docs/25-visual-asset-briefs-and-original-generation-guidance.md)
- [26 — Full AI Video Production OS Build Specification](docs/26-full-ai-video-production-os-build-spec.md)
- [27 — Production Bottleneck Audit & Rp0-First Stack](docs/27-production-bottleneck-audit-and-rp0-stack.md)
- [28 — Production OS Full System Blueprint & Implementation Contract](docs/28-production-os-full-system-blueprint.md)
- [29 — Rp0 Provider Audit & Build Stack Decision](docs/29-rp0-provider-audit-and-build-stack-decision.md)
- [30 — Agnes AI Video & Audio Provider Decision](docs/30-agnes-ai-video-and-audio-provider-decision.md)
- [31 — Full-Stack App, API & Provider Integration Contract](docs/31-full-stack-app-api-and-provider-integration-contract.md)
- [32 — Venture Business Strategy & Full Production Workflow](docs/32-venture-business-strategy-and-full-production-workflow.md)
- [33 — Repository Implementation Audit & Genspark Execution Handoff](docs/33-repository-implementation-audit-and-genspark-execution-handoff.md)
- [34 — Primary Execution Update](docs/34-primary-execution-update.md)
- [35 — Live Repository Audit & Gap Closure Record](docs/35-live-repository-audit-and-gap-closure.md)
- [36 — Target Stack Compliance & Gap Closure](docs/36-target-stack-compliance-and-gap-closure.md)
- [37 — Genspark Execution Brief](docs/37-genspark-execution-brief.md)
- [Templates](docs/templates/)

## Current working property

**THE LAST LIGHTKEEPER** is the first original animated micro-series concept in internal development. It is a provisional title and creative prototype—not a legally cleared brand, registered IP, completed production, or approved public launch. The pilot script and season outline are documented; actual art, animatic, finished episode, rights audit, and audience validation remain production tasks.

## Important status

The CALYVERNE name is locked as a brand decision in venture planning. This repository does not represent trademark registration, domain acquisition, formal copyright recordation, legal clearance, or a guarantee that every proposed asset is protectable. No such filings or purchases are authorized by this repository.

The LiorPozin.com reference is used only to analyze broad strategic and UX patterns. CALYVERNE's identity, copy, layout, artwork, and creative expression must be independently developed.

See `requirements.md` for the product contract and `architecture.md` for the editorial-cinematic design system and technical decisions.

## Start here

Read docs 01–05 for strategy and rights. For the first IP, start with docs 15–18, then use docs 19–23 for audience, monetization, execution, policy, and project hygiene. Docs 26–31 define the Production OS architecture, bottlenecks, implementation contract, Rp0 stack decision, Agnes video/audio provider gate, and full-stack app/API/provider integration. Doc32 defines CALYVERNE's venture positioning, business model, customer/audience distinction, complete production workflow and asset scope, operating model, monetization gates, and staged execution. Docs 33–35 document repository audits, execution status and verified gaps. These docs and the application are strategy/build handoffs—not evidence of a deployed app, live API integration, market validation, or revenue. Do not publish until rights, platform policy, quality, and release approval gates pass.
