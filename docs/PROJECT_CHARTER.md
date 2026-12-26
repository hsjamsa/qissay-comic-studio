# Project charter

**Product name:** Qissay (owner choice; not yet trademark-cleared; an existing Qissay business exists, see DECISIONS ADR-0008)

**Status:** Initial project foundation, December 2026

## Why this project

Comic-making involves more than producing pictures. A creator needs to keep characters and world details consistent, turn story beats into a script, plan pages and panel order, track art and alternatives, place readable dialogue and sound effects, review the story as a reader, and prepare files for publication. Those materials are often scattered across documents, drawing applications, folders, and messages.

This project aims to make a focused studio that connects those steps. It should help creators think and organize, not prescribe their story or replace the tools they already use to draw.

## Product promise

**A calm, creator-controlled workspace where a comic's story, pages, panels, artwork references, and lettering stay connected from first draft through export.**

Users can begin with notes or a script and progressively add detail. AI is not required. Any future AI assistance must be optional, clearly labelled, reviewable, and never silently overwrite approved creative work.

## Who it is for

Initial intended users:

- Solo comic, manga, and webtoon creators who want a more organized development process.
- Writer/artist teams who need a clear handoff between script, layout, art, and lettering.
- New creators who benefit from a guided path without needing to learn professional production terminology first.

The first build is designed around one person and one device. Collaboration and professional production compliance are later questions, not assumed capabilities.

## Product principles

1. **Creators own their work.** Prefer local storage and portable exports. No upload by default.
2. **Story before spectacle.** The product's core is comic development, not image generation.
3. **Visual control.** A panel should carry explicit composition, art/reference, dialogue, and reading-order information.
4. **One source of truth.** Character facts and script dialogue should be editable text linked to the relevant pages and panels.
5. **Non-destructive.** Keep drafts, alternates, and approvals distinguishable; never silently replace the only copy.
6. **Meet creators where they are.** Import and link existing artwork; do not require drawing inside this app.
7. **Make progress legible.** Explain what is saved, what remains unfinished, and what export includes.
8. **Accessible and understandable.** Support keyboard navigation, readable contrast, plain-language labels, and an approachable onboarding path.
9. **Honest maturity.** Mark unfinished features and avoid claims of professional print readiness until verified.

## Roles and decision rights

- The **user** is the product owner, creative authority, and final tester/approver. They are nontechnical; all requests for decisions must be in plain language.
- The **AI coding assistant** performs the system/product design, UX, development, research, testing, security/privacy and compliance review, planning, project management, and documentation. It may make reversible implementation decisions inside the agreed scope and document them. It must bring consequential product, privacy, licensing, spending, and publication decisions to the owner.
- Automated tests support quality but do not replace the owner's experience testing.

## Early success measures

The first end-to-end prototype should let a nontechnical tester:

1. Create a comic project and find the current story/page without help.
2. Add a character and a script beat, then see the beat represented in page/panel planning.
3. Rearrange panels and understand their reading order.
4. Add/edit dialogue as text and preview a page.
5. Leave and return without losing saved work, or see a clear error if saving fails.
6. Export a portable project backup and a readable draft artifact once those features are built.

Success is measured by task completion and creator confidence, not number of features or generated images.

## Constraints and assumptions

- One user, local project, no account/cloud dependency for the first prototype.
- Desktop-first (ADR-0012): work is saved as files on the user's computer, not in hosted storage. The browser build is for development and review only.
- Imported text and images are private by default.
- Exact final name, license, platform commitments, target comic formats, and AI policy remain open.

## What this is not

It is not, in its first version, a replacement for a drawing/painting application, a hosted social publishing platform, a multi-user real-time editor, a generative-art service, or a guarantee that any print shop will accept its export.
