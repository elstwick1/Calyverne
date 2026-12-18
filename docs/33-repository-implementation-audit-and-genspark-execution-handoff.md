# 33 — Repository Implementation Audit & Genspark Execution Handoff

**Audit date:** 2026-12-18  
**Repository:** `elstwick1/Calyverne`, default branch `main`  
**Method:** Read-only review of GitHub repository metadata, recursive tree, README, architecture/requirements, package manifest, main UI, tRPC routers, Drizzle schema/DB layer, image-generation helper and visible tests.  
**Limitations:** This is a static repository audit. I did not clone/run the app, execute tests/build, inspect a live deployment, connect providers, or verify account quotas/rights. Findings are based on files currently readable in the repository and should be confirmed by execution.

## 1. Executive finding

The repository is **not empty and not merely a documentation-only concept**. It contains a substantial Manus-generated full-stack application foundation:
- React + TypeScript UI and a CALYVERNE production workbench;
- Express + tRPC server;
- Drizzle relational schema and database operations;
- seeded pilot data and project/episode/shot/asset CRUD;
- generation-job and provider registry records;
- shot status transition validation;
- QA, rights, approval, release-package and audience-post records;
- existing tests and build/test scripts;
- image generation through the Manus/Forge image service, including an image-layer route.

However, the existing app is **a production-management prototype with demo job orchestration—not yet a fully autonomous media-production engine or verified business-ready release system**. README accurately states that video/audio providers and rendering are not connected, mock jobs do not generate media, and release is gated.

## 2. Repository inventory

### Existing application foundation
- `client/src/pages/Home.tsx`: main production dashboard/workbench, with overview, shot board, asset canon, orchestration, QA/release and audience views.
- `server/routers.ts`: tRPC procedures for snapshot and project/episode/shot/asset CRUD, shot status transitions, demo job queue, approvals, QA and audience posts.
- `server/db.ts`: persistent database access and operations.
- `drizzle/schema.ts`: users, projects, episodes, sequences, shots, assets, generation jobs, provider registry, QA, rights, approvals, release and audience records.
- `server/_core/imageGeneration.ts`: image generation through configured Manus/Forge ImageService; it is not a direct Cloudflare Workers AI/FLUX adapter.
- Existing image generation and auth/database tests; scripts for `pnpm check`, `pnpm test`, `pnpm build`, migrations and local run.

### Existing documentation
Docs 01–33 cover venture, IP, workflow, stack, provider audit, app/API contract, business strategy and this gap audit/handoff. Documentation is richer than the actual integrated runtime today.

## 3. Verified / visible capabilities vs missing proof

| Area | Repository evidence | Audit status |
|---|---|---|
| Premium production dashboard | React UI and dashboard pages present | Implemented in repo; runtime UX not tested |
| Persistent project/episode/shot/asset records | Drizzle schema and CRUD procedures | Implemented in repo; DB runtime not tested |
| Seed pilot content | README/schema/DB seed description | Seed exists in code; verify runtime |
| Shot state validation | server-side updateShotStatus and tests described | Implemented in repo; test suite not run here |
| Demo generation queue | mock-studio/createDemoJob | Implemented; **does not generate media** |
| Provider registry | DB records with access/pricing/rights posture | Metadata registry only; no real provider lifecycle proof |
| Image generation | Manus/Forge image service helper and tests | Connected to Manus platform helper in code; requires environment/key and service access; no live request verified |
| Direct Cloudflare Workers AI/FLUX adapter | Not found in inspected files | Missing |
| Agnes AI video adapter | Not found in inspected files | Missing |
| Genspark Media Studio automation/API | Not found in inspected files | Missing; manual import/export workflow not established |
| Standalone voice/music/SFX generation | No verified adapter in inspected files | Missing |
| Durable end-to-end workflow engine | UI/DB job states exist; no configured Cloudflare Workflows/LangGraph orchestration shown | Partial: data/state contract, not durable automation |
| FFmpeg/media worker | README/architecture explicitly says disconnected | Missing |
| Actual video assembly/render | Ordered shot manifest only | Not implemented/verified |
| Audio mix/captions/export pipeline | Release metadata/checklist, no actual render pipeline | Missing |
| Full asset production system | Asset records and generation helper; no all-type generation pipelines | Partial |
| QA | QA records and review UI | Human/record workflow exists; automated media QC not integrated |
| Rights/provenance | Rights records and asset metadata | Records exist; legal/provider clearance is not automatic |
| Human approval/release gate | Approval/release records and UI | Workflow records exist; actual final master absent |
| Audience/marketing execution | Audience-post records and hypothesis | Tracking model exists; publishing/analytics not connected |
| Public SaaS multi-tenant/workspace | Current data model primarily project records; no robust workspace tenancy shown | Not ready / not required for internal MVP |
| Authentication/access control | Starter auth files and users schema; production tRPC methods currently use publicProcedure in inspected router | Critical review required before sensitive/private production use; verify server middleware/context and add protected procedures/access checks |
| Cloudflare-native deployment | Docker/Express app and managed MySQL architecture | Current app is not the Cloudflare Workers + D1/R2 architecture from docs 26–31 |
| Production security/ops | Some validation, secret env pattern, tests | Needs full authz, upload security, backups, audit, logging, rate limits and deployment review |
| Test/build results | Scripts and test files exist | Not executed in this audit; no pass claim |

## 4. Key architecture mismatch — decide before coding

Current Manus app:
- React + TypeScript + Vite
- Express + tRPC
- Drizzle + managed MySQL
- Manus/Forge image helper and storage proxy
- Docker/Node runtime

Strategic target in docs 26–31:
- Cloudflare Workers control plane
- Cloudflare Workflows
- D1 metadata
- R2 media
- Workers AI/FLUX
- provider-neutral adapters
- separate media worker for FFmpeg
- possible LangGraph orchestration

**Recommendation:** Do not immediately rewrite the entire existing app. Treat the current Manus application as the working product prototype and make a deliberate architecture decision:
- **Option A — fastest first usable system:** continue current Express/tRPC/MySQL app; add adapter/workflow/media-worker boundaries and deploy to an approved free/available runtime; move to Cloudflare only if needed.
- **Option B — Cloudflare-native target:** keep React UI and domain contracts, replace/port control plane, DB and storage to Workers/D1/R2 in phased migrations with compatibility tests.
- Do not mix MySQL and D1 as competing production sources of truth. Choose one for MVP, record decision, and plan migration only if evidence supports it.

Given Rp0-first and fastest real execution, prefer **Option A for MVP if existing Manus runtime/DB is available without new paid spend**, while designing interfaces portable enough for Cloudflare later. Confirm actual deployment and billing conditions before deciding.

## 5. Priority gaps (ordered)

### P0 — safety, correctness, and build reproducibility
1. Run install, type-check, tests and production build; fix failures and publish truthful result.
2. Inspect auth middleware/context and all production tRPC procedures. Protect private production data; enforce ownership/access checks server-side. Do not rely on UI hiding.
3. Confirm database schema/migrations/seed against actual runtime; backup before any production DB change.
4. Ensure demo/mock/live/manual mode is visible in every generation and provider action.
5. Verify generated media upload/storage is private or rights-approved; check storage helper and signed URL exposure.
6. Make project/episode/shot/asset mutations versioned/auditable and protect destructive operations.

### P1 — actual end-to-end asset workflow
1. Add asset task queue for all types: script, image, character, environment, prop, storyboard, video shot, voice, music, ambience, SFX, caption, thumbnail and release derivative.
2. Create provider-neutral ImageProvider, VideoProvider, AudioProvider and MediaAssembler contracts.
3. Implement durable job execution, polling, bounded retries, cancellation, idempotency and quota-block state.
4. Add manual import/export with provenance so the workflow can progress even without API access.
5. Add shot-to-asset selection, reference/canon locking and continuity review.

### P2 — verified video/audio and render path
1. Verify Agnes official API, account access, terms, current quota, privacy, commercial output rights and sample request; then implement a feature-flagged shot-level adapter.
2. Do not assume Genspark UI features equal public API; build a manual assisted route first unless official API is confirmed.
3. Select a separate verified voice/music/SFX route; audio remains independent from video.
4. Build a separate FFmpeg worker/container or approved free compute route.
5. Assemble selected clips/audio/captions into a real preview, store source and master, calculate checksum, and validate technical metadata.

### P3 — business-ready workflow
1. Series Bible/character/location/style canon and asset versioning.
2. Full episode/shot execution with human checkpoints; ability to run all stages or one task.
3. QA and rights checklist block release on unresolved critical issues.
4. Package master + trailer + vertical clips + stills + subtitles + metadata + provenance.
5. Audience post tracking and first defined customer offer/portfolio. Public SaaS is deferred until external demand is proven.

## 6. Genspark execution handoff

Use Genspark as a coding/build execution agent only if its current feature supports editing this repository, running code/tests and returning a verifiable artifact. Do not assume it can push to GitHub or deploy without connection/access. No paid credits or external services without explicit approval.

### Copy-ready master execution prompt

> You are the senior full-stack engineer and production systems builder for CALYVERNE, an independent Media & IP venture. Work directly against the existing repository `elstwick1/Calyverne` and inspect the current code before editing. Do not create a parallel app or replace working code with a fresh demo.
>
> **Goal:** Upgrade the existing React + TypeScript + Express/tRPC + Drizzle app into a secure, persistent, internal end-to-end AI media Production OS that manages the complete pipeline from venture/project brief to IP bible, script, storyboard, shot breakdown, asset generation/creation, image/video/audio assets, continuity, assembly, QA, rights/provenance, human approval, release package and audience/offer tracking.
>
> **First:** perform repo inspection; run dependency install, type check, tests and production build in the available environment; report current baseline and blockers. Read docs 26–33. Reconcile existing Express/MySQL/Manus image service with the Cloudflare target. Do not rewrite the stack without a migration plan and justification. For fastest Rp0-first MVP, preserve the current app if its runtime/DB is available without new paid spend; make Cloudflare Workers/D1/R2 a portable or phased option.
>
> **Required:** project/episode/shot/asset CRUD; full asset taxonomy and versioned canon; provider registry; provider-neutral image/video/audio interfaces; live/mock/manual mode; durable queue/status/poll/retry/cancel/idempotency; quota/rights gates; asset provenance; reference locking; workflow execution for one task/stage or whole configured episode; explicit human review pause/resume; real media upload/import/export; timeline manifest; FFmpeg/media worker boundary; QA; approval and release package. UI must show actual status, errors and whether work is mocked, manual or live.
>
> **Provider policy:** Rp0-first. Do not buy credits, upgrade, enable billing, use paid services, publish, register domains, or run destructive production DB changes without explicit approval. First build deterministic mock/manual workflow. Add Workers AI/FLUX, Agnes video, Genspark and audio providers only behind adapters and feature flags after official API access, current free quota, commercial rights, privacy, output handling and successful integration tests are confirmed. Never hardcode keys; use server-side secrets. Do not claim a provider integration or media output succeeded without evidence.
>
> **Security:** inspect auth middleware. All private production data/API mutations require authenticated, authorized owner/team access enforced server-side. Add workspace/project scope, input validation, secure upload limits/MIME checks, signed URL policy, secret-safe logs, rate limits, audit events and backup guidance. No public unauthenticated production CRUD.
>
> **Acceptance:** app installs; TypeScript check, tests and build pass; DB migration and seed documented; CRUD persists; transitions and rights/quota gates tested; demo jobs cannot claim to generate real media; provider errors and quota blocks are handled; a manual or verified live asset can be attached and traced; one short preview can be assembled if an approved media worker is available; release remains blocked until human review. Add tests for every new behavior and update README/API/setup docs.
>
> Deliver a report with exact changed files, commits or patch, test/build results, what works in live runtime, mock/manual features, provider integrations actually tested, generated media evidence, deployment status, costs/free-tier constraints and remaining blockers. If unable to access/push/deploy, return a complete patch and precise instructions instead. Keep all status honest.

## 7. Recommended next execution

1. **Audit/build baseline first** — run type-check, tests, build, auth/access review and DB/seed checks.
2. **Secure and complete core workflow** — project→episode→shot→asset, persistent states, provenance, mock/manual generation and approval gates.
3. **Add one image adapter and one video shot adapter** only after quota/license/API tests; audio separately.
4. **Implement media worker and assemble a real short preview.**
5. **Pilot and business validation** — produce one original short, create portfolio/offer, test audience and first customer path.
6. Keep public SaaS, subscriptions and multi-user billing out of the MVP until the internal engine is reliable and external willingness to pay is demonstrated.

## 8. Audit status summary

- Repo exists, is public, and has 202 entries in the recursive tree at audit time.
- Full-stack starter application and persistent relational production records are present.
- Docs 26–33 are strategy and implementation contracts.
- Real video/audio generation and automated rendering are not yet integrated/verified.
- No test/build/deployment/provider success was established by this static audit.
- Next work should execute against the existing app, not generate another spec-only app.
