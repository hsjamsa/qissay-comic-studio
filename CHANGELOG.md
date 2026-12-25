# Changelog

Changes that matter to the owner are recorded here. This project has not made a public release.

## Unreleased

- Added Story notes and Characters screens: add, edit, and delete entries, saved in the browser with the project (replaces the placeholder screens).
- Established the product charter, project roles, product scope, requirements, provisional technical architecture, data-model direction, research notes, roadmap, quality/security plans, plain-language user guide, and decision log.
- Built a local storyboard prototype with editable scene descriptions and dialogue lines, page switching, panel selection/reordering, add-page/add-panel controls, and browser-local saving.
- Added focused automated checks for panel reordering, content attachment, and keyboard-navigation boundaries.
- Set the product direction: vertical-scroll webtoons first, writer-led first screen (provisional), open-source intent with no license chosen yet, browser-only saving for the prototype only. See ADR-0004 to ADR-0007.
- Verified the production build, focused tests, and whitespace checks on 2026-12-23. Browser-local storage is still not a backup; export/recovery remains unimplemented.
