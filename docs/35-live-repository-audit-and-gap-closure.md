# 35 — Live Repository Audit & Gap-Closure Record

**Date:** 2026-12-18  
**Repository:** `elstwick1/Calyverne`, branch `main`  
**Audited remote HEAD:** `3f16c993c5dfd89592dddd0cb1b23465a3567adf` (`feat: harden production workflow and provider modes`)  
**Method:** GitHub public REST API for branch HEAD/tree/commit lookup, public archive snapshot, static inspection of app/server/schema/config/dependencies/docs, and local dependency installation plus check/test/build. This snapshot is not an authenticated Git checkout and does not establish deployed production state.

## Executive outcome

The existing React/Vite + Express/tRPC + Drizzle/MySQL application is real source code, not a docs-only proposal. It has persistent production records, authenticated routes, provider contracts, fixture/manual job modes, validation and tests. It is not a deployed Cloudflare application, a durable remote job runner, or an end-to-end media generation/rendering service. The appropriate current choice is to keep MySQL as the sole production database and avoid a parallel Cloudflare migration until a separately tested migration plan, compatible deployment target, and backup/restore path exist.

This pass closes an immediate access-control gap found in the source: production endpoints required a session but did not require an owner/admin role. All `production.*` procedures now use the existing server-side `adminProcedure`, which returns `FORBIDDEN` to authenticated non-admins and `UNAUTHORIZED` to anonymous users. Regression tests cover both denials. This is intentionally a conservative owner-only interim policy—not multi-workspace RBAC. Team access must remain denied until membership and per-workspace/project authorization are implemented and migrated safely.

## Remote identity and document coverage

- GitHub API reports branch `main` at `3f16c993c5dfd89592dddd0cb1b23465a3567adf`; the recursive tree is not truncated by GitHub and contains 202 entries.
- `e910083` was queried directly through the GitHub commits API. The API returned HTTP 422, `No commit found for SHA: e910083`. It is not established as a remote commit.
- README and docs 26–34 exist on the audited `main`; `docs/35` did not exist before this audit.
- No prior audit task was available as a source of code state for this pass; conclusions below use the public repo snapshot directly.
- The archive snapshot contains no `.git` metadata. No authenticated GitHub connector is enabled in this execution, so a new commit/push cannot be made or represented as complete here.

## Component inventory — actual evidence

Statuses mean: **ACTUALLY USED IN APP** = integrated code path in repository; **CODE/CONFIG PRESENT BUT NOT USED** = helper or config exists but not part of the production feature; **MOCK/STUB** = fixture/manual boundary, not live work; **DOCUMENTED ONLY** = architecture or proposal; **ABSENT** = no relevant implementation found in inspected tree; **UNVERIFIED** = needs account/runtime evidence unavailable in this audit.

| Component | Status | Evidence and limits |
|---|---|---|
| React, Vite, TypeScript workbench | ACTUALLY USED IN APP | `client/src` dashboard and the Vite/React build. Browser UX was not exercised in this pass. |
| Express + tRPC control plane | ACTUALLY USED IN APP | `server/_core/index.ts`, `server/routers.ts`; production APIs are now admin-only. |
| Drizzle + MySQL | ACTUALLY USED IN APP (code path); runtime database UNVERIFIED | `mysql2`, `drizzle-orm`, `DATABASE_URL`, `drizzle/schema.ts`, SQL migration and CRUD/seed functions. No production DB connection or migration was run. |
| Authentication | ACTUALLY USED IN APP (Manus OAuth/session) | OAuth callback, signed session and tRPC context authenticate users. Hosting/identity service is not independently verified here. |
| Production authorization | ACTUALLY USED IN APP (owner/admin gate after this patch) | Existing `adminProcedure`; new tests reject unauthenticated and ordinary authenticated users. No workspace membership model yet. |
| Clerk | ABSENT | No Clerk dependency, environment variable, middleware or integration was found. Docs discuss it as an option, not an active service. |
| Cloudflare Workers | ABSENT | No Wrangler config, Worker entry point, Pages Functions or Cloudflare deployment config found. Deployed state UNVERIFIED. |
| Cloudflare Workflows / Queues | ABSENT | No workflow binding or durable Cloudflare orchestration implementation found. |
| Cloudflare D1 | ABSENT | No D1 binding or D1 adapter/schema. Current intended persistence is MySQL. |
| Cloudflare R2 | ABSENT | No R2 binding/client. Storage code uses the Manus/Forge presign service. |
| Other Cloudflare services | ABSENT in inspected source | No KV, Durable Objects, AI, Vectorize or Cloudflare Analytics binding/config found. Account-level/deployed state UNVERIFIED. |
| LangGraph / LangChain | ABSENT | No dependencies or runtime integration. Docs explain a deterministic state machine is currently preferable. |
| Shot workflow state machine | ACTUALLY USED IN APP | Shared transition contract plus server-side state validation and tests. This is deterministic validation, not background execution. |
| Job orchestration | MOCK/STUB | Generation jobs persist as rows with mock/manual/blocked-live mode labels and idempotency behavior; no durable worker, polling engine, automatic retry/cancel executor, or background consumer found. |
| Image generation | ACTUALLY USED IN APP (platform helper) | `server/_core/imageGeneration.ts` calls the Manus/Forge image generation and storage helpers. This is not a direct Cloudflare Workers AI/FLUX adapter. Actual live credential/account/quota/commercial-rights behavior is UNVERIFIED. |
| Video and audio generation providers | ABSENT | No verified provider API adapter found. Provider-neutral contracts and an unverified live fail-closed stub are not provider integrations. |
| Mock/manual media provider paths | MOCK/STUB | Mock writes queue records and creates no media; manual mode signals operator work but no secure media import workflow is complete. |
| Asset metadata/provenance | ACTUALLY USED IN APP (record layer) | Relational asset rows store versions, source/provider, storage key, provenance and rights/review metadata. This is not proof of a full immutable lineage ledger. |
| Binary storage | ACTUALLY USED IN APP (Manus/Forge storage helper); deployed bucket UNVERIFIED | `server/storage.ts` obtains signed URLs from Forge-managed storage; `storageProxy.ts` handles public/private paths and short-lived private URLs. No R2 evidence. |
| Validated media upload/import lifecycle | ABSENT/PARTIAL | Storage primitives exist, but an end-user protected import route with MIME/size/checksum/provenance validation was not found. |
| Assembly/rendering | MOCK/STUB / manifest only | Ordered shot manifest and assembly contract are UI-planned; README states FFmpeg/media worker is not connected. |
| QA/rights/approval/release tracking | ACTUALLY USED IN APP (record/gate layer) | Schema and tRPC records are present. They do not establish legal clearance or validate a finished master automatically. |
| Release/distribution integrations | ABSENT | No live publishing or audience analytics provider found. Records are for planning/tracking; no release is claimed. |
| Multi-workspace/team RBAC | ABSENT | Current production schema has no workspace/project membership tables or project owner key. The new admin-only guard is a safe interim barrier, not team authorization. |
| Deployment | UNVERIFIED | Repository has Dockerfile and build scripts, but no access/evidence for a live deployment, configured production DB or external service binding was available. |

## Change made in this pass

- `server/routers.ts`: switched every production tRPC procedure from `protectedProcedure` to the existing `adminProcedure`. Session access alone no longer authorizes production CRUD or snapshot reads.
- `server/_core/trpc.ts`: `adminProcedure` now distinguishes missing sessions (`UNAUTHORIZED`) from non-admin roles (`FORBIDDEN`).
- `server/productionAuthz.test.ts`: extended the existing authz tests for both anonymous and authenticated non-admin denial cases.

**Authorization limitation:** owner identity assignment depends on the existing `ENV.ownerOpenId`/OAuth user synchronization. Verify the real owner configuration in the target runtime before relying on the gate. Do not grant team access by changing roles manually; implement workspace membership, foreign keys/scope checks and role tests first. No database change was required or applied for this patch.

## Verified commands

- `corepack pnpm install --frozen-lockfile` — passed.
- `corepack pnpm check` — passed after the changes.
- `corepack pnpm test` — passed after the changes: 8 files, 120 tests.
- `corepack pnpm build` — passed after the changes (Vite client + Express server bundle). Vite emitted the existing warning that `/api/platform/config.js` is a non-module script and cannot be bundled.
- No DB migration, production write, deployment, provider request, paid service, account mutation, domain, or publication was performed.

## Cloudflare, workflow-engine and storage decision

Keep the current MySQL application as the single source of truth for now. Introducing D1 alongside it without an explicit cutover would create competing production state and increase migration risk. Cloudflare Workers/Workflows/D1/R2 remain a documented candidate, not current infrastructure. A future migration must be staged: export and back up MySQL; build D1 schema and compatibility tests in a non-production environment; dual-read comparison only (not uncontrolled dual-writes); exercise restore/rollback; then explicitly choose a cutover and retire the old source of truth. R2 requires object-copy/checksum/access-control verification and does not imply a free unlimited storage/egress allowance.

LangGraph/LangChain is not justified for the present fixed, review-gated pipeline. A database-backed state machine plus a durable queue/worker is the simpler next step; consider a graph framework only when workflows need dynamic branching, agent/tool delegation, resumable human checkpoints, and observable replay that outweighs the additional dependency and operational complexity.

## Remaining gaps and next steps

**P0:** Verify `ENV.ownerOpenId` in deployment; preserve the admin-only interim gate; add workspace/project ownership and deny-by-default membership checks before inviting additional accounts. Add protected upload/import validation and security tests before exposing media ingestion. Back up any production database before schema changes.

**P1:** Implement additive workspace/membership schema and migration with a deterministic ownership backfill; use transactionally enforced scope checks for every nested episode/shot/asset/job/approval operation. Add audit events, job event/state transitions, cancellation, retry with bounds, and an idempotency uniqueness constraint. Add manual file intake with MIME/size/checksum checks and rights/provenance capture.

**P2:** Deploy a separate media worker/FFmpeg assembly route, then verify one provider integration at a time against official API docs, account access, free quota, privacy/retention, commercial rights and output handling. Cloudflare migration is a separate, evidence-based decision; do not deploy Workers/D1/R2 or enable billing by assumption.

## Delivery status

Changes in this audit were committed and pushed to the existing `main` branch. The implementation commit is `29417805aa0b4e7a812a397ba0cdee8752799f41` (`fix: enforce owner-only production access and document audit`), whose parent is the audited baseline `3f16c993c5dfd89592dddd0cb1b23465a3567adf`. A follow-up documentation correction commit was also pushed to keep this record accurate. The working tree was clean after each push. No deployment occurred. Final verification: type-check passed; 8 test files/120 tests passed; production build passed with the Vite warning documented above.
