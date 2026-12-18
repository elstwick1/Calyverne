# CALYVERNE Full AI Video Production OS — Build Specification

Status: Architecture and implementation brief. Project: CALYVERNE, AI-native media, original IP and production venture. Repository: elstwick1/calyverne. Approach: own the production operating system; integrate replaceable AI providers; Rp0-first; no paid resource, credit, service, domain, or deployment without explicit approval.

## 1. Product objective
Build a production system managing a project from concept to reviewed, export-ready video and release package. It must be more than a prompt generator or dashboard sending users to unrelated tools.

Workflow: research and concept; creative direction/story/IP/world/character bibles; script/storyboard/shot list/production plan; reference and asset creation; provider-based video/image/voice/sound generation; media assembly/editing/subtitles/audio/render; continuity, technical, editorial and rights QA; human approval/versioning/export/release; feedback and production metrics.

First proof: THE LAST LIGHTKEEPER — “The Lantern That Remembered”, initially a short-form ~60-second pilot. This is a target, not a claim that a finished film exists.

## 2. Build vs integrate
### CALYVERNE-owned (build)
- Production Hub and project UX.
- Project/episode/sequence/shot/asset data model.
- Production workflow/state machine.
- Creative/IP memory, canon, version and approval rules.
- Asset registry, reference relationships and continuity tracking.
- Provider abstraction, routing, job status, retries and error handling.
- Media assembly plan and export orchestration.
- QA checklist, rights/provenance ledger and release gates.
- Production metrics and feedback loop.
### Existing components (integrate)
- LLM inference, image/video generation, voice/music/SFX where terms allow.
- FFmpeg for media processing/rendering.
- Optional external editor for human finishing.
- Optional automation and research integrations.
Do not train a foundation video model or build general-purpose model serving in MVP. Provider models are replaceable engines; CALYVERNE’s differentiated assets are IP, production logic, continuity, orchestration, data, QA and distribution.

## 3. Target architecture
- Frontend: responsive production dashboard; phone-friendly review/approval and desktop-friendly production views.
- API/control plane: TypeScript API and job coordination. Cloudflare Workers may host lightweight functions subject to platform limits.
- Database: D1 for metadata and workflow state.
- Object storage: R2 for assets, references, previews and exports; verify quotas, size limits and terms before production.
- Workflow orchestration: LangGraph for stateful agent workflows and pause/resume/human approval; keep business data and provider adapters in CALYVERNE.
- Media worker: separate environment for FFmpeg and heavy work. Do not assume Workers are long-running render machines. Start with local/manual or available free compute; no paid provisioning without approval.
- Provider layer: typed adapters behind a common interface.
- Secrets: secure environment/vault; never commit keys, cookies, personal data, private contracts or paid credentials.
- Observability: job logs, provider metadata, retries, failures, timings, QA and approvals.

## 4. Workflow states
Project: idea → brief → development → preproduction → ready_for_assets → in_production → assembly → qa → needs_revision | approved → export_ready → released → archived.
Shot: planned → prompt_ready → reference_ready → queued → generating → generated → selected → assembled → qa_pass | qa_fail → approved.
Asset: briefed → generated_or_imported → provenance_recorded → reviewed → approved → archived.
Rules: validate transitions; unique job IDs; retryable failures; human review is a first-class state; never auto-publish without explicit release approval; provider failure must not lock project to a vendor.

## 5. Core data entities
Minimum entities: projects (title/logline/format/audience/status); ip_properties (canon/world/character/visual bibles); episodes (script version/runtime/status); sequences (order/purpose/location/continuity); shots (order/duration/type/camera/action/dialogue/prompt/references/provider preference/status/selected asset); assets (type/storage key/version/source/provider/model/prompt hash/provenance/rights/review); generation_jobs (provider/model/request/status/attempts/errors/timestamps); provider_registry (capabilities/access/pricing/rights/notes); qa_reviews (checklist/results/decision/issues); rights_records (source/license/commercial use/attribution/evidence/status); approvals (gate/reviewer/decision); renders (timeline/preset/output/status/QA); release_packages (master/thumbnail/title/description/captions/credits/disclosure/platform checklist).
Use migrations, foreign keys, constraints and indexes. Never store video blobs in D1; store keys and metadata.

## 6. Provider adapter contract
Implement capabilities(), validateRequest(input), estimateUsage(input) (unknown if unavailable), submitGeneration(input), getJobStatus(jobId), retrieveResult(jobId), cancelJob(jobId) when supported, normalizeError(error), termsAndRightsStatus().
Capability records include image/video/audio; generation modes; duration/aspect/resolution/input limits; reference consistency; API/account access; free quota and last-checked date; price and approval gate; commercial terms/source; retention/privacy; limitations and QA risks.
Evaluate Veo/Flow, Kling, Runway and Wan/ComfyUI, but do not label any free, commercially cleared, account-accessible or production-ready until checked. Route by capability, quality, continuity, latency, terms, access and approved budget.

## 7. Agent roles
1 Creative Director: brief, audience, tone and acceptance criteria.
2 Story/IP Agent: narrative consistent with canon.
3 Preproduction Agent: script breakdown, storyboard descriptions, shot list and asset needs.
4 Continuity Agent: character/world/style and cross-shot checks.
5 Production Planner: dependencies and generation requests.
6 Provider Execution Service: deterministic job submit/status/retry, not an LLM free-form action.
7 Editorial/Assembly Planner: timeline manifest and edit suggestions.
8 QA Agent: evidence-backed technical/creative checks, pass/fail/needs-human.
9 Release Agent: metadata/checklist only; cannot publish without human approval.
Use schema-validated structured outputs and version prompts/models.

## 8. Media pipeline
Maintain a provider/editor-independent timeline manifest. Normalize duration, frame rate, resolution, codec and audio metadata. Use FFmpeg for trim/concat/scale/pad/crop/frame-rate normalization/audio mix/voice levels/subtitles/format conversion/final encode. Treat complex compositing, character repair and advanced animation as optional—not guaranteed. Render preview first, QA, then final master. Preserve source assets, selected versions and render outputs separately. Keep reproducible manifests/logs. Verify FFmpeg build and LGPL/GPL obligations before distributing binaries or bundling it.

## 9. QA and rights
Automated checks: missing/duplicate shots/assets; aspect ratio/duration/fps/audio stream; clipping/black frames/missing audio/subtitle timing/export; continuity flags; script mismatch; provenance/license fields; release checklist.
AI QA is advisory. Human approval required for canon/story, final creative selection, uncertain rights, sensitive depictions and final release.
Rights enum: unknown | personal_only | commercial_allowed | restricted | review_required | rejected. Never infer commercial permission from free plan, open access, model license or generated output alone. Verify provider terms and asset license separately.

## 10. Rp0-first and access policy
No paid credits, subscriptions, APIs, domains, storage upgrades, actors or paid infrastructure without explicit approval. Provider status must distinguish free_verified, free_limited, trial_or_one_time, paid_only, self_hosted and unknown. State quota/reset/restrictions/date. On free limit, pause and offer options; never silently use paid provider. Mock adapters and fixture assets must allow core development without credits. Android-first review and approvals; heavy rendering may be separate but should not force repeated manual file shuttling.

## 11. MVP acceptance criteria
1 Create project/episode/sequence/shot records.
2 Store/version script, bible, storyboard and references.
3 Convert script to structured shot list and asset checklist.
4 Mock provider jobs work end-to-end without paid credits.
5 Real adapter only after access, quota and rights verified or explicitly approved.
6 Track jobs, failures, retries and selected outputs.
7 Produce timeline/assembly manifest from approved shots.
8 Run FFmpeg on available environment; if unavailable, mark render blocked and provide reproducible plan—never claim success.
9 Produce preview and machine-readable QA report.
10 Human approval before final render/release.
11 Record provenance and rights.
12 Keep secrets out of Git; document setup/operations.
13 Evaluate pilot quality, time, cost, continuity and repeatability before scaling.

## 12. Build phases
Phase 0 repo/docs/code audit; preserve existing work and identify docs-only versus implemented. Phase 1 foundation: migrations, CRUD, state machine, storage abstraction, responsive hub, mock provider/fixtures. Phase 2 creative/preproduction: brief, canon, script versions, storyboard, shot planning. Phase 3 provider router: adapter, registry, job queue/status/retry, access/cost/rights gates. Phase 4 media assembly: timeline, FFmpeg worker/CLI, preview, audio/subtitles, export presets/logs. Phase 5 QA/rights/release. Phase 6 pilot. Phase 7 optimize continuity, asset reuse, provider choices and unit economics.

## 13. Engineering guardrails
Use test-driven development for behavior. Inspect repo before editing; don't overwrite/delete existing work. No production data mutation without backup and explicit approval. No CI/CD or paid deployment unless approved; prefer local tests/manual deploy first. Public repo excludes credentials, private contracts and personal records. Use .env.example placeholders only. README must explain architecture, setup, tests, limitations and next steps. Report verified implementation, test results, blockers and remaining work separately.

## 14. Immediate order
1 Audit repo and docs 01–25.
2 Add this spec as docs/26-full-ai-video-production-os-build-spec.md.
3 Add concise architecture decision record and build roadmap.
4 Update README docs index without deleting existing sections.
5 Begin Phase 1 only after repo structure is inspected and current work preserved.
6 Do not claim a finished production engine until code, tests and real render path are verified.
