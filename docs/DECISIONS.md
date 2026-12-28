# Decisions and open questions

This is the project's decision log. Draft choices are reversible and are not represented as owner approvals.

## ADR-0001 — Begin with a local-first web prototype

**Status:** Provisional implementation choice, December 2026.

**Context:** The owner needs to test a workflow without technical setup. A broad native creative suite would add build and platform complexity before we know whether the comic-development flow is useful. Comic drafts are sensitive creative material, so cloud storage is not an acceptable silent default.

**Choice:** Start with a small browser application using TypeScript, React, and Vite; render initial page plans with semantic HTML/CSS. The current prototype stores data in browser `localStorage` and reports save failure. Portable export/import remains future work. Do not add an account, backend, cloud sync, analytics, AI service, paid provider, or remote assets.

**Why:** Fast to iterate, easy to preview, accessible native controls are available, and it postpones irreversible choices. The service recommender returned no matching stack or service; this is our provisional design, not a provider-endorsed recommendation.

**Trade-offs:** Browser storage is not a reliable backup and can be cleared or quota-limited. Browser file access and large art assets are constrained. Accessibility and complex page layout need careful verification. React is an extra dependency and may prove unnecessary. We will validate each assumption.

**Review trigger:** Before storing valuable work, supporting large art assets, promising offline/desktop use, or choosing a stable project archive format.

## ADR-0002 — Learn from ArtCraft's engineering principles; do not copy the product

**Status:** Adopted as a project boundary.

**Context:** The owner proposed ArtCraft as a source of inspiration and asked for research before building a comic studio.

**Choice:** Reuse general lessons: give artists precise visual control; keep underlying creative data structured; keep UI separate from core domain behavior; design reversible/versioned work; provide scoped automation only if it later earns its complexity. Do not copy source code, names, trademarks, logos, assets, marketing wording, or confusingly similar screens. Create original comic-focused interactions and content from public references and our own design.

**Reason:** ArtCraft's code is separately licensed, its brand is excluded from that license, and our product has distinct user needs. Independent implementation avoids unnecessary intellectual-property and attribution risk.

## ADR-0003 — Local repository before remote publishing

**Status:** Adopted for initial work.

**Choice:** Use a local Git repository only; no remote is set. Repository name, product name, and public/private visibility remain undecided.

**Reason:** It preserves local history while avoiding public disclosure or account setup before the owner chooses. Publishing is not authorized by this local setup.

## ADR-0004 — Vertical-scroll webtoons are the first output format

**Status:** Adopted by owner choice (owner answered "vertical-scroll webtoons").

**Context:** Webtoon platforms read one vertical strip on phones, one panel at a time, with pacing set by the gap between panels. Print pages need bleed, trim, and page-turn layout, which we have not designed yet.

**Choice:** The first preview and export target is a single-column vertical strip, sized for phone width (about 940 px wide, height unlimited, per Tapas upload guidance). Print/manga page output is later work.

**Trade-offs:** Print-only creators will find the first slice less useful. Webtoon publishing rules (size, file type, and platform checklists) change, so we will re-check them before any export is trusted.

## ADR-0005 — Writer-led first screen, with a storyboard for the artist

**Status:** Provisional choice made by the assistant under owner delegation ("you decide"). Owner to confirm during testing.

**Context:** In most webtoon production, the story and script come first, then character and panel planning, then drafts, then finishing (see RESEARCH_NOTES). Many webtoon creators work as writer-artists alone, and collaborative teams split these roles. No direct interviews have been run yet.

**Choice:** The first screen opens the story/script and page-plan view, since that is the first stage for most creators. The storyboard preview sits next to it so the artist sees the vertical result as they write. Role-specific views are not built yet.

**Reason:** It follows the production order and does not require a separate account or role system. A two-role split is only needed once a team uses the product together, which is not in scope.

**Review trigger:** After owner walkthrough, or after at least three interviews with webtoon writers and artists.

## ADR-0006 — Open-source intent; license not yet chosen

**Status:** Owner chose open source and publishing ("open-source, and yes publish a repo"). License: MIT, chosen by the assistant for the reasons below; owner may ask to change it.

**Choice:** MIT. Dependency check: React, React DOM, Vite, and the type packages are MIT; TypeScript (dev tool only) is Apache-2.0. Both are compatible with MIT. MIT is simple and permissive, so anyone can reuse it, including commercially. A stronger copyleft license (e.g., AGPL) would stop closed forks but adds more obligations; revisit if you want that. Comic projects a user creates are their own work and are not covered by this license.

**Publishing:** public repository `qissay-comic-studio` under the GitHub account hsjamsa (renamed from `comic-studio` after the owner chose the Qissay name).

## ADR-0007 — Browser storage accepted for the prototype only

**Status:** Owner confirmed "yes" to browser-only saving for the prototype, with the warning that it is not a backup.

**Choice:** Keep data in browser `localStorage`, label it temporary, and block a stable release until export/import and recovery are built and tested.

## ADR-0008 — Product name: Qissay

**Status:** Owner chose "Qissay"; the owner already holds the domain qissay.com.

**Known conflict (resolve before any launch):** A Lahore, Pakistan cultural and creative retail brand called Qissay exists (qissay.co; LinkedIn lists a 2023 founding). A similar name, Qissasy, is a children's story app on Google Play. Our name searches found no software trademark entry, but that is not a legal clearance.

**Choice for now:** Use Qissay in the app, docs, and package name. The browser storage key stays `comic-studio.project.v1` so saved work is not lost; renaming it needs a migration and is a separate change.

**Owner decision:** Keep Qissay. The owner holds the domain qissay.com, has held it for years, and accepts the risk that the Lahore business is using a similar name. Domain ownership does not by itself give trademark rights, so a trademark search in the target countries (for example USPTO, EUIPO, and national offices) is still recommended before a commercial launch.

## ADR-0009 — Graphify code map not adopted for now

See the PROJECT_LOG entry for the reasons. Revisit when the codebase reaches roughly 100+ files or several developers work on it.

## ADR-0010 — Standing rule: the assistant decides routine product questions

- Owner statement (standing instruction): the owner is not technical. The assistant makes routine product, design, and technical decisions itself, based on research and the project requirements, and then reports the decision in plain language.
- The assistant still stops and asks the owner only for decisions that materially affect product direction, privacy, legal exposure, cost, publishing, or irreversible work, and for any sign-off or release approval.
- Every decision must be recorded here, with the evidence and the tests or checks that support it. Security and testing are required on every change.

## ADR-0011 — Reading-order preview is a vertical strip in page order

- Requirement: FR-12 (preview a full page sequence in reading order) and FR-10/FR-11 (panel boundaries; dialogue stays editable text).
- Decision: the Preview button opens a full-screen vertical reader. It shows every page in order, each panel as a labelled block in its saved order, with its dialogue lines as readable text. This matches the webtoon format (ADR-0004).
- Reading order is derived in one tested function (page number order, then panel order). The reader is read-only, so previewing cannot change the project.
- Limits: no artwork yet, no phone-width frame, no print layout. Those come later.

## ADR-0014 — Autosave after the first file save or open

- Owner-specified priority order (direct): autosave to the project file first, then undo, then the remaining comic-making tools, then publishing to GitHub.
- Decision (routine product/technical choice under ADR-0010): once a project has been saved with **Save** (first time) or opened with **Open file**, later edits save automatically to that same file after a short pause (800 ms). Before any file is chosen, the status reads "Not saved to a file yet" and nothing is written to disk. Opening a different file waits for any unsaved change to finish saving first.
- The same safe write path is used as manual saving, so every autosave keeps the previous version as a `.bak` backup next to the project file. Writes run one at a time so an older version can never overwrite a newer one. Manual **Save to file** and **Save as…** still write immediately.
- Closing the window: if a file is chosen and changes are still waiting to be written, the app tries to save first and keeps the window open with a clear message if that fails. If no file has ever been chosen, the app asks for confirmation before closing so work is not lost silently. The browser demo cannot save to files and keeps a draft in the browser only (it warns before leaving the page if a file is attached and unsaved).
- The browser `localStorage` draft stays as a secondary convenience copy only; the project file is the real save on desktop. No project schema change.
- Limit: there is no version history beyond the single `.bak` backup, and no recovery screen yet. Undo/redo is the next separate step.

## Decisions requiring owner input before commitment

1. What should the project be called? (Working title for now; candidates are in the project log for owner choice.)
2. Confirm ADR-0005 (writer-led first screen) after owner walkthrough.
3. Confirm ADR-0004 (vertical-scroll webtoon first) — answered by owner; print output still undecided.
4. Owner to confirm the MIT license choice (ADR-0006) and the repository name.
5. (Answered by owner: desktop; see ADR-0012.)
6. Should AI-assisted features ever be included? No AI or data provider is planned or authorized yet.
7. When a project is saved only in the browser, is that acceptable for the prototype, provided we clearly warn that it is not a backup?

## Later technical decisions

- Stable local project package and embedded asset strategy.
- Recovery mechanism beyond the single `.bak` backup; autosave behavior is settled in ADR-0014.
- Rich script editor versus structured form; test comprehension with the owner.
- Print/bleed/trim/safe-area and color-profile requirements.
- Asset licensing and bundled font policy.
- Hosting, updater, crash reporting, backups, collaboration, and AI—each requires explicit privacy/security/cost review.

## ADR-0012 — Desktop app is the main product; files stay on the user's computer

- Owner statement (direct): desktop is the main goal so all files are saved on the user's computer, not on the web, because hosted storage can be expensive. The owner noted that ArtCraft's model is all desktop apps.
- Decision: the product is a desktop application. Work is saved as project files in a folder the user chooses. No hosted storage, accounts, or uploads are introduced. The browser build stays only as a developer/test view, not as a place to keep work.
- Packaging (provisional, researched): Tauri 2 over Electron. Tauri uses the Windows WebView2 engine already present on Windows 10/11 and gives small installers (single-digit MB for a small app) versus 80–200 MB for Electron. Tauri needs Rust plus Microsoft C++ Build Tools on the developer's machine; end users need neither. Windows is the first target; macOS and Linux follow later.
- Installer note: the default Tauri installer downloads WebView2 if missing (needs internet once). An offline installer option adds about 127 MB; decide at release.
- Rules that follow: real file save/open must reject path traversal and unsafe names; autosave must not overwrite without a backup copy; tests cover the save/load round trip.
- Limits: no code-signing certificate yet, so Windows will show an "unknown publisher" warning. Signing costs money and needs owner approval at release.
- Owner decision needed later: release, publishing, and any code-signing cost.

## ADR-0013 — Desktop product plus a free browser try-it page; signing costs researched (owner confirmed)

- Owner question (direct): was desktop-only a good decision, or should Qissay be both web and desktop? Also asked what code signing costs. Product direction is the owner's call, so this is a recommendation pending owner confirmation.
- Recommendation: keep the desktop app as the product. A full web app would need servers, accounts, and hosted storage for other people's comic drafts — the cost and privacy burden ADR-0012 set out to avoid. The same code already runs in a browser, so a static "try it in the browser" demo page (work stays in that browser only, not a backup) can be offered later at no cost if wanted. Revisit only if collaboration (several people on one comic) becomes a goal.
- Signing, researched 2026-12-23 (prices change; check before buying):
  - SignPath Foundation: free Windows signing for qualifying open-source projects. Requires an OSI license (MIT qualifies), an already released and maintained project, and an automated build on SignPath.io. Certificate shows "SignPath Foundation" as publisher. First route to try.
  - Microsoft Azure Artifact Signing (formerly Trusted Signing): $9.99/month Basic (5,000 signatures) or $99.99/month Premium. Public Trust certificates are limited to organizations in listed countries with 3+ years of verifiable history; individual developers only in the USA and Canada, and individual onboarding has been limited. Not available in Pakistan, so not a route for now.
  - Commercial OV certificate: SSL.com from $129/year; key must be in hardware (YubiKey +$379 one-off, or cloud signing service). Sectigo about $345/year. Since March 2026 certificates are valid at most 460 days, so longer terms are reissued.
  - EV certificate: SSL.com $349/year, Sectigo about $411/year; gives immediate SmartScreen reputation. Not needed at this stage.
  - macOS later: Apple Developer Program $99/year covers Developer ID signing and notarization. Linux needs no paid signing.
- Practical plan: no signing cost now while the app is tested locally. Apply for the free open-source route at first public release; commercial OV (about $130–$400/year plus hardware key) only as fallback and only with owner approval.
- Owner confirmed (direct: "yes", 2026-12-23): desktop app is the product, with an optional free browser try-it demo page later. No full web app. Signing route (free open-source route first, paid only with owner approval) is decided at first public release.

## ADR-0015 — Undo and redo (in memory, per session)

- Decision (assistant, routine under ADR-0010): undo/redo keeps up to 100 steps of project snapshots in memory for the current session. Not saved to the project file, so the file format stays unchanged. Opening a file starts a fresh history.
- Typing in the same field within 1.2 seconds merges into one step, so each word is not a separate step. Changes to different fields or items start a new step.
- Ctrl+Z / Ctrl+Y (and Ctrl+Shift+Z, Cmd on Mac) work everywhere, including inside text boxes, with Undo/Redo buttons in the top bar.
- Deleting a story note or character is undone with Undo instead of a "Are you sure?" question, so one undo replaces the confirmation.
- Why: the owner is not technical; undo is safer than confirmation prompts and was the owner's second priority. Snapshots are copies, so a later edit cannot change an earlier step. Persisting history to disk was rejected for now (more file data, more privacy surface).
- Tests: `src/history.test.mjs` (17 checks). Manual walkthrough in `docs/TEST_PLAN.md`.

## ADR-0016: Urdu (right-to-left) support

- Status: provisional (decided by the assistant under the standing rule; owner to test).
- Decision: every text box, panel caption and balloon detects its own direction automatically (`dir="auto"`), so Urdu lines right-align and English lines stay left-to-right. Urdu glyphs use the bundled **Noto Nastaliq Urdu** font (SIL Open Font Licence 1.1, free, no network); Latin text keeps its existing font.
- Why: the owner will create Urdu comics. Automatic direction avoids a setting the owner must find. Bundling the font keeps the app offline and free, in line with the desktop-first, no-cloud requirement.
- Font stack order matters: the Urdu font must come first, because Arial and Segoe UI also contain Arabic-script letters and would otherwise be used instead.
- Limits: panel order stays top-to-bottom (vertical scroll), not right-to-left page turning. Page numbers, labels and menus stay in English. Urdu numerals are not converted.
- Tests: `src/urdu.test.mjs` (Urdu title, page title, speaker and dialogue survive save and load). Visual check of the font in a preview page. Owner test still needed.

## ADR-0017 — One Save button; line breaks in balloons; title box height

- Status: provisional (assistant decision under ADR-0010; owner to test).
- Decision: the desktop toolbar has **Save** and **Save as…** only. **Save** writes to the current project file and asks for a location only the first time (it then also switches autosave on). **Save as…** saves a copy to a new location and makes that copy the current file. "Save to file" was renamed to **Save**.
- Why: the owner reported that "Save to file" and "Save as…" looked like duplicates and that there was no plain Save button. Both previously opened the location window, so the difference was invisible. Autosave stays off until a file exists, because the app must not pick a folder on the user's computer without being asked; the first **Save** is the step that chooses it.
- Speech balloons and the reading preview keep the line breaks typed with Enter (CSS `white-space: pre-line`), so a balloon with an Urdu line and an English line shows both rows.
- The project title box and the big page title box get more height and line spacing so Urdu Nastaliq letters with descenders are no longer clipped at the bottom. (The big page title is a separate box from the top-bar title. A later pass measured every Urdu box in the app: the top-bar title, big page title and speaker name had been clipping because a broader rule overrode the first fix. Those boxes now have a stronger override, and measured with no overflow.)
- Tests: existing 43 checks still pass; typecheck clean. Visual check of balloon rows and title box done in a browser preview; owner test in the desktop app still needed.

## ADR-0018 — Pictures for characters and scenes are stored locally beside the project file

- Status: provisional (routine technical decision made under ADR-0010).
- Decision: each picture is copied into `<project name>.assets/` next to the project JSON file. The JSON stores only the picture's file name. Accepted types: PNG, JPEG, GIF, WebP, up to 10 MB, checked by file signature (not by extension). Pictures are shown from the local file; nothing is uploaded and no AI image service is used.
- Why: the owner wants files on their own computer (storage cost and privacy). The character sheet is a picture plus fields, and a scene is a storyboard panel, so one picture slot is used for both.
- Trade-offs: moving the project file without its folder loses pictures; the "Save as…" copy handles this for normal use. Drawing or AI image tools are not included and would need a separate decision with the owner.
- Tests: Rust picture round-trip test, JavaScript project-format tests, owner walkthrough pending.

## ADR-0019 — Complete studio scope, build order, and optional AI with the user's own key

- Status: approved by the owner (answers to the scope question, plain-language summary given).
- Decision: the app becomes a complete comic studio. Build order: story building and locations; consistency checks and review; export and backup; art tools (overlays, text, shapes); print pages. No built-in drawing engine or sketch pad.
- AI image generation: allowed as an optional add-on where the user enters their own API key. The app does not provide a key, does not pay for generation, and sends a picture or prompt only for an action the user starts. Before it is built: a privacy review (what is sent, to whom, with the user's consent), a cost note for the user, and a check that the user's comic stays theirs.
- Why: the owner wants a full journey from idea to finished comic. A drawing engine is high effort for a small gain because most comic makers draw in dedicated tools and import the result, which the app already supports.
- Research note: a search for an open-source drawing library returned no usable match; no library has been chosen, and none is needed for steps 1–3.

## ADR-0020 — Story outline and linking scenes to beats

- Status: decided by the assistant under the standing decision rule (ADR-0010); plain-language note given to the owner.
- Decision: the Story tab has an ordered outline of beats (title and summary). A scene can link to one beat with an optional field, shown as a dropdown in the panel details. The link is optional, so older projects keep working.
- Why: writers plan by story beats first and then draw the scenes; linking keeps the outline and the pages in step. Stored in the project file, no cloud, no cost.
- Next: show, on the outline, which scenes cover each beat, and warn when a beat has no scene (part of the Review step).

## ADR-0021 — Review screen: advisory checks, no automatic fixes

- Status: decided by the assistant under the standing decision rule (ADR-0010); plain-language note to the owner.
- Decision: a **Review** tab shows a summary (pages, scenes, scenes with a picture, dialogue lines, words, characters, places, beats, beats with a scene) and two lists. **Needs attention** holds likely gaps (a beat with no scene, a scene linked to a deleted beat, an empty page, speech with no speaker, an unnamed character or place). **Worth a look** holds suggestions (an empty scene description, an empty line, a speaker not in Characters). Each item has a **Go to** button that opens where it is fixed.
- The checks never change the story. They are computed from the project each time the tab is opened and are not saved.
- Why: the owner is not technical and needs to see gaps without the app making changes on their behalf. Keeping warnings separate from suggestions avoids alarm over normal draft work.
- Trade-offs: a speaker name is matched to Characters ignoring case and extra spaces; other spellings are only suggested. No automatic fixes.
- Tests: 8 unit tests in `src/review.test.mjs`; browser check of counts and "Go to" (PANEL 04 reached).

## ADR-0022 — Single-file backup and safe restore

- Status: decided by the assistant under the standing decision rule (ADR-0010); plain-language note to the owner.
- Decision: **Back up…** writes one `.json` file containing the whole project plus every valid picture from `<name>.assets/` (pictures are stored inside the backup as text). The backup has a version marker (`qissayBackup: 1`). **Restore from backup…** reads the backup, checks everything first (version, project shape, each picture's safe name and file signature), and only then writes a **new** project file and pictures folder. It never overwrites an existing project or pictures folder, and removes any partly written folder if something fails. The current project is not changed.
- Why: a single file is easy to copy to a USB drive or cloud folder the owner already uses, and the user keeps control of it (no Qissay service). Checking before writing protects against a damaged or foreign file wiping work.
- Trade-offs: backups are larger than the project file because pictures are included (limit 512 MB). Older backups are not versioned beyond the marker; a future format change needs a new version number.
- Tests: 3 Rust tests (base64 round trip, backup round trip with pictures, refusal of damaged, foreign and unsafe backups); owner walkthrough pending.

## ADR-0023 — Webtoon image export (PNG parts)

- Status: decided by the assistant under ADR-0010; plain-language note to the owner.
- Decision: **Export webtoon…** writes the comic as PNG files, 940 px wide, one column in reading order. Each scene shows its page and panel label, its picture (if any), its beat text, and its dialogue (speaker names on speech lines). Output is split into parts of about 1400 px high, never splitting a scene. Files are named "<title> - part N of M.png". Existing files are never replaced. Urdu text is right-aligned.
- Why: the vertical webtoon format (ADR-0004) is read on phones at this width. PNG is accepted by webtoon upload sites and needs no new library.
- Not included yet: PDF (needs a new library, which needs owner approval), print pages (step 5), and fonts beyond the system default for English text. Urdu text uses the system font, so it may look different on other computers.
- Tests: 4 layout unit tests, 1 Rust test for the export refusals; a browser check of canvas text. Owner walkthrough pending.
