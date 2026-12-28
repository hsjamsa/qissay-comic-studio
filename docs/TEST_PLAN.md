# Testing and quality plan

## Quality promise

A passing automated check does not prove that the app is pleasant, accessible, legally compliant, or safe for a creator's only copy. The owner remains the final tester and approver; their feedback will be captured and acted on.

## Test levels

1. **Static checks:** formatter, type-check, lint, dependency/license inventory, production build.
2. **Domain tests:** stable IDs, project validation, page/panel reorder, dialogue references, version migration, import/export round trip.
3. **UI behavior tests:** create/edit/reorder, save status, confirmation/error messages, keyboard operation, page preview.
4. **End-to-end tests:** create a new project, add story/character/script/page, save, reload, preview, export and restore.
5. **Accessibility review:** keyboard-only journey, focus visibility/order, semantic labels, zoom/reflow, contrast, screen-reader smoke test, automated scan. Do not claim WCAG certification on automated results alone.
6. **Security/privacy checks:** confirm initial app has no project-data network requests; malformed/oversized import; HTML/SVG injection attempt; corrupted storage; blocked persistence; external references not fetched.
7. **Manual owner review:** give plain-language steps and ask the owner to try tasks and report confusion. This stage cannot be performed by the coding assistant and must not be claimed complete until the owner responds.

## Initial acceptance journey

Given a fresh app:

1. Create a new comic project.
2. Add a character and a short story note.
3. Create a page with at least two panels and distinct dialogue text.
4. Move one panel and verify its dialogue stays with it and visible reading order updates.
5. Reload or reopen; verify project data persists, or clearly identify that persistence failed. Current browser-local storage is best-effort and must not be treated as a backup.
6. Preview/read through the page (full-page reader preview is not implemented in this prototype).
7. Export/import a backup once implemented and verify equivalent content.

## Bug handling

- Treat loss, corruption, unintended network transmission, unsafe file parsing, and edits to the wrong page/project as highest priority.
- Add a behavior-focused regression test for each reproducible bug where practical.
- Never hide or skip failing tests to report green.
- Distinguish “not run,” “blocked,” “failed,” and “passed” in reports.
- Keep test comic content fictional and original; do not place owner personal details or sensitive stories into public fixtures.

## Current environment observation

At initial setup, Node.js and npm are installed. Rust/Cargo were not detected. The provisional web prototype can therefore be tested without installing a desktop toolchain. This is an environment check, not a requirement to adopt Rust.

## Desktop file saving (owner walkthrough)

Run `npm run desktop:dev` (developer) or install the Qissay installer.

1. Click **Save**, choose a folder, and save. Expect a `.json` file in that folder and a message naming it. Click **Save** again: expect no location window and the same file to update.
2. Edit a panel's dialogue, click **Save**. Expect the same file to update and a `.bak` file to appear with the previous version.
3. Click **Open file**, confirm, and pick the file. Expect the project to load with your last edits.
4. Pick a non-project `.json` or a `.txt` file in **Open file**. Expect a clear message and no change to the project on screen.
5. Cancel the Save and Open windows. Expect no change and no error.

Automated: `cargo test` in `src-tauri/` covers path rules, backup, and size/folder guards.

### Owner walkthrough result (owner report, 2026-12-26)

Steps 1, 2, 3, and 5 passed in the owner's words ("all tests completed"). Step 4: the Open window listed only `.json` project files, so other file types could not be selected. This is the intended filter working; rejection of a wrong `.json` remains covered by the `parseProject` automated test.

## Autosave to the project file (owner walkthrough)

Use the desktop app.

1. On a fresh app, look at the top-right save label: expect **Not saved to a file yet**. Close the window: expect a question asking whether to close, because the project is not in a file. Choose Cancel.
2. Click **Save**, choose a folder, and save. Expect the label to read **Saved to** and the file name.
3. Edit a scene description. Wait a second or two. Expect **Saving…** then **Saved to** and the file name. Open the same file with **Open file**: expect the edit to be there, and a `.bak` file to sit next to it.
4. Change a dialogue line and immediately close the window. Expect the window to close without a prompt, and the file to contain the change when reopened.
5. Reopen the app, open your project file, make an edit, wait for **Saved**, then close. Expect no prompt and no lost edit.
6. Make an edit and close the window before the save finishes. Expect the window to close and the edit to be in the file.

Automated: `npm test` covers the autosave timing, queued writes, stale-write protection, failures, and save-before-close flush (`src/autosave.test.mjs`).

## Undo and redo (owner walkthrough)

Use the desktop app or the browser version.

1. Open a project. Click **Undo** before making any change: expect it to be greyed out.
2. Type a few words into a scene description, pause, then type more. Press Ctrl+Z: expect the words typed in the same burst to go back together.
3. Press Ctrl+Y: expect the text to come back. Press Ctrl+Z inside a dialogue box: expect the same behaviour.
4. Add a story note, then delete it. Press Ctrl+Z: expect the note to come back, with no question asked when deleting.
5. Change the project title, then use the Undo button: expect the old title.
6. Open a different project file: expect Undo to be greyed out again.

Automated: `npm test` covers the history (`src/history.test.mjs`): merging, the 100-step limit, copies, and redo clearing.

## Comic tools (owner walkthrough, pending)

Automated: `npm test` covers duplicate, delete and move for panels and pages, dialogue line delete, panel and page limits, and last-page protection (42/42 passed).

Owner walkthrough, not yet done: add/duplicate/delete a panel and page; rename a page title; change a dialogue speaker and line type; delete a dialogue line; change tone and shape; edit the artist's note; undo each action with Ctrl+Z.

## Pictures and character sheets (owner walkthrough, pending)

1. Save the project to a file (Save). 2. Characters tab: the list shows; press Add a character, fill in the full sheet, press Save character; the name appears in the list. Click it, then Add picture; the portrait appears. 3. Fill in role, look and voice; close and reopen the app; they are still there. 4. Pages tab: select a panel, Add picture under Scene picture; the picture shows on the storyboard panel. 5. Save as… to a new name: the pictures still show in the new copy. 6. Try a file that is not a picture (e.g. a .txt renamed .png): it should be refused with a message.

## Story outline (owner walkthrough, pending)

1. Story tab: notes and beats both show as lists; click Add beat, it opens its own page; give it a title and summary, go back to the list; add a second beat; on the list, press ▲ Up beside the second beat; it moves to first and the numbers update. 2. Pages tab: select a panel; in Story beat pick the beat; it shows in the dropdown. 3. Save, close and reopen; beats and the link are still there. 4. Delete a beat, then Undo; it comes back.

## Places (owner walkthrough, pending)

1. Click Places in the left bar; the heading says "Places". 2. Add place, type a name, look, mood and notes; switch to another tab and back; the text is still there. 3. Save, close and reopen the app; the place is still there. 4. Add picture (desktop app) and check it shows. 5. Delete place, then Undo; it comes back.

## Review (owner walkthrough, pending)

1. Click Review (✓ in the left bar); the summary numbers match your story. 2. Add a beat with no scene: it appears under Needs attention. Press Go to; it opens the Story tab. 3. Add speech with a speaker name not in Characters: it appears under Worth a look. Press Go to; it opens that panel. 4. Fix the gaps; the lists get shorter. 5. Check that the story text is unchanged after reviewing.

## Backup and restore (owner walkthrough, pending)

1. Save a project with at least one picture (Save, then add a picture).
2. Click **Back up…**, choose a name. Expect a "Backup saved" message.
3. Click **Restore from backup…**, pick that backup, and give a new name. Expect "Restored to …".
4. Click **Open file** and open the restored file. Confirm the title, story and pictures are there.
5. Repeat step 3 and choose the same name as an existing file. Expect a refusal and no overwrite.

## Webtoon export (owner walkthrough, pending)

1. Save the project, add a picture to a panel and some dialogue.
2. Click **Export webtoon…** and choose an empty folder.
3. Open the PNG files. Expect the scenes in order, the picture, the text, and Urdu lines right-aligned.
4. Click **Export webtoon…** again and choose the same folder. Expect a refusal and no replaced files.

## Urdu support (owner walkthrough, pending)

1. Open Qissay. In the project title, type `میری کہانی`. Expected: Urdu appears right-aligned, correctly joined, in the Nastaliq style.
2. Open a panel. In the speaker box, type an Urdu name. In the dialogue box, type an Urdu line with a comma and a full stop. Expected: the line on the panel reads right-to-left, and punctuation sits at the correct end.
3. Type English in the same box. Expected: English stays left-to-right.
4. Close and reopen the project. Expected: all Urdu text is still there, unchanged.
