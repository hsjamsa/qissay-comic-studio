import assert from "node:assert/strict";
import test from "node:test";
import { adjacentPanelId, deleteDialogueLine, deletePageFromProject, deletePanelFromPage, duplicatePageInProject, duplicatePanelOnPage, movePageInProject, movePanelOnPage, readingOrder, MAX_PANELS_PER_PAGE } from "./comicOperations.ts";
import { loadProject, parseProject, saveProject } from "./storage.ts";

const validStoredProject = {
  schemaVersion: 1,
  title: "Test project",
  subtitle: "Test",
  updatedAt: "2026-12-23T00:00:00.000Z",
  pages: [{ id: "page-1", number: 1, title: "Page 1", panels: [] }],
};

const page = {
  id: "page-test",
  number: 1,
  title: "Test page",
  panels: [
    { id: "a", label: "01", beat: "First beat", artNote: "A", dialogue: [{ id: "line-a", speaker: "A", text: "first line", kind: "speech" }], tone: "blue", layout: "square" },
    { id: "b", label: "02", beat: "Second beat", artNote: "B", dialogue: [{ id: "line-b", speaker: "B", text: "second line", kind: "caption" }], tone: "rose", layout: "wide" },
    { id: "c", label: "03", beat: "Third beat", artNote: "C", dialogue: [], tone: "mint", layout: "tall" },
  ],
};

test("moving a panel changes order while keeping the panel's content attached", () => {
  const moved = movePanelOnPage(page, "b", -1);

  assert.deepEqual(moved.panels.map((panel) => panel.id), ["b", "a", "c"]);
  assert.equal(moved.panels[0].dialogue[0].text, "second line");
  assert.equal(moved.panels[0].label, "01");
  assert.equal(moved.panels[1].label, "02");
  assert.deepEqual(page.panels.map((panel) => panel.id), ["a", "b", "c"]);
});

test("moving past either end leaves the page unchanged", () => {
  assert.equal(movePanelOnPage(page, "a", -1), page);
  assert.equal(movePanelOnPage(page, "c", 1), page);
  assert.equal(movePanelOnPage(page, "missing", 1), page);
});

test("keyboard panel navigation clamps to the first and last panel", () => {
  assert.equal(adjacentPanelId(page, "b", -1), "a");
  assert.equal(adjacentPanelId(page, "b", 1), "c");
  assert.equal(adjacentPanelId(page, "a", -1), "a");
  assert.equal(adjacentPanelId(page, "c", 1), "c");
});

test("unreadable saved data is reported without returning a replacement project", () => {
  globalThis.window = { localStorage: { getItem: () => "{broken json" } };

  assert.deepEqual(loadProject(), {
    project: null,
    error: "The saved project could not be opened. The original has not been changed.",
  });
});

test("saved data with missing panel fields is rejected", () => {
  globalThis.window = { localStorage: { getItem: () => JSON.stringify({ ...validStoredProject, pages: [{ ...validStoredProject.pages[0], panels: [{ id: "bad-panel" }] }] }) } };

  const result = loadProject();
  assert.equal(result.project, null);
  assert.match(result.error, /could not be read/);
});

test("projects saved before story notes and characters existed still load", () => {
  globalThis.window = { localStorage: { getItem: () => JSON.stringify(validStoredProject) } };

  const result = loadProject();
  assert.equal(result.error, null);
  assert.equal(result.project.title, "Test project");
});

test("story notes and characters are loaded when present and malformed ones are rejected", () => {
  const good = { ...validStoredProject, notes: [{ id: "n1", title: "Premise", body: "A lighthouse keeper" }], characters: [{ id: "c1", name: "Mara", description: "Radio tech" }] };
  globalThis.window = { localStorage: { getItem: () => JSON.stringify(good) } };
  assert.equal(loadProject().error, null);

  const bad = { ...validStoredProject, characters: [{ id: "c1" }] };
  globalThis.window = { localStorage: { getItem: () => JSON.stringify(bad) } };
  assert.equal(loadProject().project, null);
});

test("storage write failures return a clear warning", () => {
  globalThis.window = { localStorage: { setItem: () => { throw new Error("quota exceeded"); } } };

  assert.deepEqual(saveProject(validStoredProject), {
    ok: false,
    message: "Your browser could not save this project. Export or copy your work before closing this page.",
  });
});

test("reading order lists pages by number and panels in saved order", () => {
  const pages = [
    { id: "p2", number: 2, title: "Second", panels: [{ id: "c", label: "01", beat: "C", artNote: "", dialogue: [], tone: "blue", layout: "wide" }] },
    { id: "p1", number: 1, title: "First", panels: [
      { id: "a", label: "01", beat: "A", artNote: "", dialogue: [{ id: "l", speaker: "MARA", text: "Hi", kind: "speech" }], tone: "blue", layout: "wide" },
      { id: "b", label: "02", beat: "B", artNote: "", dialogue: [], tone: "gold", layout: "square" },
    ] },
  ];
  const steps = readingOrder(pages);
  assert.deepEqual(steps.map((s) => s.panelId), ["a", "b", "c"]);
  assert.deepEqual(steps.map((s) => s.pageNumber), [1, 1, 2]);
  assert.equal(steps[0].dialogue[0].text, "Hi");
  assert.equal(pages[0].number, 2, "source pages must not be reordered");
});

test("project files are accepted only when they match the project format", () => {
  assert.equal(parseProject(JSON.stringify(validStoredProject))?.title, "Test project");
  assert.equal(parseProject(JSON.stringify({ hello: "world" })), null);
  assert.equal(parseProject("not json at all"), null);
});

let counter = 0;
const newId = (prefix) => `${prefix}-new-${++counter}`;

test("duplicating a panel inserts a copy after it with new ids and relabels", () => {
  const result = duplicatePanelOnPage(page, "a", newId);
  assert.equal(result.panels.length, 4);
  assert.equal(result.panels[1].beat, "First beat");
  assert.notEqual(result.panels[1].id, "a");
  assert.notEqual(result.panels[1].dialogue[0].id, "line-a");
  assert.deepEqual(result.panels.map((panel) => panel.label), ["01", "02", "03", "04"]);
});

test("deleting a panel removes it and relabels the rest", () => {
  const result = deletePanelFromPage(page, "b");
  assert.deepEqual(result.panels.map((panel) => panel.id), ["a", "c"]);
  assert.deepEqual(result.panels.map((panel) => panel.label), ["01", "02"]);
});

test("panel duplicate is refused at the panel cap", () => {
  const full = { ...page, panels: Array.from({ length: MAX_PANELS_PER_PAGE }, (_, i) => ({ ...page.panels[0], id: `p${i}` })) };
  assert.equal(duplicatePanelOnPage(full, "p0", newId), full);
});

test("deleting a dialogue line removes only that line", () => {
  const result = deleteDialogueLine(page.panels[0], "line-a");
  assert.deepEqual(result.dialogue, []);
});

const pages = [
  { id: "p1", number: 1, title: "One", panels: [] },
  { id: "p2", number: 2, title: "Two", panels: page.panels },
];

test("moving a page swaps order and renumbers", () => {
  const result = movePageInProject(pages, "p2", -1);
  assert.deepEqual(result.map((p) => p.id), ["p2", "p1"]);
  assert.deepEqual(result.map((p) => p.number), [1, 2]);
});

test("duplicating a page copies its panels with new ids", () => {
  const result = duplicatePageInProject(pages, "p2", newId);
  assert.equal(result.length, 3);
  assert.equal(result[2].title, "Two (copy)");
  assert.equal(result[2].panels.length, 3);
  assert.notEqual(result[2].panels[0].id, "a");
  assert.deepEqual(result.map((p) => p.number), [1, 2, 3]);
});

test("deleting a page renumbers, and the last page cannot be deleted", () => {
  const result = deletePageFromProject(pages, "p1");
  assert.deepEqual(result.map((p) => p.id), ["p2"]);
  assert.equal(result[0].number, 1);
  assert.equal(deletePageFromProject([pages[0]], "p1").length, 1);
});
