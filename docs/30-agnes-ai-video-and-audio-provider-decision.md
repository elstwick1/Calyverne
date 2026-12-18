# 30 — Agnes AI Media Provider Integration Decision

**Status:** Official repository/API capability audit and implementation decision. This is not a live API test, integration, or legal clearance.
**Reviewed:** 2026-12-18
**Scope:** Determine whether CALYVERNE should select Agnes AI for video and audio media generation.

## Decision

**Select Agnes AI as the preferred first external video-generation adapter for CALYVERNE, subject to a real account/API test and cost-rights gate.** Keep the CALYVERNE Production OS provider-neutral; Agnes is a selected provider, not the system itself.

Agnes's official repository describes text/image/video/agent workflows and advertises cinematic synchronized audio-visual generation. Its public model catalog documents video generation and async retrieval. However, the public catalog currently documents no distinct standalone music, voice, narration, or sound-effects generation endpoint/model. Therefore:

- **Video generation:** Agnes is a viable candidate for text-to-video, image-to-video, multi-image references and keyframe-based shot generation. Implement as a shot-level async adapter, not a promise of one-click full-episode generation.
- **Audio attached/synchronized to generated video:** repository marketing claims audio-visual generation, but the documented video API example and catalog do not specify audio controls, track format, voice/music/SFX selection, or guaranteed audio output. Treat native synchronized audio as **unverified** until tested and documented in the account/API.
- **Standalone audio (voiceover, dialogue, music, ambience, SFX):** **not confirmed by this repository's current public API catalog**. Keep separate AudioProvider adapters and do not mark Agnes as the audio engine until an official endpoint/model and a successful test are verified.
- **Text/vision/creative assistance:** use agnes-2.5-flash as an optional OpenAI-compatible planning/reasoning adapter, not a replacement for CALYVERNE's owned workflow/orchestration.

## Official public API references

Repository: https://github.com/AgnesAI-Labs/AgnesAI-Models
Developer docs: https://agnes-ai.com/doc/overview
API console: https://platform.agnes-ai.com/
OpenAI-compatible base URL: https://apihub.agnes-ai.com/v1

| Capability | Public model | Endpoint | CALYVERNE use |
|---|---|---|---|
| Text/vision reasoning, tools | agnes-2.5-flash | POST /v1/chat/completions | Script/shot prompt assistant, visual brief review |
| Image generation/editing | agnes-image-2.1-flash | POST /v1/images/generations | Character, prop, location, storyboard and reference assets |
| Video generation | agnes-video-v2.0 | POST /v1/videos | Individual shot clips, image-to-video, multi-reference/keyframe experiments |
| Video result retrieval | returned video_id | GET /agnesapi?video_id=... | Poll async job, then fetch/store output |
| Standalone audio | No public model/endpoint listed in reviewed catalog | Not confirmed | Keep provider-neutral audio adapter; do not assume capability |

The official README/catalog also says model availability, rate limits, pricing and quotas may change. Its published Free/default video reference is 1 actually executable request per minute; verify the live console. Paid Token Plans list up to 500 video seconds/day, but CALYVERNE must not buy or use a paid plan without explicit approval.

## Rp0-first enablement gate

Before enabling Agnes for production:
1. User/admin supplies an Agnes API key through server-side secret configuration; never commit it or expose it to browser code.
2. Confirm current account tier, free video/image/text quota, region availability, reset window, RPM, maximum duration/resolution, and whether card/payment setup or paid fallback is possible.
3. Confirm commercial/monetized content rights, generated-output ownership/usage, attribution, watermark/download restrictions, input/reference retention and privacy.
4. Run a minimal text/image/video API test and retrieve the generated output. Record actual model/version, parameters, duration, resolution, request ID/video ID, output URL/object, cost/quota estimate, rights status and QA result.
5. Hard-stop paid or unknown-cost requests. No paid overage, plan, credit or service without explicit approval.
6. If API quota, export, rights or output retrieval is uncertain, keep Agnes status TEST / DISABLED and use mocks or approved manual assets.

## CALYVERNE adapter contract

Implement provider interface, not Agnes-specific logic throughout the app:

- TextProvider: chat/vision request and structured result.
- ImageProvider: prompt + optional references → async/sync image result.
- VideoProvider: shot prompt + visual references + optional keyframes → submitted job → poll by provider video ID → retrieve output.
- AudioProvider: separate interface for narration, dialogue, music, ambience and SFX. Agnes may be plugged in only when a documented standalone endpoint is verified; otherwise use a separately approved provider or imported/licensed audio.
- ProviderCapabilityRegistry: model ID, capability flags, account tier, quota/cost mode, terms/rights review, enabled state, last test and failure status.
- MediaJob: queued/submitted/running/completed/failed/canceled; provider job ID, retry/backoff, timestamps, output metadata and cost gate.
- AssetProvenance: prompt, model/version, references, creator/provider, timestamp, source/rights evidence, output hash and human approval.
- Keep all API calls server-side in Cloudflare Workers; use Workflows for durable async orchestration; D1 stores metadata/state and R2 stores output. Heavy video assembly stays in a separate media worker/FFmpeg environment.

## Pilot strategy

Use Agnes for **short, shot-based video tests** for THE LAST LIGHTKEEPER. Generate consistent visual references separately, pass approved reference images into image-to-video/multi-image/keyframe requests where supported, and track continuity per shot. Assemble clips, narration, dialogue, music and SFX in CALYVERNE's owned pipeline only after each source is rights-cleared and QA-approved.

Do not claim Agnes can currently generate a complete 8-episode season, preserve character identity perfectly, provide guaranteed synchronized audio, or supply standalone voice/music/SFX based only on the public repo.

## Sources

- Official repository README: https://github.com/AgnesAI-Labs/AgnesAI-Models
- Official model catalog: https://github.com/AgnesAI-Labs/AgnesAI-Models/blob/main/MODEL_CATALOG.md
- Official API examples and async video guidance: https://github.com/AgnesAI-Labs/AgnesAI-Models/tree/main/examples
- Official FAQ: https://github.com/AgnesAI-Labs/AgnesAI-Models/blob/main/docs/FAQ.md
- Official quota FAQ: https://github.com/AgnesAI-Labs/AgnesAI-Models/blob/main/docs/TOKEN_PLAN_FAQ.md
- Official developer docs: https://agnes-ai.com/doc/overview
- Official API platform: https://platform.agnes-ai.com/

## Implementation status

This document selects Agnes as the preferred video provider candidate and defines the safe integration contract. It does **not** mean Agnes has been connected, tested with a live key, or enabled in the CALYVERNE app. Standalone audio generation remains unverified.
