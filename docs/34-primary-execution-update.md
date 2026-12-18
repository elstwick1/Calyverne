# 34 — Primary Execution Update

**Date:** 2026-12-18  
**Repository:** `elstwick1/Calyverne`  
**Execution:** Manus Primary account, existing repository, incremental upgrade

## What changed

This release preserves the React/TypeScript/Vite + Express/tRPC + Drizzle/MySQL application and upgrades the existing Production OS rather than creating a parallel app.

- Production snapshot reads and all production mutations now use `protectedProcedure`; the public surface remains limited to auth/session and platform system routes.
- A shared production contract defines the shot state machine, provider modes (`mock`, `manual`, `live`), labels, and generation gates.
- A provider-neutral boundary now exists for image, video, audio, and media assembly contracts, with explicit mock/manual adapters and an unverified live adapter that fails closed.
- Queue jobs accept an explicit mode and idempotency key. Repeated submissions with the same key return the existing job instead of creating a duplicate.
- The shot board exposes mode selection. Orchestration shows mode and whether a job creates no media, expects an operator import, or is blocked.
- Tests cover transitions, rights/quota/provider gates, and the fact that mock/unverified live paths do not claim media creation.

## Architecture decision

The MVP remains on the existing Express/tRPC/MySQL runtime as the single source of truth. This is the least risky Rp0-first path because the repository already has persistent CRUD, seed data, migrations, and a working test/build toolchain. Cloudflare Workers/Workflows/D1/R2 remain a phased portability target, not a second database or partially deployed control plane. A small explicit state machine is sufficient now; LangGraph/LangChain is not added because the current workflow is deterministic and does not yet need agent-graph complexity.

## Provider and media status

No live video, audio, FFmpeg, Agnes, Genspark API, or Workers AI/FLUX request was made. No paid service, credit, billing, domain, publishing integration, or external provider secret was added. `mock` queue rows are fixture records only; `manual` records reserve an operator-import route; `live` is disabled/unverified and fails closed. Assembly remains a manifest boundary until a separately approved media worker is available.

## Verification

- `corepack pnpm install --frozen-lockfile` — passed.
- `corepack pnpm check` — passed.
- `corepack pnpm test` — passed: **7 files, 118 tests**.
- `corepack pnpm build` — passed: Vite client and Express bundle generated.
- No production database migration was run. No destructive database operation was performed.

## Changed files

- `client/src/pages/Home.tsx`
- `client/src/index.css`
- `server/db.ts`
- `server/routers.ts`
- `server/providerAdapters.ts`
- `server/productionContract.test.ts`
- `shared/production-contract.ts`
- `docs/34-primary-execution-update.md`

## Next release steps

1. Add authenticated owner/project scope checks to the data layer once the workspace ownership model is introduced; authentication is now enforced at the tRPC boundary.
2. Add a non-destructive migration for workflow event/audit records and job cancellation/retry metadata.
3. Implement signed manual media import with MIME/size/checksum validation and provenance capture.
4. Provision an approved separate media worker for FFmpeg preview assembly.
5. Verify one provider at a time against current API, privacy, quota, rights, and output-download evidence before enabling any live adapter.
