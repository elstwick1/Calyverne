# CALYVERNE Production OS — Architecture & Design

## Product architecture
- React + TypeScript frontend, Wouter routing, Tailwind v4 and Lucide icons.
- Express + tRPC control plane; Drizzle ORM over managed MySQL.
- Relational metadata for creative and production state. JSON text columns hold flexible checklists/manifests without storing media blobs.
- Provider adapters are represented in `providerRegistry` and `generationJobs`; the initial `mock-studio` adapter only creates auditable demo jobs.
- Media assembly is represented by an ordered manifest and release package fields; heavy rendering remains explicitly external/not connected until a worker is configured.
- Human gates are first-class rows: approvals, QA decisions, rights statuses and release status.

## Chosen design movement
**Editorial control room**: a dark, cinematic workbench that borrows from film contact sheets, archive labels, and late-night production suites.

Other considered directions: “Gallery operating system” (0.06) would foreground large artwork; “Warm studio ledger” (0.04) would make the app more paper-like. The chosen direction prioritizes production visibility and review density.

## Design principles
1. **Signal over spectacle** — warm brass marks attention; muted surfaces let status and review decisions lead.
2. **Every artifact has a trail** — provenance, version, reviewer, and state appear next to creative work.
3. **Editorial pacing** — generous display typography for the active episode, compact data rails for operations.
4. **Human-in-the-loop by default** — approvals are visible as gates, never hidden behind automation.

## Color philosophy
Ink and blue-black create a controlled studio atmosphere. Warm bone text feels archival and legible. Brass is the ownable CALYVERNE signal color: it evokes lantern light and marks actionable progress without looking like generic SaaS blue. Crimson is reserved for holds, rights ambiguity, and blockers.

## Layout paradigm
A fixed left rail anchors the production system; the main canvas alternates between a cinematic episode header and horizontal operational lanes. Cards are short modules, not decorative dashboards. On narrow screens the rail becomes a scrollable top strip and data tables become stacked cards.

## Signature elements
- Brass “lantern” signal: a small glowing dot with a vertical hairline used for active states.
- Contact-sheet shot cards: ordered, filmstrip-like cards with timecodes and framing metadata.
- Archive labels: uppercase microcopy, tracked lettering, and compact state chips.

## Interaction philosophy
Every mutation acknowledges its consequence: create, move, approve, reject, and queue demo operations surface the new state immediately. Destructive actions require confirmation; no action silently publishes or spends.

## Animation
Use short 160–220ms opacity/translate transitions for view changes and status updates. Avoid looping motion except for the subtle live-status pulse on the active queue marker.

## Typography
Use `Georgia`/`Times New Roman` for display titles and `Inter`/system sans for controls and metadata. Headlines are sentence case and editorial; labels are uppercase with wide tracking. Large numerals use tabular-looking monospace stacks.

## Brand essence
CALYVERNE is the production memory and control layer for original worlds in motion. Personality: exacting, luminous, grounded.

## Brand voice
Headlines: “Keep the story in frame.” / “Every shot leaves a trace.”
CTAs: “Open shot board”, “Record decision”, “Queue demo job”. Avoid hype and avoid implying finished media where none exists.

## Wordmark & mark
The wordmark is set as a wide-tracked uppercase name with a thin brass vertical bar replacing the I-like rhythm between “CALY” and “VERNE”; the interface uses a small outlined lantern glyph/dot as its companion mark.

## Signature brand color
Brass signal `#D5A85F` on ink `#101315`.
