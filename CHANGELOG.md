# Changelog

Changes that matter to the owner are recorded here. This project has not made a public release.

## Unreleased

- Added **Export webtoon…** (desktop app). Writes the comic as PNG parts, 940 px wide, in reading order, with pictures, beats and dialogue. Existing files are never replaced.
- Added **Back up…** and **Restore from backup…** (desktop app). A backup is one file holding the story and all pictures. Restore checks the backup first and always creates a new project, so nothing is overwritten.
- Added a **Review** tab: a summary of the project, a **Needs attention** list (likely gaps) and a **Worth a look** list (suggestions). Each item has a **Go to** button. The checks never change your story.
- Review summary now lists the names of saved characters under the Characters count.
- Characters now work like Places: a list of characters, click one to open its full sheet, and **Add a character** opens a new sheet that is saved only when you press **Save character**.
- Story tab now lists story notes and outline beats; click one to open its details (same pattern as Places).
- Added a **Story outline** on the Story tab: numbered beats (title and what happens) that you can reorder. Each scene's panel details has a **Story beat** dropdown to link it to a beat.
- Added **Places**: locations for the story with a picture, look, mood and notes, saved with the project and kept in the same format as characters.
- Added pictures for characters and scenes. Each character has a character sheet: a picture plus name, role, look, voice and notes. Each scene (storyboard panel) has a picture that also shows on the storyboard. Pictures are copied into a folder beside the project file (`<name>.assets/`), so they stay on your computer. Pictures up to 10 MB: PNG, JPEG, GIF or WebP.
- **Save as…** copies the pictures to the new file's folder.
- Simplified saving: the toolbar now has **Save** (writes to the current file, asks for a location only the first time, and switches on autosave) and **Save as…** (saves a copy elsewhere). The old "Save to file" button was the confusing duplicate.
- Speech balloons and the reading preview now keep line breaks typed with Enter, so an Urdu line and an English line show as two rows.
- The project title box is taller so Urdu Nastaliq letters are no longer clipped at the bottom.


- Added Urdu (right-to-left) support: text boxes and balloons detect direction automatically, with the bundled Noto Nastaliq Urdu font (OFL-1.1).
- Added comic tools: duplicate, delete, and move panels and pages (page move/duplicate/delete row above the page; panel duplicate/delete in the inspector); page titles are editable; dialogue lines can be renamed, changed between speech/caption/sound effect, and deleted; panels have tone and shape pickers; the artist's note is now an inline box. Limits: 500 pages per project, 100 panels per page. The last page cannot be deleted. Everything can be undone with Ctrl+Z.

- Added Undo and Redo (Undo/Redo buttons, Ctrl+Z, Ctrl+Y). Up to 100 steps per session; typing in one field merges into one step. Deleting a story note or character can be undone instead of asking first (ADR-0015).
- Added autosave to the project file (desktop app): after the first Save as or Open file, edits save automatically after a short pause, keeping the `.bak` backup. Closing saves waiting changes first, and asks before closing if the project was never saved to a file. The top bar shows Not saved to a file yet / Saving… / Saved to file name / Could not save.
- Added a desktop app wrapper (Tauri, Windows first; ADR-0012). Run `npm run desktop:dev` to try it, or `npm run desktop:build` for an installer.
- Added Save to file, Save as, and Open file (desktop app only). Project files are .json files in a folder you choose. Saving keeps the previous version as a .bak backup. Files that are not Qissay projects are rejected without changes.
- Added a Reading preview (Preview button): shows every page and panel in reading order with dialogue as text. Read-only; it does not change your project. Closes with the button or Escape (FR-12, ADR-0011).
- Added a standing rule: the assistant makes routine decisions itself and records them in the decision log (ADR-0010).
- Added Story notes and Characters screens: add, edit, and delete entries, saved in the browser with the project (replaces the placeholder screens).
- Established the product charter, project roles, product scope, requirements, provisional technical architecture, data-model direction, research notes, roadmap, quality/security plans, plain-language user guide, and decision log.
- Built a local storyboard prototype with editable scene descriptions and dialogue lines, page switching, panel selection/reordering, add-page/add-panel controls, and browser-local saving.
- Added focused automated checks for panel reordering, content attachment, and keyboard-navigation boundaries.
- Set the product direction: vertical-scroll webtoons first, writer-led first screen (provisional), open-source intent with no license chosen yet, browser-only saving for the prototype only. See ADR-0004 to ADR-0007.
- Verified the production build, focused tests, and whitespace checks on 2026-12-23. Browser-local storage is still not a backup; export/recovery remains unimplemented.
