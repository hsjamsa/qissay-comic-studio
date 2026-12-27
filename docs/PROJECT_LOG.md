# Project log

## 2026-12-23 — Foundation

- Confirmed the user is nontechnical product owner and final approver; assigned day-to-day design, development, research, test, security, planning, and documentation responsibility to the AI assistant in this project.
- Reviewed ArtCraft website and public repositories, including agent guidance, PhotoCraft architecture, command/automation design, control protocol, and file-access limits. Used for high-level inspiration only; no source/assets copied.
- Researched creator-facing comic script, page management, lettering, and export workflows from public sources.
- Recorded local-first architecture as provisional; no remote repo, cloud, analytics, or AI provider selected.
- Implemented and verified the local React/TypeScript storyboard prototype, its focused panel operation tests, and build on 2026-12-23. The app uses browser `localStorage` and has no export/recovery yet.
- Tool/service recommender returned no matching recommendation for the specialized product/stack request.

## Owner decisions and product direction

- Owner chose vertical-scroll webtoons as the first output format (ADR-0004), open-source intent (ADR-0006), and browser-only saving for the prototype with a clear "not a backup" warning (ADR-0007).
- Writer-led first screen chosen by the assistant under owner delegation (ADR-0005); to be confirmed in owner walkthrough.
- Name candidates for owner choice (none cleared for trademark, domain, or app-store use; the word "Craft" is avoided to prevent confusion with ArtCraft): Scrollsmith, Panelwright, Strip Forge, Inkreel, Pagewise Strip. Each needs a trademark and domain search before use.
- Tests: `npm run build` and `npm test` (6 of 6) pass on the current code.

## Naming, license holder, and tooling review

- Product name set to Qissay (owner choice; domain qissay.com owned by owner). MIT copyright holder set to Ishraqi Designs (www.ishraqi.com).
- Owner chose to keep the Qissay name (conflict still needs a legal check before launch). GitHub repo renamed to `qissay-comic-studio`; local remote updated.
- Brand conflict found with an existing Qissay business (qissay.co). Flagged to owner (ADR-0008); not legally cleared.
- Graphify reviewed: open-source (Apache-2.0) tool that builds a queryable map of code and docs (PyPI package `graphifyy`). Not adopted now: the repo is small, so search and reading are already quick; it adds a Python tool and assistant-specific skills. Revisit at roughly 100+ files or several developers (ADR-0009). Nothing was installed.

## Story notes and characters (FR-06, partial)

- Story and Characters tabs now let the writer add, edit, and delete story notes and characters, with a confirm step on delete. Data is stored with the project; older saves still open (schema version unchanged).
- Not yet built: reordering of notes/characters and linking characters to panels.
- Tests: `npm run build`, `npm run typecheck`, and `npm test` (8 of 8) pass. Browser check: note card renders, fields are labelled, focus is visible.

## Reading-order preview (FR-12)

- Preview button opens a read-only vertical reader of all pages and panels in order (ADR-0011). Reading order comes from one tested function (`readingOrder`).
- Checks: build passes; 9 of 9 tests pass; browser check confirmed 7 panels in order, focus on Close, Escape closes, saved project unchanged.
- Security: text is rendered by React as plain text (no HTML injection). No network calls added.
- Not built: artwork, phone-width frame, print layout.
- Standing decision rule recorded (ADR-0010, AGENTS.md).

## Desktop direction and file saving (ADR-0012)

- Owner chose desktop as the main product so files stay on the user's computer. Recorded in ADR-0012.
- Installed Rust and Microsoft C++ Build Tools on the development machine (free; developer-only).
- Added the Tauri desktop wrapper and real Save to file / Save as / Open file. Checks: `cargo test` 3 of 3; `npm test` 10 of 10; `npm run build` passes; `tauri build --debug` produces an installer (about 2.5 MB NSIS, 4.3 MB MSI); the app starts and stays running.
- Not verified: the native Save and Open dialogs were not clicked through by automation. The owner should test them (see docs/TEST_PLAN.md).
- Not built: code signing, macOS/Linux builds, a release installer.

## Owner test of desktop file saving (2026-12-26)

- The owner walked through the "Desktop file saving" steps in the running desktop app and reported all tests completed.
- Save as, Save to file with backup, Open file, and Cancel behaved as expected. For the wrong-file step, the Open window only showed `.json` files, so no other file type could be chosen; wrong `.json` content is still rejected (automated test).
- First owner-confirmed desktop workflow. Not yet built: autosave to files, export, code signing, macOS/Linux builds. Publishing to GitHub still needs owner approval.

## Autosave to the project file (first item in the owner's order)

- Added `src/autosave.ts` and wired it into the app: after the first **Save as…** or **Open file**, edits save automatically to that project file after an 800 ms pause; manual Save / Save as still write immediately (ADR-0014).
- Writes are serialized, coalesced, and keep the existing `.bak` backup on every write. Switching files ignores any stale write still in flight. A failed write leaves the changes marked unsaved so the next edit, Save, or close retries.
- Top bar and footer now show honest states: "Not saved to a file yet", "Saving…", "Saved to filename", or "Could not save". The browser demo says it is a browser draft only.
- Closing: with a file attached and unsaved changes, the app tries to save first, keeps the window open on failure, and otherwise closes. With no file attached, it asks for confirmation before closing. Added the `core:window:allow-destroy` permission needed after a successful save-on-close.
- Tests: `npm test` 22 of 22 (12 new autosave checks covering debounce, coalescing, serialized writes, Clean baseline on open, forced Save as, stale-write protection, failure status, flush and retry); `npm run build` and `npm run typecheck` pass; `cargo test` 3 of 3 pass; `tauri build --debug` produced fresh NSIS and MSI debug bundles.
- Desktop check: launched the rebuilt app and confirmed the process is running and responding with the Qissay window. The desktop session was locked, so the native close confirmation and save-on-close path could not be clicked through by the assistant; they are listed for the owner walkthrough in `docs/TEST_PLAN.md`.
- Not built yet: more comic tools, export, release signing.

## Undo and redo (second item in the owner's order)

- Added `src/history.ts` (session history, 100 steps, typing merges within 1.2 s per field, snapshots are copies). Every project change goes through one commit path; Undo/Redo buttons and Ctrl+Z / Ctrl+Y. Open file resets history. Story note and character deletes no longer ask for confirmation. ADR-0015.
- Tests: `npm test` 35 of 35 pass (17 new history checks); `npm run build` and `npm run typecheck` pass; `cargo test` 3 of 3 pass.
- Not verified by the assistant: undo inside the native desktop window (click-through). Listed in `docs/TEST_PLAN.md` for the owner walkthrough.


## Pictures for characters and scenes (2026-12-27)

- Owner asked for real graphics: a full character sheet (picture plus fields) and scene pictures. Decision recorded in ADR-0018: pictures stay local, copied beside the project file, no upload and no AI image service.
- Built: picture import/display/copy in the desktop backend (7 Rust tests, including a round trip), character sheet tab, scene picture box in the storyboard inspector, panel pictures on the storyboard, and copying pictures on Save as.
- Checks: 46 JavaScript tests pass, Rust tests pass, typecheck and production build pass; browser preview checked for the Characters tab and scene picture box.
- Not yet done: a real picture was not added in the desktop app by the assistant; owner walkthrough pending (see TEST_PLAN).

## Step 1 of the studio journey: story building and locations (2026-12-27)

- Owner approved the full-studio plan and its order, no sketch pad, and AI only with the user's own key (ADR-0019).
- Built: Places tab (name, picture, look, mood, notes), saved in the project file with the same checks as characters. Fixed a heading that said "Characters" on the Places tab.
- Checks: 47 JavaScript tests pass, typecheck and build pass; browser preview confirmed the tab, add and heading.
- Not yet done: story outline and beat-to-scene linking are the rest of step 1; owner walkthrough pending.
