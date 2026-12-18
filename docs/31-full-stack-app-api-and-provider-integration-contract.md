# 31 — CALYVERNE Full-Stack Application, API & Provider Integration Contract

**Document status:** Build-ready application/API contract; not a deployed implementation  
**Date:** 2026-12-18  
**Purpose:** Consolidate docs 26–30 into one full-stack handoff for the CALYVERNE Production OS. This is an implementation contract, not proof that the application, APIs, providers, or media pipeline are already live.

## 1. Product boundary

CALYVERNE owns the Production OS, workflow, creative direction, project data, asset canon, orchestration, continuity rules, QA, rights/provenance, editorial approvals, assembly logic, and business/IP.

External services supply replaceable model inference or compute. They must not become the source of truth for CALYVERNE projects or lock the venture into one provider.

The OS is an internal production workbench first—not a public SaaS, an AI content farm, or a prompt-to-finished-episode claim.

## 2. Rp0-first stack decision

| Layer | Preferred choice | Responsibility | Gate / fallback |
|---|---|---|---|
| Web app | TypeScript + React; Vite; responsive accessible UI | Production dashboard and editor | Keep framework choice aligned to Manus build; avoid unnecessary rewrite |
| API/control plane | Cloudflare Workers + TypeScript + Hono or native routing | Authenticated API, validation, job dispatch, provider adapters | No production deployment without user approval |
| Durable orchestration | Cloudflare Workflows | Long-running job steps, retries, resumability, human gates | Do not use Workers as a long-running video renderer |
| Database | Cloudflare D1 + migrations | Project metadata, versions, workflow state, audit logs | Backup and explicit approval before production DB mutation |
| Media storage | Cloudflare R2 | Source/derived media, thumbnails, manifests, exports | Check free allotment, egress and current terms; no paid usage without approval |
| AI image | Workers AI FLUX.2 Klein where account/model availability, license and free quota are verified | Concept art, controlled image generation/editing, shot assets | Provider adapter; mock/local/manual fallback; never promise unlimited free generation |
| AI reasoning | LangGraph.js or small explicit workflow graph | Script/shot planning, tool routing, continuity checks, task decomposition | Keep deterministic rules and human review; model outputs are suggestions |
| Video generation | Agnes AI adapter as preferred first external candidate; Genspark Media Studio as optional studio/provider-assisted path | Generate shot clips or selected media assets | API access, rights, privacy, free quota and output download must be verified; no paid plan without approval |
| Audio | Independent AudioProvider interface | Voice, music, ambience, SFX | Agnes dedicated audio API not verified; use separate tested provider or manual workflow, never imply video API guarantees audio |
| Media assembly | Separate media worker/container with FFmpeg | Conform, trim, encode, captions, mix, export | Must be separately provisioned; avoid heavy encoding in Workers; Rp0/free compute gate |
| QA | Rules + metadata checks + optional model critique + human review | Continuity, duration, audio, safe areas, rights, technical output | Human approval is mandatory for creative and legal release |
| Identity | App-owned auth boundary; Clerk or Cloudflare Access only after configuration review | User/session access | Keep private MVP protected; production auth config and Google-only restrictions if adopted |
| Observability | Structured logs, job events, error IDs, basic metrics | Debugging, retry and auditability | No secrets/media prompt leakage in logs |

**Cost rule:** Rp0-first means free tier only when the current account and usage actually qualify. Do not assume “API available” means free, commercially permitted, or quota sufficient. Do not activate billing, buy credits, upgrade plans, or publish externally without explicit approval.

## 3. Application information architecture

### Core navigation
1. **Home / Production Dashboard** — active projects, episodes, blocked jobs, review queue, recent events, quota/cost warnings.
2. **Projects** — create/edit project, format, target audience, visual tone, language, rights profile, status.
3. **Series Bible** — world rules, characters, locations, palette, visual style, prohibited drift, version history.
4. **Episodes** — script, beat sheet, duration target, episode status, approval and release checklist.
5. **Shot Board** — ordered shots, storyboard frames, prompt/brief, character/location references, shot duration, camera/motion, provider, state and outputs.
6. **Asset Library** — canon assets, source/derived versions, tags, references, license/provenance, usage restrictions, approvals.
7. **Generation Jobs** — queue, provider/model, job state, retry, cancellation, request/response metadata, output linking.
8. **Timeline & Assembly** — shot order, trim, transitions, voice/music/SFX tracks, captions, render profile and export status.
9. **QA & Continuity** — visual consistency, shot completeness, audio/video technical checks, rights warnings, unresolved findings.
10. **Review & Release** — preview, comments, approval/rejection, release package and immutable approval record.
11. **Provider Settings** — adapter availability, endpoint/model config, quota/status, secret reference, test connection; secrets are write-only.
12. **System / Audit** — workflow events, migration version, configuration, access and failure logs.

### UX requirements
- Premium editorial-cinematic design; restrained typography, dark/light accessible themes, clear hierarchy, no generic admin-template feel.
- Desktop/tablet optimized for shot board and timeline; mobile supports review, status, comments and approvals.
- Autosave with visible save state; explicit versioning for bible/script/shot/asset.
- Clear distinction between planned, mocked, queued, running, succeeded, failed, reviewed and released.
- Every provider action shows provider/model, expected input/output, cost/quota gate and whether it is live, mocked or manually assisted.
- No deceptive “Generate full episode” button unless a tested workflow truly supports it end-to-end. MVP generates/organizes shots and assembles approved media.

## 4. Domain model (minimum)

- `Workspace`: id, name, owner, createdAt
- `Project`: id, workspaceId, title, format, audience, language, visualStyle, rightsProfile, status, currentBibleVersion
- `SeriesBible`: id, projectId, version, worldRules, characters[], locations[], styleGuide, referenceAssetIds[], approvedAt
- `Episode`: id, projectId, number, title, synopsis, scriptVersion, targetDuration, status, approvalState
- `ScriptVersion`: id, episodeId, version, text, beats[], createdAt, reviewer
- `Shot`: id, episodeId, sequence, scene, durationTarget, visualDescription, dialogue, camera, motion, characterIds[], locationId, referenceAssetIds[], generationBrief, status
- `Asset`: id, projectId, type, title, canonKey, version, parentAssetId, storageKey, mimeType, dimensions, duration, checksum, provenance, rightsStatus, licenseNotes, approved, tags[]
- `GenerationJob`: id, shotId/assetId, providerId, model, mode, requestRef, status, attempt, providerJobId, startedAt, finishedAt, errorCode, quotaGate, outputAssetIds[]
- `ProviderConfig`: id, providerId, enabled, environment, endpoint, modelAllowlist[], secretRef, freeQuotaVerifiedAt, rightsReviewedAt, lastTestAt
- `Timeline`: id, episodeId, version, tracks[], shotOrder[], audioTrackRefs[], captionRef, renderProfile
- `QAResult`: id, episodeId, version, checks[], severity, findings[], passed, reviewer
- `Approval`: id, targetType, targetId, version, approver, decision, notes, timestamp
- `WorkflowRun`: id, entityType, entityId, workflowName, currentStep, state, retries, eventLogRef
- `AuditEvent`: id, actor, action, entityType, entityId, timestamp, safeMetadata

All records need stable IDs, timestamps, optimistic concurrency/version handling, and workspace/project access checks. Store media bytes in R2; store metadata and storage keys in D1. Never store provider secrets in D1 plaintext, client bundles, prompt exports or logs.

## 5. Workflow and state machine

### Shot lifecycle
`draft → brief_ready → approved_for_generation → queued → generating → generated → selected → continuity_review → approved_for_edit → assembled → qa_pending → qa_passed → editorial_approved → release_ready → released`

Terminal/exception states: `failed`, `cancelled`, `needs_revision`, `rights_hold`, `quota_blocked`.

Rules:
- A generation request must pass reference, rights, quota, provider-enabled and user-approval gates.
- Retry only transient failures; bounded retries with exponential backoff and idempotency key.
- Provider callbacks/polling must not create duplicate assets/jobs.
- Any edit to a shot brief or canon reference increments version and invalidates downstream review as appropriate.
- Rights hold, quota block, or failed QA stops downstream release.
- Release is a human-approved action and produces a versioned package/manifest.

### Episode workflow
`concept → bible/script → storyboard → shot_briefs → asset_generation → shot_review → assembly → qa → editorial_review → release_package`

Workflow steps are durable, observable, restartable and individually retryable. Human review is an explicit pause/resume state—not a prompt to the model to “approve itself.”

## 6. Internal API contract (v1)

Base path: `/api/v1`; JSON; authenticated; workspace-scoped; standard error envelope:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Readable explanation", "requestId": "req_..." } }
```

### Projects / bible / episodes
- `GET /projects`, `POST /projects`, `GET /projects/:id`, `PATCH /projects/:id`
- `GET /projects/:id/bible`, `POST /projects/:id/bible/versions`, `POST /bible/:version/approve`
- `GET /projects/:id/episodes`, `POST /projects/:id/episodes`
- `GET /episodes/:id`, `PATCH /episodes/:id`, `POST /episodes/:id/script/versions`
- `GET /episodes/:id/shots`, `POST /episodes/:id/shots`, `PATCH /shots/:id`, `POST /shots/:id/reorder`

### Assets / generation
- `GET /projects/:id/assets`, `POST /assets`, `GET /assets/:id`, `POST /assets/:id/versions`, `POST /assets/:id/approve`
- `POST /shots/:id/generation-jobs` — create job; requires idempotency key and explicit mode `live|mock|manual`
- `GET /generation-jobs/:id`, `POST /generation-jobs/:id/cancel`, `POST /generation-jobs/:id/retry`
- `GET /providers`, `GET /providers/:id/status`, `POST /providers/:id/test`
- `PATCH /providers/:id/config` — config metadata only; secrets managed through secure environment/secret store, never returned by GET.

### Timeline / QA / approvals
- `GET /episodes/:id/timeline`, `PUT /episodes/:id/timeline`
- `POST /episodes/:id/assembly-jobs`, `GET /assembly-jobs/:id`
- `POST /episodes/:id/qa-runs`, `GET /qa-runs/:id`
- `POST /approvals`, `GET /approvals?entityType=&entityId=`
- `POST /episodes/:id/release-packages`, `GET /release-packages/:id`
- `GET /workflow-runs/:id`, `GET /projects/:id/audit-events`

For media upload/download use short-lived signed URLs or an authenticated proxy; validate MIME, size, checksum and workspace ownership. Apply rate limits and CSRF/CORS controls as relevant. API docs must identify implemented vs planned endpoints and include request/response examples, auth, errors, pagination and idempotency.

## 7. Provider adapter contracts

Provider-neutral interfaces:

```ts
type ProviderMode = "live" | "mock" | "manual";
type JobState = "queued" | "running" | "succeeded" | "failed" | "cancelled";

interface ImageProvider {
  id: string;
  generate(input: ImageRequest, ctx: ProviderContext): Promise<ProviderJob>;
  edit?(input: ImageEditRequest, ctx: ProviderContext): Promise<ProviderJob>;
  getJob(jobId: string, ctx: ProviderContext): Promise<ProviderJob>;
}

interface VideoProvider {
  id: string;
  generateShot(input: VideoShotRequest, ctx: ProviderContext): Promise<ProviderJob>;
  getJob(jobId: string, ctx: ProviderContext): Promise<ProviderJob>;
  cancel?(jobId: string, ctx: ProviderContext): Promise<void>;
}

interface AudioProvider {
  id: string;
  generateVoice?(input: VoiceRequest, ctx: ProviderContext): Promise<ProviderJob>;
  generateMusic?(input: MusicRequest, ctx: ProviderContext): Promise<ProviderJob>;
  generateSfx?(input: SfxRequest, ctx: ProviderContext): Promise<ProviderJob>;
  getJob(jobId: string, ctx: ProviderContext): Promise<ProviderJob>;
}

interface ProviderContext {
  mode: ProviderMode;
  idempotencyKey: string;
  projectId: string;
  rightsProfile: string;
  quotaApproved: boolean;
  secretRef?: string; // resolved server-side only
}
```

Every adapter normalizes provider-specific responses into CALYVERNE job/asset records. Persist provider, model, request version, source/reference asset IDs, timestamps, generation parameters, output checksum, rights review, and failure details. Keep provider raw payloads minimal and scrubbed.

## 8. Agnes AI adapter — preferred first video candidate, not verified integration

Publicly documented API base URL: `https://apihub.agnes-ai.com/v1`. OpenAI-compatible chat route is documented as `POST /v1/chat/completions`; image generation route `POST /v1/images/generations`; video generation route `POST /v1/videos`; async result polling uses the returned `video_id` with `GET /agnesapi?video_id=...`.

Model candidates listed in the current public catalog:
- `agnes-2.5-flash` — chat/vision/reasoning; use only for planning/analysis where applicable.
- `agnes-image-2.1-flash` — image generation/editing candidate.
- `agnes-video-v2.0` — text-to-video, image-to-video and keyframe/multi-image candidate.

Implementation requirements:
1. Adapter lives server-side; API key in secret store/Worker secret, never browser.
2. Configurable model allowlist, endpoint, timeout, polling/backoff, maximum clip length/resolution and concurrency.
3. Validate provider payload schema, reference-image permissions, size and format before dispatch.
4. Record provider job ID and poll status with bounded retry; map outputs to R2 assets after verified download.
5. On 429/quota exhaustion, transition to `quota_blocked`; do not auto-upgrade, buy credits or retry endlessly.
6. On unsupported mode, timeout or provider failure, surface normalized error and offer mock/manual fallback.
7. Test with one low-risk pilot shot only after account access, commercial terms, data handling, output rights, free quota and user approval are confirmed.

**Not verified:** actual live account/API key, successful request, exact current free quota, commercial license/ownership terms, input retention/privacy, full character continuity, guaranteed audio track, dedicated standalone voice/music/SFX endpoints. Do not mark adapter as production-ready until those are checked and a real integration test passes.

## 9. Genspark Media Studio adapter / assisted mode

Treat Genspark Media Studio as an optional external media tool or human-assisted provider route—not the Production OS and not automatically an API integration.

- User may export/import media through an explicitly documented manual flow.
- API automation is disabled until an official endpoint, auth method, commercial rights and quota are verified.
- UI capabilities do not prove API availability.
- Credits and video/audio/3D generation can consume account quota or paid credits; no paid usage without approval.
- Record source tool, operator, date, prompts/brief version, references, output file checksum and rights review in asset provenance.

## 10. Media assembly and export

Separate media worker handles:
- Validate and normalize clips, images, frame rates, audio sample rates and aspect ratio.
- Assemble approved shots in timeline order; trim to target durations; add transitions only when specified.
- Mix dialogue, music, ambience and SFX on separate tracks; ducking/limiter and loudness checks are configurable.
- Generate captions/subtitles from approved script or verified transcription; maintain language and timing metadata.
- Export preview and master using named profiles; retain source assets and render manifest.
- Create checksum, duration, resolution, codec, audio channel and QA report.

Do not run FFmpeg heavy jobs inside a short-lived request handler. Use a separate worker/container or a verified external rendering environment. No paid compute activation without approval.

## 11. QA, rights, privacy and security

Automated checks should cover:
- Missing/duplicate shots, invalid asset refs, empty audio, clip duration, aspect ratio, frame rate, codec, subtitle mismatch.
- Canon violations: character design, costume, color palette, location, props, visual tone.
- Script-to-shot coverage and dialogue/audio sync where technically testable.
- Rights metadata absent, reference asset restricted, provider terms unreviewed, or AI disclosure/platform policy needed.
- Secrets in prompts/logs, unsafe upload types, excessive file size, access control and signed URL expiry.

Human gates:
- approve series bible and core canon;
- approve generation brief and references before external submission;
- select/approve generated assets;
- approve final edit, rights checklist and release package.

Never state that a model’s QA is legal clearance. Store findings, reviewer and decision; unresolved high-severity issues block release.

## 12. Build phases and acceptance criteria

### Phase A — app foundation
- Responsive dashboard, auth boundary, project/episode/shot CRUD, D1 migrations, R2 metadata/upload abstraction.
- Demo seed for THE LAST LIGHTKEEPER pilot; clearly labelled fictional sample data.
- Unit tests for validation, access checks, state transitions and migrations.

### Phase B — production workflow
- Series bible/versioning, shot board, asset canon and provenance.
- Durable workflow run, event log, retry/idempotency, manual approval pause/resume.
- Mock and manual provider modes fully usable without external API spend.

### Phase C — provider adapters
- FLUX/Workers AI adapter only after model access, current quota, license and output flow are confirmed.
- Agnes video adapter behind feature flag; one-shot integration test, poll, download, R2 persist, provenance.
- Genspark manual import path; separate audio adapter only after real API/provider verification.
- Adapter contract tests and failure/quota simulation.

### Phase D — assembly and QA
- Separate media worker; deterministic shot assembly, audio tracks, captions, render manifest.
- QA dashboard and blocking rights/technical checks.
- Preview render with human approval; export is not auto-published.

### Phase E — pilot proof
- Produce one pilot shot using a verified provider or clearly labelled manual/mock path.
- Assemble a short preview from approved real media.
- Validate continuity and technical export; log all unresolved rights/provider limitations.
- Do not claim completed episode, production-grade automation, or launch until actual evidence supports it.

### Definition of done
A feature is done only when code exists, tests pass, UI and API behavior match docs, error states are handled, provider mode is visible, data persists, access/rights gates work, and the feature has been exercised in the target environment. “Blueprint,” “mock,” “manual,” “API planned,” and “live tested” are separate statuses.

## 13. Builder handoff / immediate work

1. Inspect the existing repository and Manus build output; reuse work rather than creating a parallel app.
2. Turn this contract into an implementation checklist and identify existing code, missing code, mock-only paths and blockers.
3. Build core CRUD, state machine, asset provenance and dashboard before external generation.
4. Add provider-neutral interfaces and mock/manual paths before provider-specific API code.
5. Implement Agnes only behind a disabled-by-default feature flag and quota/rights gates.
6. Add tests, migrations, setup guide, environment variable example without secrets, API reference and local/free-tier run instructions.
7. Report actual files, tests, commits, deployed URLs (if any), live provider test evidence and remaining blockers. Never fabricate deployment or API test results.
