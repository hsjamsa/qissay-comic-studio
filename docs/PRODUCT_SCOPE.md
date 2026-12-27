# Product scope

## First release: the smallest useful comic-development loop

Direction (owner decision, ADR-0004/0005): the first output is a **vertical-scroll webtoon**, and the first screen is **writer-led** (story and script first), with the storyboard beside it for the artist. Print pages come later.

A local-first prototype should connect these steps:

1. **Project and story notes** — title, premise, story notes, and project settings.
2. **Story bible** — character and location records with names, descriptions, and creator-supplied references.
3. **Script** — scenes/beats, page and panel descriptions, dialogue, captions, and sound effects as structured editable text.
4. **Page planning** — add/reorder pages and panels, choose a simple panel arrangement, and make reading order visible.
5. **Storyboard preview** — show the story as a single phone-width vertical strip of placeholder panels and dialogue, with imported art/ref images where supported.
6. **Save and export** — reliably retain local work and let the creator export/backup their project in a portable, documented format.

The initial implementation should pick a narrow end-to-end slice rather than pretend to implement all six deeply at once. The owner will review the design early and help choose priorities.

## In scope for early iterations

- Single-user local project creation and editing.
- Story/character notes linked to script and panels.
- Page/panel ordering, concise descriptions, simple adjustable layouts.
- Dialogue kept as editable text separate from art.
- A readable, low-friction reader preview.
- Save status, autosave or explicit save, recovery/error communication, project backup.
- Keyboard and screen-reader-conscious basics.
- User-facing help and an understandable demo project using original placeholder content.
- Testable, accessible controls; useful undo for destructive edits as they are introduced.

## Owner decisions on the full studio journey (approved)

- The app is a **complete comic studio**, not only a page designer: story building, characters, places, script, layout, art placement, review, export and backup.
- Order of work: (1) story building and locations, (2) consistency checks and a full review screen, (3) export (webtoon image/PDF) and single-file backup and restore, (4) art tools (overlays, text and shapes), (5) print pages. Each step is tested and documented before the next.
- No built-in drawing or painting engine (owner: no sketch pad).
- AI image generation is an optional add-on that the user configures with **their own API key**. The software does not supply a key, does not pay for generation, and sends data only after the user switches it on for a specific action. It needs a separate privacy and cost review before it is built.

## Explicitly out of scope until separately approved

- Cloud accounts, hosting, collaborative editing, sharing links, user analytics, telemetry.
- Any AI model/provider integration, image upload, prompt service, paid API, or cloud processing. (AI image generation with the user's own key is approved in principle; see "Owner decisions" above, and still needs its own review before it is built.)
- Building a full raster drawing/painting engine or replacing Clip Studio/Krita/Photoshop.
- Pixel-accurate PSD/PSB import/export or complex print production as a first milestone.
- Marketplace, social network, publishing platform, monetization, subscriptions.
- Mobile app, native desktop install, or broad platform guarantees before the web workflow is validated.
- Training or fine-tuning models on creator data.

## Phased scope

### Phase 0 — Foundation

Product charter, requirements, original design direction, local repository, local-first threat model, runnable shell, and feedback loop.

### Phase 1 — Project and story basics

Create/open one local project, manage project/story/character details, and save/restore after closing or refreshing.

### Phase 2 — Script and page planning

Create page/panel breakdowns, add dialogue and visual notes, reorder panels, and inspect the read-through.

### Phase 3 — References and visual planning

Attach local references, simple panel templates and page preview. Validate how a creator hands plans to an artist.

### Phase 4 — Portable export

Stable native project package and useful script/storyboard export. Validate restoration from a backup.

### Later — Based on owner feedback

Lettering polish, alternatives/revisions, additional page formats, print checks, safe automation, collaboration, optional AI. Each requires separate product and data/privacy review.

## Scope-change rule

A request that affects accounts/cloud, AI, sharing, licensing, paid providers, major format compatibility, or changes to who owns/controls comic material is a product decision. Explain the decision in plain language, update this document, and obtain the owner's approval before implementation.
