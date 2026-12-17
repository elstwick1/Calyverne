# 29 — Rp0 Provider Audit & CALYVERNE Build Stack Decision

**Status:** Decision brief / research snapshot — not a deployed system, not live provider integration, and not a guarantee that provider quotas remain unchanged.  
**Reviewed:** 2026-12-18  
**Purpose:** Select the minimum viable, replaceable stack to build CALYVERNE Production OS and test real media production without paid resources unless explicitly approved.

## Executive decision

CALYVERNE should own the production system and use external or hosted models behind provider adapters. Do not make a directory, IDE, model provider, or media-generation website the system itself.

- **Core app/control plane:** Cloudflare Workers + TypeScript.
- **Durable orchestration:** Cloudflare Workflows for job lifecycle, retries, approvals and recoverable steps; keep CPU-intensive rendering out of Workers.
- **Metadata and state:** D1; project/episode/shot/asset/provider/rights/approval/version/job records.
- **Media storage:** R2 for generated and uploaded assets, manifests, proxies and approved exports. Verify the account's current free limits before storing large media.
- **AI gateway/provider adapters:** OpenAI-compatible adapter interface, with per-provider credentials stored as secrets (never in repo/client).
- **Text, planning, shot prompts and lightweight reasoning:** start with Workers AI models where the quality/latency fits; add Agnes AI or Gemini/Groq/OpenRouter free routes only as optional, separately configured adapters after checking their current quotas and terms.
- **Image generation/editing:** first test Cloudflare Workers AI model `@cf/black-forest-labs/flux-2-klein-4b` for storyboard, character/prop/background concept assets. It is listed as Cloudflare-hosted and zero-data-retention. Confirm the current model license and commercial terms before release use. Use 9B or other models only if a pilot demonstrates a meaningful quality/continuity gain and licensing is acceptable.
- **Video:** shot-based provider adapter, not “one prompt → finished episode.” For initial pilot, make storyboard and animatic/assembly the dependable path; optional AI video clips are experimental. Hosted free video offers frequently have watermark, noncommercial clauses, download restrictions, temporary credits, or paid rendering.
- **Voice/audio:** design adapter contracts and use local/free workflow or eligible free provider tiers only after testing output rights, quotas and downloadable output. Do not assume a provider's free tier permits monetized videos.
- **Assembly/editing:** separate media worker using FFmpeg or a compatible processing environment. Workers coordinate; they do not render long videos.
- **Development assistant:** choose one free coding agent/editor for the human developer (e.g. Cursor Hobby, Cline/OpenCode, GitHub Copilot Free where currently eligible). These are development tools, not runtime dependencies. Do not build CALYVERNE around any IDE's agent.
- **Genspark Media Studio:** optional operator-assisted production tool/reference workspace, not the backend or assumed API. Official help says video, audio and 3D use credits; free quota is account/tier/model dependent and writing “free quota only” does not make a generation free. Treat it as paid-risk until the UI confirms a $0 estimate and export is allowed.
- **AIFree.dev:** use as a discovery and monitoring directory only. It is independent and documents its human verification process, but providers' own terms prevail and offers can change. Do not rely on its rank or listing alone for production eligibility.

## Rp0-first build order

1. Build the CALYVERNE app and core data model in Cloudflare; use synthetic/test media and provider mocks to validate all workflows.
2. Build a provider registry with capabilities, status, quota notes, license notes, cost mode (free/credit/paid/unknown), and enabled/disabled state. Default all paid/unknown providers OFF.
3. Implement prompt/script/shot package creation, visual bible, character and prop references, asset versioning, shot queue, job retries, approvals, provenance and continuity/QA records.
4. Integrate Workers AI text and FLUX.2 Klein 4B behind adapters; test real API output and storage end-to-end. Record the actual free allowance consumed and any account/billing requirement.
5. Build a simple shot/animatic assembler with FFmpeg in a separate worker; use generated stills, camera movement, transitions, licensed music/SFX and narration as the first repeatable deliverable.
6. Add optional external video, voice and audio adapters one at a time; require an explicit cost/rights check before enabling.
7. Produce a rights-cleared 60-second pilot and pass QA, download/export, metadata, reproducibility and cost tests before claiming production readiness.

## Provider gate (required before production use)

For every model/provider, store evidence for:
- Official API exists and is accessible to our intended account/region.
- Current free quota, reset window, RPM/concurrency and whether it is trial/temporary.
- Card/billing requirement; no automatic paid overage or paid fallback.
- Commercial/monetized content rights, attribution, watermark and output/download restrictions.
- Input retention, privacy and whether references/scripts may be submitted.
- Model/version stability, error handling, rate limits and replacement adapter.
- Test result: request succeeded, output retrieved, rights/metadata recorded, cost shown as $0 or explicitly approved.

If any item is unknown, mark provider **RESEARCH / DISABLED**, not production-ready.

## Initial shortlist

| Candidate | Role | Decision | Main caveat |
|---|---|---|---|
| Cloudflare Workers | CALYVERNE backend/control plane | **CORE** | Confirm current free plan limits; keep durable media/rendering elsewhere |
| D1 + R2 | Metadata + media store | **CORE** | Free limits and large video storage/egress need monitoring |
| Workers Workflows | Durable production job orchestration | **CORE** | Workflow is orchestration, not a video renderer |
| Workers AI FLUX.2 Klein 4B | Image/storyboard/asset experiments | **TEST FIRST** | Verify exact model license and commercial use; free quota limits apply |
| Workers AI text/vision models | Planning, prompt and QA assistance | **TEST FIRST** | Evaluate quality, model availability and daily limits |
| Agnes AI API | Optional text/image/video adapter | **EXPERIMENTAL** | Free tier, model availability, RPM, terms and commercial rights need live account/provider verification |
| Gemini API / Groq / OpenRouter free models | Optional reasoning/voice or fallback adapters | **EXPERIMENTAL** | Different quotas, data terms, model licenses and billing behavior; never assume all routes are free |
| Genspark Media Studio | Manual/assisted generation and creative reference | **OPTIONAL, NOT CORE** | Official help states video/audio/3D use credits; Free account may not export/download without plan |
| Free hosted video sites (Flow/Kling/Runway/Hailuo/etc.) | Temporary shot experiments | **NOT PRODUCTION DEFAULT** | Watermark, noncommercial restrictions, changing credit quota, and download/rights risks |
| Open video models (Wan/Hunyuan/LTX/etc.) | Future self-host or external compute | **FUTURE** | Model weights may be free/open but compute is not; hardware/GPU, license and setup are real costs |
| Cursor/Cline/OpenCode/Copilot Free | Developer productivity | **USE ONE, OPTIONAL** | Coding agent/editor is not part of the deployed production architecture |
| aifree.dev | Discovery/audit list | **REFERENCE ONLY** | Independent catalog; verify final conditions directly with provider |

## Why not promise fully free AI video?

A hosted free video tier may be temporary, limited, watermarked, personal-use-only, or restrict downloads. Open weights do not mean free compute: self-hosting video generation usually needs a substantial GPU or an external GPU service. Therefore the reliable Rp0 initial path is **AI-assisted asset creation + shot-based still/animatic production + external video provider as opt-in experiment**, not unlimited fully generated cinematic video.

## Acceptance tests for the system

- Create project → season → episode → shots → assets without losing state.
- Generate prompt/shot packages from the story bible and visual bible.
- Generate or import image assets through a replaceable adapter; retain prompt, model/version, reference IDs, output hash, timestamp and rights status.
- Track shot status: draft → approved prompt → queued → generated/imported → QA → approved → assembled → released.
- Retry transient provider failures without duplicate release or corrupting asset history.
- Cost gate blocks paid/unknown provider requests unless an explicit admin approval is recorded.
- Rights gate blocks release when output terms, source assets, music/SFX, attribution or watermark requirements are unresolved.
- Assemble a 60-second pilot from approved shots and audio; export a playable file with a manifest.
- Report truthful status: mocks, real provider tests, incomplete integrations, and production-ready components must be distinguishable.

## Sources and evidence (snapshot)

- AIFree.dev free coding/API catalog: https://aifree.dev/free-ai-coding-tools and https://aifree.dev/
- AIFree.dev verification method: https://aifree.dev/how-we-verify
- AIFree.dev terms: https://aifree.dev/terms — provider terms prevail; catalog is independent and offers may change.
- Cloudflare Workers AI models: https://developers.cloudflare.com/workers-ai/models/
- Cloudflare FLUX.2 Klein 4B model page: https://developers.cloudflare.com/workers-ai/models/flux-2-klein-4b/
- Cloudflare D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Genspark Media Studio official help: https://www.genspark.ai/helpcenter/media-studio — video/audio/3D use credits; free image/planning quota is account/tier/model dependent.
- Genspark AI Video help: https://www.genspark.ai/helpcenter/ai-video — credit usage, Free plan watermark/download restrictions.
- Agnes model quota reference (provider-maintained GitHub docs): https://github.com/AgnesAI-Labs/AgnesAI-Models/blob/main/docs/TOKEN_PLAN_FAQ.md — operational values can change; verify live account terms.
- Open video model directory (secondary source, not a license authority): https://github.com/lumefield/free-video-generators — use only to discover candidates, then verify official model licenses and compute needs.

## Handoff

This document is the stack/provider decision input for the existing CALYVERNE Production OS build task. It does not start a duplicate Manus build, deploy infrastructure, activate providers, create accounts, spend credits, or certify legal rights. Keep provider integrations disabled until the gate is completed.
