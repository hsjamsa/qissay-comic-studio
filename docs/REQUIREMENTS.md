# Product requirements

**Status:** Initial baseline; validate priorities and wording with the owner as soon as the prototype is visible.

## User needs

- I can collect the story's premise, continuity, characters, and locations together.
- I can turn a story into scenes, pages, panels, and editable dialogue.
- I can rearrange pages/panels without losing their text or artwork references.
- I can understand how a page reads, including panel order and facing/spread context where supported.
- I can keep existing art and reference files in my chosen workflow rather than be forced to regenerate or redraw.
- I can close the app and trust that my project is still there—or get a clear warning if it is not.
- I can back up, move, and later restore my project without vendor lock-in.
- AI, if ever added, does not take ownership of my work or silently change my approved script/art.

## Functional requirements

### Projects and save behavior

- **FR-01:** A user can create a project with a title and empty starter structure.
- **FR-02:** The app displays a visible save state: saving, saved, or save failed; a silent save failure is not allowed.
- **FR-03:** The app can restore a saved project after reload/restart once persistence is implemented.
- **FR-04:** A user can make a portable backup and restore/import it with validation and understandable errors.
- **FR-05:** Project schema is versioned so future changes can migrate data or report incompatibility without overwriting the original.

### Story and script

- **FR-06:** A user can create/edit/delete/reorder story notes and character/location entries.
- **FR-07:** A script supports scenes or beats, page numbers, panels, descriptions, dialogue, captions, and sound effects as distinct fields.
- **FR-08:** A user can move a panel while keeping its associated content together.
- **FR-09:** Empty content, missing references, and incomplete sections are visually distinguishable without implying an error.

### Storyboard and review

- **FR-10:** A page has a readable visual preview showing its panel boundaries and reading order.
- **FR-11:** Dialogue appears in the preview from editable text fields; it is not flattened into or inseparable from artwork.
- **FR-12:** A user can preview a complete page sequence in reading order.
- **FR-13:** Imported references do not execute scripts or remote content; their source and project association are clear.

### Accessibility and usability

- **FR-14:** Core tasks can be reached and completed with a keyboard.
- **FR-15:** Controls have clear names, focus states, useful error messages, and suitable semantics for assistive technology.
- **FR-16:** Important status is not communicated by color alone; text and controls meet WCAG AA contrast goals where applicable.
- **FR-17:** The app provides a simple walkthrough/demo project that can be discarded without touching a user's real work.

### Privacy and safety

- **FR-18:** No project contents leave the device in the initial version.
- **FR-19:** No network features/analytics/AI are enabled silently. Any future external processing requires explicit opt-in with clear disclosure.
- **FR-20:** Imported project data is treated as untrusted input; malformed or oversized files are rejected safely.

## Non-functional requirements

- **Reliability:** Save format is versioned; saves are atomic/backup-aware where feasible; invalid imports do not replace an existing project.
- **Portability:** Project data is exportable in a documented format not tied to an online account.
- **Privacy:** Local-first by default; project content is private to the user and excluded from telemetry (there is no telemetry initially).
- **Performance:** Common editing and page preview remain responsive for a typical short comic draft on a supported modern desktop browser. Set numeric targets after a representative prototype is measured.
- **Accessibility:** Aim for WCAG 2.2 AA for core flows; verify with automated and manual keyboard/screen-reader checks. Automated tools alone do not certify conformance.
- **Security:** Minimize data access, dependency count, privileges, external requests, and file handling complexity. Treat save/import/restore as security-sensitive.
- **Usability:** Plain-language labels and help; no production-jargon requirement for onboarding.

## Acceptance checklist for every feature

- User value and behavior are stated in simple language.
- Empty, normal, error, loading, and save states are considered.
- Keyboard and accessible names/status have been checked.
- Data remains after reload if persistence is claimed.
- Existing user work survives failed edits/imports/migrations.
- Appropriate automated checks pass; manual owner review is still pending until the user tests.
- Documentation says what works and what remains limited.

## Open requirements to validate with the owner

Answered by owner: primary format is vertical-scroll webtoon (ADR-0004); software intent is open source, with license still open (ADR-0006); browser-only saving accepted for the prototype (ADR-0007). Still open: artwork import expectations, print priority (later), and the final license.

Assistant decision, to confirm: writer-led first screen (ADR-0005).
