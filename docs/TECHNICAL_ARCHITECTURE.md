# Technical architecture

**Status:** Provisional architecture for the first reviewable prototype. It is deliberately simpler than a full desktop art suite. Revisit when actual editor performance, offline, or file-format requirements demand it.

## Proposed initial stack

- **TypeScript** for application code and explicit data shapes.
- **React** for the screen and interactive panels.
- **Vite** for local development and production bundling. The test command also uses Node.js's built-in test runner and TypeScript stripping (Node.js 22.12+).
- **Browser-native SVG/HTML** for the initial page/panel preview; no third-party canvas/editor library until the interaction model is validated.
- **Browser `localStorage`** for this tiny prototype; no server or account. Reassess IndexedDB or a desktop-owned file format before larger projects or valuable work.
- **JSON with a schema version** for inspectable backup/interchange in the first pass. A compressed package format may follow after restore behavior is tested.
- **Git** for source history; currently local only, no remote.

No service recommender result matched this specialized stack, and no service is endorsed. These are reversible engineering choices based on reviewability and local testing, not a vetted vendor recommendation. No new service, paid product, AI provider, or telemetry will be integrated without prior research and owner review.

## Shape of the application

```text
Creator
  │
  ▼
React interface (project navigation, editor, storyboard preview)
  │ user intent / domain operations
  ▼
Application state and comic-domain model (project, story, script, pages, panels)
  │
  ├── Local persistence adapter (`localStorage` in this prototype; no network)
  ├── Portable project JSON import/export (validate before replacing current state)
  └── Preview renderer (semantic HTML/SVG from project state)
```

Keep comic concepts independent of React components so a future desktop wrapper or another UI does not require rewriting story data. Components should request domain operations rather than mutate storage ad hoc. Introduce a formal command registry only when actions need to be reused by keyboard commands, undo/redo, scripting, or agent automation; do not copy PhotoCraft's complexity before it helps this smaller product.

## Core domain entities

`ComicProject` → `StoryNote`, `Character`, `Location`, `Scene`/`Beat`, `Page`, `Panel`, `DialogueItem`, `AssetReference`, and `Revision` (later). Stable IDs associate content across reordering. Dialogue and artwork references remain separate. Details are defined in [DATA_MODEL.md](DATA_MODEL.md).

## Data and save boundaries

- The browser is initially the runtime. The prototype should explicitly state where project data is saved.
- Current `localStorage` persistence is best-effort only. A future persistence adapter and JSON export must be tested for migration, corrupted data, quota/write failure, and duplicate project identifiers.
- Do not make browser storage sound like a backup. Browser profile resets or device loss can remove it; portable backup is a separate feature.
- Imported images should be referenced or copied under an explicit, documented workflow. Do not assume a browser path is durable.
- No backend, sync, remote fonts, external image generation, or external telemetry is part of the initial architecture.

## UI approach

- The current prototype has a responsive desktop/mobile layout, but mobile is not yet a supported product target.
- Use semantic HTML controls for forms and navigation; SVG is for page geometry and vector previews.
- Preserve keyboard focus, readable labels and plain-language error/status text.
- Keep text editing as actual text. Keep art/reference surfaces as separate objects.
- Reassess whether React/SVG remains adequate before large canvases, freeform panel editing, or high-resolution artwork. A canvas technology decision must include accessibility, export, performance, and portability tradeoffs.

## Testing approach

- Typecheck/lint/build the client.
- Unit tests for domain operations and project validation/migration.
- Component/interaction tests for user-visible behaviors.
- Browser-based end-to-end checks for create/edit/save/reload/export core journey.
- Accessibility checks via semantic review, keyboard walkthrough, and automated scans; manual owner testing remains essential.
- Security tests for invalid/oversized imports and escaping/unsafe embedded content.

## Desktop app (ADR-0012)

- Tauri 2 wraps the same React app. Rust code is in `src-tauri/` and has three responsibilities: read and write project files the user picked, reject unsafe paths, and keep a `.bak` copy before overwriting.
- The frontend asks for file locations only through the native Save/Open dialogs (`src/desktopFiles.ts`). The Tauri permissions list is limited to those two dialogs plus `core:window:allow-destroy` (used only after a successful save-before-close).
- Developer setup (Windows): Rust (`rustup`), Microsoft C++ Build Tools with the "Desktop development with C++" workload, and WebView2 (already on Windows 10/11). End users need none of these; the installer handles WebView2.
- Checks: `cargo test` in `src-tauri/` (3 Rust tests: path rules, save/backup round trip, size and folder guards); `npm test` (22 checks).
- Autosave (`src/autosave.ts`): after the first Save as or Open file, edits are written to the same file through the same write command after an 800 ms debounce. Writes are serialized and coalesced; closing flushes pending changes. The browser `localStorage` draft is secondary only.
- Not yet: code signing (Windows will show an "unknown publisher" warning), macOS and Linux builds, export of images or PDF.

## Deployment path

1. Local web development and preview.
2. Validate data persistence/portable backup, offline behavior, and no-network assumption.
3. Consider static hosting only if the owner wants it and privacy risks are reviewed. Hosted static application code does not require comic project content to be uploaded, but the difference must be explained.
4. Consider a desktop wrapper only after the workflow is valued and file access/storage limitations are demonstrated.

## Consequential open decisions

Final product/repository name; open-source or other license; canonical project file format; browser storage versus desktop ownership; supported sizes and print color requirements; accessibility level; AI policy; and remote hosting. See [DECISIONS.md](DECISIONS.md).
