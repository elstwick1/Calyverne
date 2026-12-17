# CALYVERNE Production OS — Requirements

## Product boundary
CALYVERNE is an owned production management and orchestration layer for an independent Media & IP venture. It is not a prompt generator, vendor marketplace, or claim of unattended video production.

## Required workflow
Manage projects from idea → brief → development → preproduction → ready for assets → in production → assembly → QA → approved/export-ready → released/archived. Shot records are the production contract; each shot carries creative intent, references, provider preference, review state, and selected asset.

## Pilot seed
Seed THE LAST LIGHTKEEPER, Season 1 planned for 8 episodes, Episode 1 “The Lantern That Remembered”, ~60 seconds. Context: Lumenfall is powered by surrendered memories; apprentice Mira finds a lantern containing a memory of someone not yet born; characters Mira, Orin, Nox.

## Data and operations
- Persistent relational records for projects, episodes, sequences, shots, assets, generation jobs, providers, QA reviews, rights records, approvals, release packages, and audience posts.
- CRUD for projects, episodes, shots, and assets.
- Explicit state transitions; rejected or failed work stays visible and regeneration creates another job/version.
- Asset canon/version tracking and provenance/rights status.
- Provider adapter abstraction with mock/demo operations clearly labeled; no credentials or paid execution in code.
- Assembly manifest is provider/editor independent; media blobs are not stored in metadata tables.
- Human review required for creative selection, rights, sensitive content, and final release.

## Rp0-first guardrails
No paid APIs, subscriptions, credits, publishing, domains, paid infrastructure, or hidden credentials. Free/trial/provider claims remain unverified unless explicitly checked. Demo jobs are deterministic UI records only and must not imply generation occurred.

## UX
Responsive, phone-friendly review and desktop-friendly production views. Premium editorial-cinematic identity: near-black ink, warm paper, brass signal color, restrained red for risk, serif headlines, compact operational typography, dense but readable workbench layout.

## Validation and errors
Validate inputs at the tRPC boundary; validate state transitions server-side; return actionable errors; show optimistic feedback/toasts in UI; preserve history for failed/rejected work.
