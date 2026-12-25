# UX and visual design direction

**Status:** Initial design, for owner review in the first running prototype.

## Experience objective

Help a creator see story structure and a page plan at a glance, edit the selected panel without hunting through a form, and always know where the work lives. The first screen should read as a working creative studio rather than an admin dashboard.

## Information architecture (prototype)

- **Story overview:** premise, story notes, and project-level context.
- **Pages:** ordered page list and page storyboard; panel order is visible.
- **Story bible:** character records and continuity notes.
- **Panel inspector:** selected panel's scene description and editable dialogue.

The storyboard is the main working surface; the inspector complements it rather than replacing it with a form-only experience.

## Visual language

- Warm neutral “paper” workspace with dark ink text and a restrained cobalt accent.
- Strong hierarchy: project name and location, current page, story sequence, selected panel.
- Original abstract thumbnail illustrations made from native SVG/CSS; no copied app assets or remote images.
- Serif display type paired with readable system sans-serif interface type.
- Status words/icons supplement color; project persistence warning is always visible.

## Interaction expectations

- Click a panel to select it; selection is visibly indicated and is also available by keyboard.
- Text in the inspector stays editable; changing selection does not discard edits.
- “Add panel” creates a new panel at the end; reordering keeps the panel's own notes/dialogue with it.
- Pages and sections have clear active-state buttons.
- A nontechnical creator can discover that saving is local and a browser is not a backup.
- Empty, saved, and failed states have direct plain-language explanations.

## Accessibility constraints

- Semantic buttons, headings, labels, and text inputs; useful accessible names for icon-only controls.
- Visible keyboard focus and logical order; no keyboard trap in navigation or dialogs.
- Panel selection communicated with more than color and exposed as a selected state.
- SVG preview has a concise accessible description; purely decorative SVGs are hidden from screen readers.
- Honor reduced-motion preference; keep typography/responsiveness usable at browser zoom.

## Owner review questions

Does this feel like a place to develop a comic rather than a project-management dashboard? Is the storyboard the right central view? Does “Story Bible” need a simpler label such as “Characters & places”? Is the right-side inspector intuitive? Primary output format is answered (vertical webtoon, ADR-0004). Confirm the writer-led first screen (ADR-0005).
