# CALYVERNE — Production Bottleneck Audit & Rp0-First Stack
**Status:** Architecture and operational plan  
**Date:** 2026-12-17  
**Scope:** Convert CALYVERNE's creative/IP documentation and Production OS spec into a practical first production pipeline, with a clear boundary between local/free capabilities, optional hosted tools, and paid services requiring approval.

> This document is a build-and-validation plan, not evidence that an end-to-end video pipeline has already been deployed or that any provider's current free tier grants commercial rights.

## 1. Executive decision

CALYVERNE's primary bottleneck is **repeatable production throughput with consistent art, acceptable motion/audio quality, and rights-safe output**—not a lack of AI platforms.

The system should be designed as a **hybrid production pipeline**:
1. CALYVERNE owns the story, shot plan, character/world canon, asset records, workflow state, quality gates, edit decisions, provenance and release package.
2. Existing AI/local tools are replaceable production engines for selected assets (images, motion, voice, music/sound), never the source of truth for the IP or workflow.
3. A deterministic media assembly stage combines approved source assets into a timeline, captions, audio mix and export.
4. Human review remains mandatory for story, visual continuity, rights, safety, and publishing until quality and rights checks are demonstrably reliable.
5. The first target is a **60-second proof episode** of *THE LAST LIGHTKEEPER — “The Lantern That Remembered”*, not an unrealistic promise of full unattended studio production.

## 2. Bottleneck map

| Bottleneck | Typical failure | CALYVERNE response | Success evidence |
|---|---|---|---|
| Story-to-shot conversion | Script is too abstract to produce | Shot cards with action, framing, duration, emotional beat, continuity notes | Every scene maps to renderable shots |
| Character consistency | AI changes face, costume, proportions | Character turnaround/reference pack, fixed design descriptors, approved keyframes, image references | Character recognizably consistent across test shots |
| Motion quality | Strange movement, unstable frames | Prefer restrained staging, camera moves, layered 2.5D, selective generated clips | No distracting artifact in accepted pilot |
| Scene continuity | Lighting, scale, geography drift | World/style guide, scene state, reference boards, per-shot continuity checklist | Adjacent shots cut together plausibly |
| Audio | Voice/music mismatch, noisy mix | Separate dialogue, ambience, effects and music; controlled loudness and review | Dialogue intelligible, no clipping, rights ledger complete |
| Editing throughput | Manual work repeated per episode | Shot/timeline manifest and reusable assembly scripts/templates | Repeatable export from structured assets |
| Rights/provenance | Unknown source, unclear commercial license | Asset ledger, provider/license snapshot, consent/voice records, approval gate | No asset shipped with unknown rights status |
| Publishing/discovery | Finished video but no audience | Packaging and distribution workflow, audience experiments, CTA and tracking | Release checklist completed and analytics captured |
| Cost creep | Paid credits used before proof | Rp0 baseline, provider adapter and explicit spend approval | No spend without user approval and cost record |

## 3. Stack recommendation (replaceable components)

### CALYVERNE-owned layer — build ourselves
- **Production Hub:** projects, series, episodes, shot cards, statuses, approvals and release checklist.
- **Canon & creative memory:** character profiles, world rules, palettes, recurring props, story facts, episode continuity and change history.
- **Asset registry:** source, prompt/brief, version, usage, license status, provenance, approval and storage location.
- **Shot orchestration:** dependency tracking, retries, provider selection, queue status, review notes and regeneration history.
- **Provider router:** common adapter interface with capability and cost/rights metadata; no provider-specific assumptions embedded in core.
- **Assembly manifest:** ordered shot list, durations, transitions, subtitle cues, audio stems, aspect ratios and export targets.
- **QA and release gates:** technical checks, continuity/creative review, rights review, disclosure and publishing checklist.
- **Analytics loop:** episode and post-level performance data mapped to creative hypotheses, not vanity metrics alone.

### Existing engines — integrate, don't recreate
- Image generation/editing for concept art, character references, backgrounds and selected frames.
- Video generation for high-value shots where motion is essential and available rights/quality pass review.
- Voice generation or human-recorded voice; preserve source and consent/license records.
- Music and sound libraries or original sound design with documented rights.
- Editing/compositing/rendering tools for deterministic assembly and final export.
- Distribution platforms for hosting and audience discovery.

### Rp0-first candidate workflow
- **Planning and control:** repository Markdown/YAML/JSON as the initial source of truth; later a web UI + Cloudflare Workers/D1/R2 if justified by the pilot.
- **Local image/video experimentation:** open-source/local models only after hardware compatibility, install footprint, model license, quality and commercial use are checked. Do not assume a phone can run a desktop GPU pipeline.
- **Desktop production when available:** Blender for scene/layout/compositing where appropriate; FFmpeg for automated assembly/transcoding; Kdenlive or Shotcut for editorial review and manual correction.
- **Android-first fallback:** prepare assets and shot manifests in repo/cloud; use lightweight browser workflows and an Android editor for review/assembly where feasible. This is a fallback, not a claim that all heavy AI rendering runs on Android.
- **Cloud control plane:** Cloudflare Workers for orchestration/API; D1 for structured metadata; R2 for media assets if current free limits and account terms fit. Heavy rendering must run outside Workers, on a compatible local machine or a separately approved compute provider.
- **Workflow engine:** LangGraph can coordinate stateful creative/production steps, but each node should be auditable and deterministic where possible. Agents propose; validators and human gates approve.

**Important:** Free tiers, availability, API access, queue limits, commercial rights and retention policies change. Verify at the moment of selection. A tool being free to try does not automatically mean its output is cleared for commercial use.

## 4. Production modes: choose per shot

| Mode | Best use | Strength | Risk / constraint |
|---|---|---|---|
| 2D/illustrated still + camera motion | Emotional closeups, establishing shots, quiet scenes | Most controllable and efficient | Can feel static without strong staging |
| Layered 2.5D | Parallax, atmosphere, slow reveal | Adds depth while retaining approved artwork | Layer preparation and compositing effort |
| Procedural/3D scene | Repeatable props, camera angles, spatial continuity | Reusable and deterministic | Modeling/lighting learning curve |
| AI-generated video shot | Dreamlike motion, transformations, complex visuals | Rapid visual exploration | Character drift, artifacts, unpredictable edits and rights checks |
| Mixed live/recorded voice + designed sound | Dialogue-led storytelling | Emotional clarity and edit control | Recording/voice license and audio cleanup |

Use the least expensive mode that satisfies the creative intent. Avoid generating motion simply because a video model is available.

## 5. Shot-first production contract

Every shot must have a structured record with at least:
- episode_id, scene_id, shot_id, shot_order
- story_purpose, emotional_beat, screen_action
- shot_type, camera_motion, composition, duration_seconds
- character_ids, prop_ids, location_id, continuity_constraints
- visual_mode, style_reference_ids, approved_keyframe_ids
- generation_brief, negative_constraints, provider_preference
- source_asset_ids, render_attempts, review_status, review_notes
- dialogue_cue_ids, sound_cue_ids, subtitle_cue_ids
- rights_status, provenance_status, approval_history

### Shot states
draft → brief_ready → references_ready → generation_queued → generated → technical_check → creative_review → approved → assembly_ready → assembled → final_review → released

Failure/rework states:
blocked, needs_revision, failed, rights_hold, rejected

Never silently skip a failed or unapproved state. Regeneration creates a new version and retains the previous source.

## 6. Asset and canon system

### Character reference pack
For each principal character, create:
- approved front/side/three-quarter/expressive views (where feasible)
- silhouette and proportion notes
- color/material palette
- wardrobe/prop locks
- emotional range and movement constraints
- allowed variations and forbidden drift
- clean source files and provenance record

### Location and prop pack
- location establishing frame, layout and lighting rules
- prop scale and silhouette
- scene-specific condition/state (e.g. lantern lit/unlit, damaged/intact)
- reusable background layers and camera-safe zones

### Versioning
- Every generated asset receives a stable ID, version, timestamp, source brief/prompt, model/provider/version when known, seed/reference data when available, file hash, rights record and reviewer decision.
- Do not overwrite approved assets in place.
- Use only approved references as downstream conditioning inputs.

## 7. Audio and edit pipeline

1. Lock script and shot duration estimate.
2. Record or generate dialogue per character and cue; check pronunciation and emotional delivery.
3. Build ambience and sound effects by scene; track each source in the rights ledger.
4. Create an assembly manifest with exact shot order and target duration.
5. Render approved clips/stills to a consistent frame rate, resolution, color and aspect ratio.
6. Assemble video, transitions, captions and audio stems using a reproducible project/template.
7. Mix dialogue-first; inspect clipping, silence, abrupt transitions and intelligibility.
8. Export draft; review on mobile and headphones/speakers.
9. Correct issues; export final master and platform-specific versions.
10. Archive project, source assets, rights evidence, subtitles, thumbnail, metadata and final file hash.

## 8. Automated technical QA

Automate checks where reliable:
- missing media, broken paths, zero-byte files and duplicate asset IDs
- shot order and expected duration
- aspect ratio, resolution and frame-rate conformity
- black frames, unexpectedly frozen frames, audio clipping/silence and subtitle timing
- missing credits/disclosure or rights records
- invalid filename, export preset and release metadata
- final file playback and hash generation

Creative QA still requires review:
- does the image tell the intended story?
- is character identity stable?
- are motion and cuts emotionally coherent?
- is dialogue natural and understandable?
- is the scene safe, original and appropriate?
- are there unintended model artifacts or recognizable third-party elements?

## 9. Provider adapter contract

A provider adapter should implement:
- capabilities() — image/video/audio, duration, aspect ratios, reference support, edit/extend, resolution and limits
- estimate_cost() — known price or unknown; never infer a zero cost
- rights_summary() — terms URL/version/date and status (verified, unverified, restricted)
- submit(job) — validated input and explicit provider selection
- poll(job_id) — progress, failure reason and result metadata
- cancel(job_id) — when supported
- normalize_result() — asset ID, file, metadata, provider/model/version, provenance
- health_check() — availability and known restrictions

Core workflow must support local, hosted_free, paid_approval_required, and disabled provider modes. Paid mode remains disabled until the user explicitly approves the provider, spending cap and task.

## 10. Rp0-first spend and rights policy

- No paid subscription, credit pack, actor, compute, stock media, domain, or publishing service without explicit approval.
- No hidden auto-recharge or prepaid commitment.
- Record cost before each job; block a job if cost is unknown or above approved cap.
- Check current terms for commercial use, attribution, generated-content ownership, training/retention, likeness/voice restrictions and platform disclosure.
- Mark rights as unverified until evidence is captured; never label it “commercially cleared” by assumption.
- Use original character/story designs; do not prompt for living artists' style or recognizable copyrighted characters.
- Use licensed/original music, sound and fonts; keep receipts/terms snapshots if a license is purchased later.
- Keep secrets and personal information out of the public repository.

## 11. Pilot test: Episode 1 — “The Lantern That Remembered”

### Scope
- Target: approximately 60 seconds, short-form proof episode.
- Story focus: Mira discovers a lantern containing a memory of someone not yet born.
- Use a small number of shots, one location and limited character animation.
- Build emotion through framing, light, sound and timing rather than expensive action.

### Pilot deliverables
1. Locked script and timed narration/dialogue.
2. Shot list and assembly manifest.
3. Mira/Orin/Nox and lantern reference pack (only characters needed in the cut).
4. Approved keyframes/backgrounds for every shot.
5. Selected motion clips or 2.5D/3D camera animation.
6. Dialogue, ambience, effects and music with rights records.
7. Draft timeline and final export.
8. Captions, thumbnail, title/description and short social cutdowns.
9. QA report, asset ledger, project archive and production-time/cost record.

### Acceptance gates
- Story is understandable without a long explanation.
- Visual language and character designs are recognizable shot-to-shot.
- No unreviewed asset is present in the final cut.
- No unknown-rights audio/visual asset is shipped.
- Video and audio pass technical checks and mobile playback review.
- Project can be reassembled from archived assets and manifest.
- Actual production time, manual interventions, failed generations and cost are logged.
- A second short can reuse the pipeline without redesigning the system.

## 12. Build roadmap

### Stage A — Production data contract
- Define episode, shot, asset, cue, provider_job, approval, release schemas.
- Create JSON/YAML examples and validation rules.
- Keep the initial source of truth in the repo until the pilot proves the need for a database/UI.

### Stage B — Asset & shot workspace
- Build a simple project dashboard or repo-based index.
- Add status filters, references, preview links, reviewer notes and provenance.
- No automatic provider spend.

### Stage C — Assembly prototype
- Create manifest-to-timeline tooling.
- Add FFmpeg export presets, captions and audio stems.
- Validate the pipeline with placeholder/approved sample media.

### Stage D — Provider integration
- Add one image provider and one motion/video provider only after current access, license and cost are verified.
- Implement adapter, retry policy, logs and rights metadata.
- Require manual approval before external generation if terms/cost are unclear.

### Stage E — Pilot and repeatability
- Produce Episode 1 draft and final.
- Measure actual quality, hours, render failures, cost and reuse.
- Adjust pipeline based on evidence; do not scale before repeatability.

### Stage F — Release and audience loop
- Create platform-ready masters and cutdowns.
- Human approval for title, thumbnail, captions, AI disclosure and publication.
- Track retention, click-through, comments, saves/shares and audience feedback.
- Convert audience signals into episode hypotheses and script revisions.

## 13. Immediate next engineering tasks

1. Add schema files for episode, shot, asset, cue, provider_job, approval, release.
2. Add sample pilot data for Episode 1 and its first shot batch.
3. Add validation script and test cases for required fields, legal states and missing rights evidence.
4. Add asset ledger CSV/JSON and provenance template.
5. Add an assembly manifest and a reproducible sample export with non-final placeholder assets.
6. Add a clear README production status: documentation/specification vs implemented/tested modules.
7. Only then connect real providers and create production UI.

## 14. Definition of done for this plan

This plan is operationally useful when:
- a script can be converted into shot records without losing creative intent;
- each asset has source, version, rights and approval information;
- production jobs can be tracked, retried and reviewed;
- an approved manifest can be assembled reproducibly;
- technical QA is automated and creative/rights gates remain explicit;
- a 60-second pilot can be produced and evaluated without unapproved spend;
- the system reports honestly which stages are automated, manual, blocked or untested.

**Current truth:** this document specifies the production route and validation gates. It does not claim the CALYVERNE production engine, model integrations, rendering pipeline or finished pilot are already implemented.
