# 37 — Genspark.ai Implementation Brief (Ready to Paste)

**Status:** Prepared handoff only. Genspark.ai was **not directly used** during this execution: no Genspark connector, signed-in account session or project access was available here. Use this brief only after the venture owner opens the existing `elstwick1/Calyverne` GitHub repository on `main` in an authorized Genspark workspace. Do not create another repo, project or app.

## Mission and non-negotiable constraints

Implement the CALYVERNE Production OS in the existing repository `https://github.com/elstwick1/Calyverne`, branch `main`. The owner-selected target is Cloudflare Workers + D1 + R2 + Cloudflare Workflows (Queues only if justified), Clerk server-verified auth + real workspace/project RBAC, and LangGraph + LangChain for actual workflow/tool execution. Use the current incremental Worker foundation in `worker/`, `migrations/d1/`, `wrangler.toml`, and docs 36–37. Keep the existing React/Vite + Express/tRPC + Drizzle/MySQL application available during migration, but do not let the old MySQL path and D1 become competing production sources of truth.

Work only in the existing repository. Do not create duplicate websites, apps or repositories. No production DB reads/writes/migrations, Cloudflare remote resource provisioning, deployment, domains, billing, paid service, paid credits, model/provider calls, public release, or publication without explicit owner approval. Never commit secrets or claim a provider/account is verified without evidence. Clerk must fail closed if configuration or token verification is missing. Human approval is mandatory before release; never auto-publish. Mock/manual actions must never be presented as generated media.

## Existing facts and checkpoint to verify first

At implementation start, branch `main` was verified at `adb61bb0acc4749125a3a74808c3471382f5340b`. The repository is a real React/Vite + Express/tRPC + Drizzle/MySQL app; its existing auth is Manus OAuth/session. Production tRPC endpoints have a temporary owner/admin gate. Existing image helper and Forge storage are not Cloudflare integrations. Video/audio providers, FFmpeg worker and durable producer are not verified. Cloudflare/Clerk/LangGraph were absent from the previous app path.

New code added in this checkpoint includes `worker/src/app.ts`, `worker/src/auth.ts`, `worker/src/graph.ts`, `worker/src/index.ts`, `worker/src/types.ts`, `worker/tsconfig.json`, `migrations/d1/0001_worker_foundation.sql`, `wrangler.toml`, `worker-configuration.d.ts`, Worker tests, and an implementation/status record in docs/36. It is a local/non-production prototype. Verify current git state before making further edits; this brief does not certify any commit/push or deployment.

## Staged Genspark prompts

### Stage 0 — inspect, do not edit

> Inspect the existing repository `elstwick1/Calyverne` on branch main. Do not create a new repo or app and do not edit files yet. Verify current HEAD and working tree. Read docs 26–37, `package.json`, current app routes/schema/auth/storage, all `worker/` source, D1 migrations and Wrangler config. Produce a source-grounded table separating actual code paths, local-only adapters, mocks, docs-only statements and unverified remote services. Pay special attention to Clerk's fail-closed behavior; every cross-project scope; D1 migration safety; R2 media lifecycle; Workflow retry/idempotency/cancel/pause; LangGraph/LangChain call path; human approval; and the existing MySQL source of truth. Do not access production services or secrets. Cite exact file and line ranges. Run no destructive commands.

**Expected evidence:** HEAD/branch, `git status`, implementation matrix and commands proposed for local-only tests. Do not infer production deployment or account credentials.

### Stage 1 — security and schema correctness

> In the existing repo, inspect and harden only the Worker/D1 security foundation. Scope: `worker/src/auth.ts`, `worker/src/app.ts`, `migrations/d1/*.sql`, `worker/src/*.test.ts`. Do not edit existing MySQL migrations or change the existing session system. Preserve fail-closed Clerk verification with server-side signature verification and explicit authorized parties. Enforce project/workspace membership for every nested operation, viewer/editor/reviewer/admin/owner distinctions, reviewer cannot approve their own run, bounded media upload, MIME allowlist, streamed byte limit, content checksum, R2 rollback if metadata insert fails, and atomic idempotency. Add missing-member/cross-project and invalid upload tests. If a user/role identifier is not cryptographically verified by Clerk or an invitation was not sent, make the limitation explicit rather than implying it occurred.

**Files allowed:** Worker source/tests, D1 migration (add a numbered follow-up migration, do not edit an already-applied local migration), `worker-configuration.d.ts` only via Wrangler types, docs/36 if the actual status changes.  
**Tests:** `pnpm worker:check`, `pnpm exec vitest run worker`, `pnpm worker:migrate:local`.  
**Acceptance:** no anonymous or cross-project access; tests prove scope isolation and reviewer constraints; migration applies to local D1 only; no production data operation or secret in diff/logs.

### Stage 2 — durable workflow behavior

> Implement or harden the production pipeline slice around Cloudflare Workflows and LangGraph/LangChain in the existing CALYVERNE repository. Scope: `worker/src/graph.ts`, `worker/src/index.ts`, workflow routes/tests, additive D1 migration and docs/36. The graph must be actually executed in the Worker workflow path, use LangChain tool/runnable integrations, branch on rights and provider/quota readiness, persist checkpoint/event state, pause for an external human review event, bound retries, deduplicate by project/idempotency key, and support authorized cancellation. Persist enough state in D1 for safe status inspection/reconciliation. Do not add an LLM or provider call merely to make the graph look agentic. Do not release or publish media automatically.

**Tests:** graph pass and block paths, retry ceiling, replay/idempotency, state transitions, reviewer/self-approval, cancellation races and restart/resume. Validate Worker compatibility with `pnpm worker:check` and `pnpm worker:build`; exercise local runtime only if the local simulator supports Workflows and report any limitation verbatim.  
**Acceptance:** workflow records are durable and observable; failed/blocked/cancelled states remain distinct; a human review is required; no duplicate run on concurrent idempotent requests; there is no live provider spend.

### Stage 3 — D1/R2 and migration rehearsal

> Continue only in an isolated, local or explicitly approved non-production environment. Scope: `migrations/d1/`, Worker D1 adapter, R2 upload/download authorization, backup/restore tooling/docs/36. Keep MySQL as the one existing production source until the owner authorizes cutover. Produce a deterministic non-production schema/import rehearsal plan with ownership mapping, foreign-key checks, row counts, rollback, object checksum/metadata verification and a written cutover decision gate. Do not implement live dual-writes or copy production data. Verify uploaded/downloaded objects remain private and project-scoped. Confirm actual Cloudflare free-tier/account terms directly before any remote resource use; stop before creating resources or activating billing if not explicitly authorized.

**Acceptance:** local-only migrations and upload tests pass; no anonymous download path; checksum, MIME, size, rights/provenance are recorded; no MySQL/D1 mixed authoritative writes; no deployed resource or billing action without approval.

### Stage 4 — Clerk integration and UI bridge

> In a test-only setup with a Clerk developer instance that the owner has explicitly authorized, integrate actual Clerk session tokens with the Worker and test allowed/denied roles. Never ask for secrets in source or print them. Add user sync/webhook only after verifying the official Clerk event/signature contract and key storage. Plan a React client bridge only after the publishable-key/account project is set up; preserve existing Manus OAuth for the legacy app until owner approves and a rollback path exists. Implement member invitation only through an authenticated verified process; do not treat an arbitrary user ID as an accepted invite.

**Acceptance:** valid tokens from the configured authorized party pass; wrong issuer/audience/key, missing key or revoked token fail closed; cross-workspace user blocked; existing owner access and logout behavior are not silently broken; webhook signature replay protections tested; no production auth cutover.

### Stage 5 — provider/media integrations (approval gate)

> Do not call a live generation API yet. Research each official provider separately and record actual API access, free quota, cost behavior, commercial usage rights, model terms, privacy/retention, file/output rules and provider ID. Only prepare provider-neutral adapters, contract tests and disabled feature flags until the owner separately approves a concrete low-risk test and the account credentials/rights are verified. Treat Genspark Media Studio as manual import unless a supported public API is proven. FFmpeg/rendering belongs in a separately budget-reviewed worker/container, not a long-running Cloudflare request.

**Acceptance:** mock/manual/live statuses remain distinct; fixture mode creates no media bytes; no paid request; rights and provenance persist to R2/D1; production rendering is not represented as complete until exercised with evidence.

## Final evidence report format

Return a concise report containing:

1. Repo URL, branch, base HEAD and final commit SHA (only if actually committed); push result (only if actual push output confirms success).
2. File list and concise implementation summary.
3. Exact local command lines and pass/fail counts (typecheck, test, migration, dry-run build).
4. Distinction between local code, local simulator test, non-production remote account test, live deployment, and provider generation.
5. Security cases exercised, migration/backup/rollback evidence, secrets remaining unconfigured, and free-tier/cost status.
6. Remaining gaps and next safest owner action.

Do not say “Cloudflare is production-ready,” “Clerk live,” “Genspark was used,” “media generated,” “migration complete,” or “deployed” unless the corresponding environment evidence is supplied.
