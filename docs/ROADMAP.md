# Roadmap

Roadmap order is provisional. The owner can redirect priorities at each review; dates are not promises until the shape of work and acceptance criteria are known.

## Now — Foundation and first visible workflow

- [x] Set role/approval charter and product direction.
- [x] Record initial scope, requirements, technology proposal, research, security, test approach, and open decisions.
- [x] Initialize the local source repository (no commit or remote).
- [x] Build a responsive screen showing a comic project/page/panel flow.
- [ ] Show it to the owner; test whether the layout and terminology make sense before deeper implementation.

**Exit when:** owner can explain what the app is for, identify the current task, and give feedback on a running prototype.

## Next — One complete slice

- Create project, a story note and a character.
- Write a page with panels and editable dialogue.
- Reorder panels and preview the page in reading order.
- Strengthen save and recovery, then prove save/reload without losing content.

**Exit when:** automated checks cover the data path and the owner can complete the flow without developer intervention.

## After validation — Portability and art handoff

- Desktop app (ADR-0012): Tauri wrapper; project files saved to a folder the user chooses; safe save/open with backups.
- Portable project export/import and safe recovery.
- Attach creator-controlled art/reference assets with clear storage behavior.
- Add a vertical-scroll (webtoon) reader preview at phone width, then page format and layout presets based on user needs.
- Improve storyboard read-through, script print/export, and revision/alternate handling.

**Exit when:** owner can back up/restore and share a clear handoff without hidden cloud dependencies.

## Later candidates — Only after user value is proven

- Lettering refinements, accessibility audit, additional reading directions and screen formats.
- Team workflow/collaboration.
- Optional agent/AI assistance with explicit approval, safeguards, and no silent overwrites.
- Publishing integrations and print-ready output after vendor requirements are verified.

## Reporting

At each milestone, report in plain language: what changed, what works, what was tested, what is still limited, what the owner should try, and any decision needed. Never mark owner acceptance on their behalf.
