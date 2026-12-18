# 36 — Target Stack Compliance & Gap Closure Checkpoint

**Date:** 2026-12-18  
**Repository:** `elstwick1/Calyverne`, branch `main` at implementation start  
**Verified starting HEAD:** `adb61bb0acc4749125a3a74808c3471382f5340b` (confirmed by clone and `git ls-remote origin refs/heads/main` before changes).  
**Scope:** Additive Cloudflare Worker prototype and implementation record. This is not a production cutover, account configuration, deployment, external provider integration, or claim of end-to-end media production.

## Executive outcome

The founder's target architecture is binding. This checkpoint adds an actual TypeScript Worker control-plane path using Hono, D1 schema/migrations, R2-bound manual asset intake, Cloudflare Workflows orchestration, Clerk server-side JWT verification, workspace/project roles, and a LangGraph graph using LangChain tools/runnables. Existing React/Vite + Express/tRPC + Drizzle/MySQL remains unchanged as the existing application and the only observed production-style data path. The new Cloudflare path is intentionally local/non-production until the account, credentials, quotas, backup/restore plan, data conversion and cutover are separately verified and approved.

This prevents a dangerous mixed-source-of-truth situation: no production DB is redirected, no MySQL data is copied or dual-written, and no remote Cloudflare service is bound or deployed. The repo now has real Worker code and local SQLite/D1 migration evidence, but production usability still depends on Cloudflare resource provisioning, Clerk project configuration and an approved cutover.

## Current compliance matrix

| Target | Status in this checkpoint | Evidence | Limits / next gate |
|---|---|---|---|
| Cloudflare Workers | **Implemented, local prototype; remote deployment unverified** | `worker/src/index.ts`, `worker/src/app.ts`, `wrangler.toml`; Wrangler-generated binding types and dry-run build command | No Cloudflare account/resource IDs, production domain, deploy or live traffic. Existing Express app remains. |
| Cloudflare D1 | **Implemented and migrated locally; production not configured** | `migrations/d1/0001_worker_foundation.sql`; `worker/src/app.ts` uses D1 SQL for projects, memberships, assets, workflow state and events; `pnpm worker:migrate:local` succeeded | Separate `worker_projects` schema is additive and is not synchronized with MySQL. No live data import, backup or cutover. |
| Cloudflare R2 | **Adapter path implemented; local binding configured** | `worker/src/app.ts` bounded streaming intake, MIME allowlist, optional SHA-256 assertion, checksum, private key convention, provenance and rights-review metadata; `wrangler.toml` R2 binding | No remote bucket, live access policy, download/signed-read route, lifecycle or object-copy test. Rights begin `review_required`; upload is not rights clearance. |
| Cloudflare Workflows | **Durable orchestration code implemented; local runtime execution unverified** | `CalyvernePipeline` in `worker/src/index.ts`; step retries, D1 graph-state/event persistence, durable wait for review, terminate support; idempotency uniqueness in D1 schema and route | Wrangler typecheck/build validates bundle contracts only. No deployed Workflow instance or remote replay/cancel test. Queues were not added because Workflows directly start this bounded review-gated path; a separate queue becomes useful only for measured fan-out/backpressure. |
| Clerk auth | **Server-side verifier implemented; fail-closed until configured** | `worker/src/auth.ts`: Clerk `verifyToken`, pinned `CLERK_JWT_KEY`, required authorized-party allowlist, Bearer token and `sub`/`sid` checks | No Clerk credentials or project settings supplied/configured, no live JWT verified, no React Clerk client cutover, webhook/user-sync integration or invitation delivery. Current app still uses existing Manus session. Membership provisioning accepts an existing Clerk user ID, but does not send an invitation. |
| Workspace/project RBAC | **Implemented for Worker routes; no legacy MySQL backfill** | `workspace_memberships`, `worker_projects`; `authorizeProject`; scoped route gates and role separation (`owner/admin/editor/reviewer/viewer`); self-approval blocked | Does not authorize existing tRPC/Express routes. No invited team data or ownership backfill. Owner/admin must provision verified Clerk users; API does not validate that a manually entered ID has accepted an invitation. |
| LangGraph | **Real runtime path exercised locally** | `worker/src/graph.ts`: explicit rights-check branch to fail or a mandatory human review pause; invoked by Workflow step | Graph itself has no remote LLM/model call; current graph is deterministic policy orchestration and uses Cloudflare Workflow step history plus `workflow_runs.graph_state_json` as durable execution/checkpoint state. |
| LangChain | **Real runtime path exercised locally** | LangChain `tool` and `RunnableLambda` execute the rights decision inside the LangGraph graph | No LLM credentials or model provider. Model integrations remain gated by account/quota/privacy/rights approval. |
| Cloudflare Queues | **Not added** | Workflows are the directly useful durable owner of this bounded pipeline | Add only when throughput/fan-out measurements justify a separately buffered intake queue. |
| AI/video/audio provider | **Not integrated** | Existing app's providers remain unchanged; new Worker graph makes no external model call | No verified live video/audio API, paid request, credits, media rendering or FFmpeg. Existing image provider/Forge path remains the old application path, not a Cloudflare integration. |
| Genspark.ai | **Not accessed directly** | Ready-to-use implementation handoff in `docs/37-genspark-execution-brief.md` | No Genspark connector, account session or project access is available to this execution. Do not claim it was used. |

## Implemented Worker API paths

Worker routes live under `/api/v1` and require a valid Clerk session. Implemented routes are:

- `POST /workspaces` — create workspace, owner membership and initial project in D1.
- `GET /workspaces/:workspaceId/projects` — list only for a workspace member.
- `POST /workspaces/:workspaceId/memberships` — owner/admin assigns a role to an existing Clerk user ID. It does **not** send invitations.
- `POST /projects` — create project for a workspace where the actor is owner/admin/editor.
- `POST /projects/:projectId/assets` — protected manual R2 intake; allowed PNG/JPEG/WebP, MP4, MPEG/WAV/M4A audio or PDF; bounded to 20 MiB; stores hash and provenance with default `review_required` rights state.
- `POST /projects/:projectId/workflows` — starts an idempotent `asset_review` or `episode_pipeline` workflow; rights attestations require reviewer scope.
- `GET /workflows/:runId` — scoped run status and safe event log.
- `POST /workflows/:runId/retry` — owner/admin may restart only system failures, with a five-attempt bound; rights holds and human rejections are terminal.
- `POST /workflows/:runId/review` — review scope, non-self review, stores the human decision and sends a Workflow event. This is not publication.
- `POST /workflows/:runId/cancel` — owner/admin scoped termination for active runs.

This is an additive control-plane slice, not the complete docs/31 API contract. It does not yet provide complete series-bible/episode/shot CRUD, upload downloads, signed URL issuance, media assembly, captions, export or release package generation.

## Migration and rollback sequence

1. **This checkpoint:** preserve MySQL; use only `wrangler dev --local`, local D1 migrations and mock Clerk verification tests. Current data is not migrated.
2. **Before any shared test deployment:** create a dedicated non-production Cloudflare environment only after a verified account and free-tier/usage review; store Clerk JWT key and authorized parties in local dev vars or Cloudflare secret store, never in source. Create separate D1/R2/Workflow resources. Verify least-privilege access, retention, privacy and expected charges first.
3. **Data parity:** produce a restorable MySQL backup; build an explicit MySQL-to-D1 mapping and migration with row counts, foreign-key checks, deterministic ownership backfill, checksum validation for copied objects, and rollback drills. Read-only comparison first; never uncontrolled dual-write.
4. **Cutover decision:** approve a downtime/rollback window and choose one authoritative source. Do not direct production traffic to D1 until the owner approves the exact target and backup evidence. Retire the old write path only after the D1 path has passed acceptance tests.
5. **Rollback:** keep MySQL untouched as current authority until cutover. Before cutover, rollback is simply to continue using the existing React/Express/MySQL app. After a future cutover, rollback requires a tested export/replay strategy for D1 and R2; none is claimed here.

## Secrets, accounts, cost and production status

No Clerk secret, Clerk JWT key, Cloudflare account credential, remote D1 ID, bucket, custom domain, provider key or paid service was added. The Wrangler D1 ID is an unmistakable local-only placeholder. No `wrangler deploy`, remote migration, billing activation, external provider request, production write or external publication was performed. Current free-tier thresholds, account qualification, retention terms, storage/egress and Workflow quotas still need verification in the actual owner account before remote provisioning. Never infer “free” solely from a service being available.

Set local-only Worker variables in an ignored `.dev.vars` file (template values only, never committed):

```dotenv
CLERK_JWT_KEY=<Clerk JWT public verification key from the configured instance>
CLERK_AUTHORIZED_PARTIES=https://<the exact authorized frontend origin>
```

A missing key/allowlist fails closed. The existing application still uses the existing Manus OAuth/session and its owner/admin interim protection; this Worker code does not silently replace it.

## Verification in this checkpoint

- Baseline branch main HEAD rechecked: `adb61bb0acc4749125a3a74808c3471382f5340b` (`git ls-remote` matched clone HEAD).
- `corepack pnpm install --frozen-lockfile` — passed on baseline before dependency additions.
- `corepack pnpm exec wrangler types --config wrangler.toml worker-configuration.d.ts` — passed; local bindings generated.
- `corepack pnpm worker:check` — passed on the final Worker sources.
- `corepack pnpm check` — passed on the final app code.
- `corepack pnpm test` — passed: 10 test files, 135 tests, including auth/RBAC, manual media intake, checksum rejection, LangGraph rights branches, idempotency, bounded retry and cancellation API behavior.
- `corepack pnpm worker:build` — passed Wrangler `--dry-run`; bundle 3,175.10 KiB (611.80 KiB gzip); output listed D1, R2 and Workflow bindings then exited without deploy.
- `corepack pnpm build` — passed for existing Vite client + Express server; the existing Vite warning remains: `/api/platform/config.js` is a non-module script and cannot be bundled.
- `corepack pnpm worker:migrate:local` — applied `0001_worker_foundation.sql` (14 D1 commands) and `0002_unique_workflow_review.sql` (2 D1 commands) locally. `--local` was explicit; Wrangler output confirmed it did not access a remote database.
- Direct `tsx` runtime exercised LangGraph with rights false → `failed` / `RIGHTS_REVIEW_REQUIRED`, rights true → `waiting_for_review`.

## Known gaps / next safest owner action

Before remote rollout, configure and verify a Clerk test instance and a Cloudflare non-production environment, then test real Clerk session tokens, independent reviewer membership, Worker Workflow event pause/resume/retry/terminate, R2 access controls and free-tier costs. Add Clerk invitation/user webhook sync only after selecting a supported event/auth contract and test account. Integrate the React client only with an approved Clerk publishable key and a documented login migration; preserve existing auth until that is proven. Add media download ACL and a separately provisioned FFmpeg worker only after the user approves the resource/cost model. Obtain Genspark access separately and feed it the handoff in docs/37.

## Delivery status

This implementation is committed locally on branch `main`. The push attempt to `origin/main` failed because HTTPS GitHub authentication is unavailable (`could not read Username for 'https://github.com': terminal prompts disabled`); the public remote branch still points to the verified starting HEAD listed above. No GitHub account/config was changed to bypass that blocker. No Cloudflare deployment was attempted. Genspark was not directly accessed; use the documented handoff after owner access is available.
