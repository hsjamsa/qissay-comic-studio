# Getting started — plain-language guide

**This guide describes the intended first prototype. Features and limitations are updated as the app changes.**

## What is this app for?

It is meant to help you keep a comic's idea, characters, script, page plan, artwork references, and dialogue together. You can continue drawing in the art app you already use.

## What the current prototype does

- Shows a sample comic page and its panels.
- Lets you select a panel, edit its scene description and dialogue lines, and move it earlier or later.
- Lets you add dialogue lines, panels, and pages, and switch pages using the page tabs.
- Lets you move panel selection with the left and right arrow keys when focus is not inside a text or form field.
- Attempts to save project text in the current browser on this device and shows a save state.
- Desktop app only: **Save**, **Save as…** and **Open file** work with real project files on your computer. **Save** writes to your current file (it asks where to put it the first time); **Save as…** saves a copy somewhere else. After the first save or open, edits save automatically to that same file, and each save keeps the previous version as a `.bak` backup.
- Closing the desktop app asks first if the project was never saved to a file, and saves any waiting changes before closing.
- Shows the first dialogue line as a sample balloon in the storyboard; all dialogue lines remain editable in the panel details.
- Uses original placeholder scene illustrations; they are not uploaded images and cannot be changed yet.

## What it does not do yet

It is not a finished comic-making product. It does not yet offer project backup/export, multiple story/character editors, image import, full version history, collaboration, professional lettering, print-ready files, AI art, or cloud backup. Please do not rely on it as your only copy of valuable work yet.

## Undo and redo

Use the **Undo** and **Redo** buttons in the top bar, or press Ctrl+Z and Ctrl+Y (Cmd+Z on a Mac). Up to 100 steps are remembered while the app is open; the history is cleared when you close the app or open a different file. Deleting a story note or character can be undone, so there is no confirmation question.

## Pictures and character sheets

- **Characters:** open the Characters tab. It shows your list of characters. Press **＋ Add a character** to open a full sheet, fill it in, then press **Save character** (it is added only when you save). Click a name in the list to edit it; **Delete character** is at the bottom of its page. Use **Add picture** on the sheet to add a portrait. Save the project file first (pictures are stored beside it).
- **Scenes:** select a panel on the storyboard; the inspector has a **Scene picture** box. The picture also appears on that panel in the storyboard.
- Pictures are copied into a folder named after your project file (for example `My comic.assets`). Keep that folder next to the project file.

## Places

The **Places** tab holds locations: a name, a picture, what it looks like, its mood and story notes. Use the same steps as characters.

## Story outline

The **Story** tab has a list of **Story notes** and a list of **Story outline** beats. Click one to open its details. Use **Add beat** to create a beat, give it a title and say what happens, and use the **▲ Up** / **▼ Down** buttons beside each beat in the list to reorder them. The numbers update straight away. In the Pages tab, select a panel and choose its beat in **Story beat** in the panel details.

## Backup and restore

Use **Back up…** to make one file with your story and all its pictures. Keep it somewhere safe, such as a USB drive. Use **Restore from backup…** to create a new project from that file. Restoring never replaces your current project or any existing file; choose a new name when asked.

## Export a webtoon

Click **Export webtoon…**, pick a folder, and the comic is saved as PNG parts (for example "My comic - part 1 of 2.png"). Long comics are split into several parts. Files that already exist are not replaced; choose a new folder or rename the old files first.

## Review

The **Review** tab (the ✓ button in the left bar) counts what is in your story and points out gaps. **Needs attention** lists likely problems, such as a beat with no scene or speech with no speaker. **Worth a look** lists suggestions, such as a scene with no description or a speaker who is not in Characters yet. Press **Go to** beside an item to open the place where it can be fixed. Review never changes your story; you decide what to do.

## Where work is kept

In the desktop app, work is kept in a project file in a folder you choose. After you save or open a file once, later edits save to it automatically; the previous version is kept as a `.bak` backup next to it. The browser version keeps a draft in the browser only, which is **not a backup** and can be lost by clearing browser data or changing computers. A save error means the latest edit may not have been stored; copy important text somewhere safe before closing.

## How to try the prototype

1. Open the Qissay page.
2. Select one of the panels in the large page preview.
3. Edit its scene description or any dialogue line on the right; use “Add line” to create another.
4. Try “Move earlier” or “Move later” and check that the text stays with the same panel.
5. Use the left/right arrow keys to move panel focus when not typing in a form field.
6. Add a panel or page, then use page tabs to switch between pages.
7. Use the Story and Characters buttons to add notes and characters.
8. In the desktop app, click **Save**, pick a folder, then edit something and watch the top-right label change from **Not saved to a file yet** to **Saving…** and then **Saved to** your file name. Close and reopen the app, use **Open file**, and check your edit is there.

You do not need to read code or install development tools to review a built preview. Tell us what was confusing, what felt useful, and what you expected to happen. Please use fictional test details until reliable backup is implemented.

## Language

“Reading order” means the order a reader follows panels. An “artist's note” describes visual intent, not a command to draw exactly one way. A “caption” is narration or other non-spoken text. “Sound effect” is on-page sound lettering. Terms like bleed, trim, and safe area will be explained before print settings become a user-facing promise.
