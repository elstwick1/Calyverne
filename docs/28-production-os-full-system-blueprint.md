# CALYVERNE Production OS — Full System Blueprint & Implementation Contract

**Status:** System-wide implementation blueprint, not proof of deployed code  
**Decision:** CALYVERNE owns the production OS, workflow, creative/IP canon, orchestration, assets, assembly, QA, rights and business. External AI models and compute are replaceable execution providers.  
**Operating policy:** Rp0-first. No paid API, credits, actors, storage upgrades, compute, subscription, domain, publishing or auto-recharge without explicit user approval.  
**Pilot:** THE LAST LIGHTKEEPER — “The Lantern That Remembered”, target ~60-second short.

## 0. Non-negotiable product truth

Build a usable production application—not a prompt wrapper, mock dashboard presented as real, AI-content farm, or collection of disconnected vendor tools.

CALYVERNE owns the system and long-term value: project data, story/IP canon, shot plans, approved assets, provider-independent manifests, rights evidence, review history and distribution intelligence. External AI vendors supply replaceable capabilities.

Every status must be truthful:
- **Implemented + tested:** code exists and tests or documented manual validation passed.
- **Implemented, unverified:** code exists; validation is pending.
- **Specified:** design/docs only.
- **Mock/demo:** simulated provider or fixture, never live generation.
- **Blocked:** requires access, hardware, account, terms review or approval.
- **Manual:** human/tool action outside the app.
Never describe specified or mocked features as live, autonomous, production-ready or commercially cleared.

## 1. Product scope and users

Internal users first: Founder/Executive Producer; Creative Director/Story Editor; Producer; Artist/Animator/Editor; Rights & QA Reviewer; Audience/Distribution Operator. One person may hold multiple roles, but permissions remain explicit.

Build internal production capability first. A multi-tenant creator/studio product, billing, marketplace or enterprise feature set is considered only after CALYVERNE repeatedly produces a pilot and a second episode.

## 2. Functional modules

1. **Portfolio & Production Hub:** projects, progress, blockers, failed jobs, approvals, release readiness, recent activity and verified usage/cost.
2. **IP / Series Bible:** logline, themes, tone, audience, canon rules, world locations, character profiles, props, visual grammar and change history.
3. **Story Development:** briefs, idea cards, outlines, script drafts, version comparison, editorial notes and human lock.
4. **Preproduction:** scene breakdown, storyboard cards, shot list, runtime estimate, production mode, dependency graph and asset checklist.
5. **Asset Library:** references, character sheets, backgrounds, props, keyframes, generated media, audio, subtitles and exports; stable IDs, versions, source and rights.
6. **Production Queue:** shot/asset jobs, provider choice, validation, status, retries, errors, pause/cancel where supported, quota/spend gate and human selection.
7. **Provider Registry & Router:** adapter catalog, capabilities, access state, cost, terms, retention, quality constraints and verification date.
8. **Continuity Workspace:** approved character/location/prop references, shot-to-canon links, scene state, visual/voice constraints and drift flags.
9. **Editorial & Assembly:** timeline manifest, shot order, trims, transitions, dialogue, ambience, SFX, music, captions, aspect ratio and render presets.
10. **Render & Export:** preview, final master, vertical/horizontal versions, checksums, logs, reproducible source manifest and export status.
11. **QA & Review:** technical, story, visual, audio, continuity, rights, policy, disclosure and release checks; evidence and review decisions.
12. **Rights & Provenance:** source, license/terms evidence, consent, provider output conditions, attribution, territory/expiry/restrictions and audit history.
13. **Release Package:** master, thumbnail, title, description, captions, credits, disclosure, platform checklist and release authorization.
14. **Audience & Learning Loop:** release metrics, feedback, creative hypotheses and next-episode experiments.
15. **Operations & Admin:** secrets, feature flags, adapter health, logs, error queue, backup/export, migrations and role access.

## 3. Navigation and screen contracts

Create a responsive, premium editorial-cinematic UI: restrained theme, clear hierarchy, readable typography, phone-friendly review/approval and desktop-friendly production. Avoid generic AI SaaS gradients and clutter.

Main navigation: Home; IP & Series; Episodes; Scripts & Storyboards; Shots / Production Queue; Asset Library; Timeline / Assembly; QA & Rights; Release Packages; Audience Analytics; Providers & Settings; Activity / Audit Log.

- **Hub:** project progress, stage blockers, shots awaiting review, approval inbox, latest assets, provider access/spend gates and next action.
- **Project/Series:** brief, creative goals, format, audience, canon, ownership/licensing note, stage and episodes.
- **Episode:** script versions, runtime, scenes, shot coverage, asset readiness, production progress, reviews and exports.
- **Shot Detail:** story purpose, emotional beat, action, framing, camera, duration, characters/props/location, canon refs, visual mode, brief, provider settings, source assets, job history, output gallery, QA, rights and selected version.
- **Asset Detail:** preview, ID/type/version, source brief, provider/model, references, hash, provenance, license, usage links, approval and superseded versions.
- **Provider Settings:** capabilities, connection/test state, free/paid/unknown access, usage estimate, terms/date, retention, enabled mode and spend approval. Secret values never shown after save.
- **Timeline:** shot order, audio/subtitle cues, expected duration, missing media warnings, render profile and manifest export.
- **Review Inbox:** creative, continuity, technical, rights or release decisions; approve, reject, request changes or rights hold with reason.
- **Release Gate:** unknown rights, missing human approval, QA failure or missing disclosure blocks release. Publishing is never automatic by default.

## 4. Reference architecture

User/UI → CALYVERNE API/control plane → domain services → validated workflow graph → job queue → provider adapter or local/manual task → normalized result → asset/provenance registry → review gate → timeline/assembly worker → QA → release package → human release decision.

### Technology direction
- Web app: TypeScript, responsive UI, component system and validated forms.
- Control plane: Cloudflare Workers-compatible TypeScript; no heavy render in request handlers.
- Metadata: D1 with migrations, foreign keys, indexes and audit records.
- Media: R2 abstraction; current quotas/account limits must fit; no paid upgrade without approval.
- Workflow: LangGraph for resumable orchestration and human interrupt points. Domain rules stay outside model prompts.
- Heavy media: separate worker/CLI/local environment using FFmpeg, Blender or licensed tools. Workers are not long-running video render machines.
- Provider integrations: typed, isolated adapters; vendor schema and keys never leak into domain entities.
- Auth: Clerk Production Google-only if already approved/configured; otherwise clearly marked local auth stub. Never invent auth success.
- Secrets: environment/secret store; .env.example contains placeholders only.
- Observability: structured logs, job correlation IDs, retry counts, error classes, latency, spend and rights events.
- Repo-first development: local tests and manual deploy; no paid deployment or CI/CD assumption.

Start as a modular monolith with clear interfaces; split into services only when measured need exists. Domain boundaries: project, canon, script, preproduction, shot, asset, provider registry, generation orchestration, jobs, continuity, timeline, render, QA, rights, approvals, release, analytics and audit.

## 5. Canonical data model

Use UUID/ULID IDs, UTC timestamps, foreign keys, indexes, version history and audit trails. Media files live in object storage; DB stores metadata and keys.

Entities/tables:
- users, roles, user_role_assignments, workspaces
- projects (brief, format, audience, status, owner)
- ip_properties (series identity, canon version, rights owner/status)
- canon_entities (character/location/prop, stable slug, canonical attributes)
- canon_versions (entity, version, approved description/reference, change note, reviewer)
- episodes (project, number, title, logline, runtime, status)
- script_versions (episode, content, format, version, status, lock actor/time)
- scenes (episode, order, location, time/state, story beat)
- shots (scene, order, purpose, emotional beat, action, framing, camera, duration, mode, status, selected asset)
- shot_canon_links (shot/entity, constraints, required/optional)
- assets (type, title, storage key, MIME, size, hash, source, status, current version)
- asset_versions (asset, version, brief/prompt, provider/model, seed/reference, provenance, license, reviewer)
- asset_relationships (derived-from, reference-for, variant-of, used-in, supersedes)
- generation_jobs (shot/asset, provider, model, normalized request, status, attempts, correlation ID, times, error)
- provider_registry (adapter key, capability JSON, access, cost, terms/date/source, enabled flag)
- provider_credentials_metadata (secret reference only, scope and last validated; never the secret)
- usage_records (provider/job, units, estimated/actual cost, currency, quota, approval)
- timeline_manifests (episode, version, JSON manifest, validation, checksum)
- render_jobs (manifest, profile, worker, status, output, logs, error, timestamps)
- qa_runs, qa_checks, qa_findings (rule, evidence, severity, result, reviewer)
- rights_records (asset, source, license, terms/date/URL, commercial status, attribution, restrictions, evidence, reviewer)
- consent_records (voice/likeness permission, scope, expiry, evidence pointer, restricted access)
- approval_requests, approval_decisions (gate, target, reviewer, decision, reason, timestamp)
- release_packages (episode, version, master, thumbnail, metadata, captions, credits, disclosure, checklist)
- release_records (human approver, platform, URL/ID, time, status; manual by default)
- performance_snapshots (release, platform, metric, value, window, source)
- activity_events, system_logs, feature_flags, backup_records

Private consent documents/contracts must not enter public Git. Use templates and non-sensitive sample records only.

## 6. State machine and approval gates

Project lifecycle: idea → brief → development → preproduction → production_ready → in_production → assembly → qa → review → export_ready → release_approved → released → archived. Branches: blocked, needs_revision, paused, cancelled.

Shot lifecycle: draft → brief_ready → references_ready → queued → generating → generated → technical_check → creative_review → approved → assembly_ready → assembled → final_review → released. Hold/failure states: failed, blocked, needs_revision, rights_hold, rejected.

Rights lifecycle: unknown → evidence_pending → review_required → approved_for_scope | restricted | rejected. Unknown or merely “free” assets cannot pass commercial release.

Required gates: script/canon lock; key design/reference approval; shot output selection; audio/music rights and consent; final cut approval; final rights/policy/disclosure; release authorization.

Every transition is validated and logged with actor, timestamp, reason and evidence. Agents may propose and gather evidence; only authorized human roles approve. Corrections create new approval records rather than erasing history.

## 7. Workflow orchestration

Use LangGraph nodes with typed input/output, dependencies, checkpointing, idempotency and bounded retries.

Episode workflow:
1. Receive approved brief and canon snapshot.
2. Draft outline/script; show diff and request human lock.
3. Break into scenes/shots; validate coverage and runtime.
4. Generate asset needs and canon links.
5. Prepare references/asset briefs and request approval.
6. Build shot batch; verify capability, access, terms, quota and cost gate.
7. Submit only after validation and required spend approval.
8. Poll/callback provider; normalize output, record provenance and version.
9. Run technical QA and continuity heuristics.
10. Human review selects output or requests revision.
11. Build provider-independent timeline manifest from approved shots/audio.
12. Assembly worker renders preview; verify output/logs.
13. QA report; human full-cut and rights review.
14. Build release package and disclosure/metadata.
15. Human release authorization; publish manually or via separately approved integration.
16. Capture performance and feed learnings into next creative hypothesis.

Reliability: idempotency keys and correlation IDs; bounded transient retries; no paid retry without cost check; tolerate duplicate/out-of-order callbacks; retain failed request/error/partial output; cancellation only when supported; persist human approval interrupts; validate all model outputs against schemas and business rules.

## 8. External provider adapter contract

Common interface:
- getCapabilities()
- validateInput(request)
- estimateCost(request) → amount or unknown, never assumed zero
- checkAccess() → verified, unverified, unavailable, requires approval
- getTermsEvidence() → URL/version/date/status
- submit(request, idempotencyKey)
- getStatus(providerJobId)
- getResult(providerJobId)
- cancel(providerJobId), if supported
- normalizeError(error)
- normalizeOutput(result) → CALYVERNE asset metadata/file reference
- healthCheck()

Capability schema: modality; model/version; text/image/reference inputs; duration/resolution/ratio/formats; edit/extend support; consistency features; rate/quota; API availability; region/account limits; cost units; commercial-rights status; retention/training; watermark; quality limitations; verified date.

Modes: mock, local, free_verified, free_unverified, paid_approval_required, disabled. Default mock/disabled. Paid mode remains blocked until explicit approval of provider, purpose and maximum spend. Never auto-fallback from free to paid. No provider-specific terms or credentials hardcoded into prompts/public docs.

## 9. Media assembly contract

Provider-independent manifest includes episode/version/runtime; frame rate/resolution/aspect/color/audio; shot order/source asset version/in-out/duration/transition; dialogue speaker/source/timing/gain; ambience/SFX/music source/license/levels; subtitle language/style/timing; credits/disclosure; output profiles/filenames.

Render worker:
1. Verify files, hashes, rights and selected versions.
2. Normalize clips/stills to target profile.
3. Apply approved trim, crop/scale/pad, frame motion or 2.5D instructions where supported.
4. Assemble timeline and transitions.
5. Mix audio and captions.
6. Generate preview and render log.
7. Run media probes and technical QA.
8. Export final only after human cut approval.
9. Save reproducible manifest, tool versions, source hashes and output hash.
10. Preserve sources and prior render versions.

Use FFmpeg as external process where feasible; do not claim a Worker can execute unrestricted long renders. Check tool licenses before bundling binaries. Complex animation/compositing may remain in Blender/editor and be marked manual until automated.

## 10. QA, continuity and safety

Automated checks: schema and legal transitions; file existence/readability/size/MIME; hash/version and manifest references; shot order/duration/missing/duplicate shots; resolution/fps/aspect/codec; black/frozen frame heuristics; audio stream/clipping/silence; subtitle timing; playback/checksum/export naming; rights/consent/attribution/disclosure; critical findings block release.

Human creative review: narrative clarity, emotional intent/pacing, canon and character identity, costume/prop/geography, camera/movement, audio performance, visual artifacts, third-party likeness/marks, harmful or unsuitable content, originality and audience fit.

QA results: pass, fail, warning, needs_human, each with evidence and reviewer. AI critique is advisory—not creative or legal approval.

## 11. Rights, privacy and responsible AI

For every asset/release record source/creator/provider; brief/prompt and references; model/version/date; output license and commercial evidence; terms URL/version/date/reviewer; third-party content/marks/likeness/voice flags; consent scope/expiry; attribution/disclosure; usage limits; retention/training/privacy settings.

Rights states: unknown, personal_only, commercial_allowed_for_scope, restricted, review_required, rejected. Never infer rights from price, free access, output ownership language alone, or open-source label. Evidence is not legal advice.

Privacy: least privilege, private consent/contracts, access logs, retention/deletion controls, no credentials in prompts/logs, minimize data sent to providers and require approval before uploading private material.

## 12. Security and operations

Authenticated routes and server-side role enforcement; validate/sanitize user and provider input; treat provider/reference text as untrusted; separate secret references from config; redact tokens/private URLs; restrict upload types/sizes; validate media; use limited-access URLs; rate-limit generation and prevent duplicate spend; audit canon/script locks/approvals/provider settings/rights/release.

Version migrations; backup/export and test restore. No production DB mutation without backup and explicit approval. No paid hosting/storage/provider/deploy without approval. No CI/CD by default; local tests/manual deployment. Recovery and RPO/RTO claims only after tested. Feature flags for incomplete/unverified features.

## 13. Rp0-first policy

Every feature has a no-spend path: mock adapter and fixtures; local scripts/schemas/tests; manual provider use only if access/terms permit; verified free tier only after current quota/access/retention/commercial terms check. Pause when cost, quota or terms are unknown. No auto-purchase, paid fallback, auto-recharge or hidden billing.

Approval must identify provider/service, purpose, maximum cost, billing model and duration. Record usage and spend. If zero-cost status is not verified, mark unknown. Build internal workflow first; no SaaS optimization before a repeatable pilot.

## 14. Implementation sequence and acceptance

### Phase 0 — Audit and preserve
Inspect docs 01–28, repo structure, code, deploy and tests. Record docs-only, implemented, tested, broken and absent. No overwrite/deletion.

### Phase 1 — Domain foundation
App shell/navigation/auth boundary; migrations and typed entities; project/series/episode CRUD; canon/script versioning; activity log; clearly labeled sample pilot.
Acceptance: persistent CRUD, repeatable migrations, validation/tests pass, no provider calls or paid spend.

### Phase 2 — Preproduction & shots
Script versions/lock; scene/shot breakdown/runtime; canon links; asset checklist/storyboard; state machine/review inbox.
Acceptance: locked script yields validated shots; revisions retain history; blocked states visible.

### Phase 3 — Asset registry & rights
Storage abstraction and mock/local path; asset/version/relationship registry; provenance/rights forms; approvals/release blockers.
Acceptance: commercial clearance requires evidence and authorized review; approved originals are never overwritten.

### Phase 4 — Provider mock & jobs
Registry, typed adapter, mock provider, queue/status/retry, normalized outputs, idempotency/logs, cost/access/rights gates.
Acceptance: end-to-end mock works; tests prove paid adapters blocked by default and no silent fallback.

### Phase 5 — Real provider evaluation
Verify current API, quota, price, terms, privacy, output limits; document evidence and sandbox tests. Paid services require explicit approval.
Acceptance: adapter enabled only with evidence/approval; output provenance complete; provider swap leaves domain model unchanged.

### Phase 6 — Timeline & render
Manifest schema/validation; worker interface; FFmpeg assembly/audio/subtitles/preview; logs and hashes.
Acceptance: sample media produces reproducible playable preview; absent worker blocks honestly; no false success state.

### Phase 7 — QA & release
Technical QA, findings/review, final-cut approval, metadata/thumbnail/captions/credits/disclosure, manual release record.
Acceptance: release blocked for missing approvals, critical QA or unknown rights.

### Phase 8 — Pilot
Lock THE LAST LIGHTKEEPER pilot script/shot list; create approved character/world/lantern references; produce shot-first batch; assemble/review ~60-second draft; rights/policy audit; final master/release package; record actual time, interventions, quality and cost.
Acceptance: playable episode, evidence-backed QA, complete provenance and repeatable archive. Until then mark in production/not complete.

### Phase 9 — Repeatability/business proof
Produce episode 2 with reusable pipeline; compare quality, time, cost, audience response and reuse. Then decide if creator/studio productization is justified.

## 15. MVP definition of done

MVP complete only when:
1. project → episode → script → scene → shot → asset persists;
2. canon and creative versions are traceable;
3. mock jobs run and failure/retry is visible;
4. adapters are isolated, replaceable and gated;
5. provenance and rights are recorded;
6. human approvals and release holds are enforced;
7. approved shots produce a validated timeline manifest;
8. a real available worker produces playable preview and reproducible logs;
9. technical QA report and creative review are recorded;
10. release package exists but publishing remains human-authorized;
11. tests, setup, limitations and operations docs exist;
12. no paid spend occurred without approval.

## 16. Developer handoff contract

Any builder/agent must inspect current code/docs first and preserve assets; build persistent functionality before polishing mock screens; use TDD for transitions, rights/spend gates, adapters, manifests and release blockers; implement typed schemas and migrations; deliver UI/backend/DB/tests/setup/env example/architecture/operations/issues; identify providers as mock/live-tested/unverified/disabled; report files/commits/tests/deploy status/blockers; never claim live generation, commercial rights, deployment or completed pilot without evidence; enforce Rp0 and explicit approval in code, not docs alone.

## 17. Related documents

- [26 — Full AI Video Production OS Build Specification](26-full-ai-video-production-os-build-spec.md)
- [27 — Production Bottleneck Audit & Rp0-First Stack](27-production-bottleneck-audit-and-rp0-stack.md)
- [15 — The Last Lightkeeper Series Bible](15-first-original-ip-series-bible.md)
- [16 — Pilot Script & Storyboard](16-pilot-script-and-storyboard.md)
- [17 — Character, World & Asset Production System](17-character-world-asset-production-system.md)
- [18 — Production Technical Stack & Pipeline](18-production-tech-stack-and-pipeline.md)
- [23 — Project Management, Data Hygiene & Secret Handling](23-project-management-and-secret-handling.md)

**Truth statement:** This is a complete system blueprint and implementation contract. It does not mean the application, database, provider integrations, render worker or pilot have been built or deployed.
