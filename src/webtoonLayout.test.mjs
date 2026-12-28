import assert from "node:assert/strict";
import test from "node:test";
import { buildStripScenes, partFileName, splitIntoParts, STRIP_WIDTH } from "./webtoonLayout.ts";

const panel = (id, extra = {}) => ({ id, label: "01", beat: "A room.", artNote: "", dialogue: [], tone: "blue", layout: "wide", ...extra });
const pages = [
  { id: "p2", number: 2, title: "Second", panels: [panel("c", { beat: "Later." })] },
  { id: "p1", number: 1, title: "First", panels: [panel("a", { imageFile: "a.png", dialogue: [{ id: "d", speaker: "Mira", text: "Hi", kind: "speech" }] }), panel("b")] },
];

test("scenes follow page number then panel order", () => {
  const scenes = buildStripScenes(pages);
  assert.deepEqual(scenes.map((s) => s.key), ["a", "b", "c"]);
  assert.equal(scenes[0].imageFile, "a.png");
  assert.equal(scenes[0].lines[0].speaker, "Mira");
  assert.equal(scenes[2].pageNumber, 2);
});

test("parts never split a scene and respect the height limit", () => {
  const many = Array.from({ length: 30 }, (_, i) => ({ key: `k${i}`, pageNumber: 1, panelIndex: i + 1, beat: "x", imageFile: "p.png", lines: [] }));
  const parts = splitIntoParts(many, 1400);
  assert.ok(parts.length > 1);
  assert.equal(parts.flat().length, 30);
  assert.deepEqual(parts.flat().map((s) => s.key), many.map((s) => s.key));
});

test("a short comic is a single part", () => {
  assert.equal(splitIntoParts(buildStripScenes(pages)).length, 1);
  assert.equal(splitIntoParts([]).length, 0);
});

test("file names are safe and numbered for multi-part exports", () => {
  assert.equal(partFileName("My: comic/1", 0, 1), "My comic 1.png");
  assert.equal(partFileName("  ", 0, 1), "Qissay comic.png");
  assert.equal(partFileName("Tale", 1, 3), "Tale - part 2 of 3.png");
  assert.equal(STRIP_WIDTH, 940);
});
