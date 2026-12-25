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
