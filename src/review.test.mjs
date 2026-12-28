import assert from "node:assert/strict";
import test from "node:test";
import { reviewProject } from "./review.ts";

const panel = (id, extra = {}) => ({ id, label: "01", beat: "A room.", artNote: "", dialogue: [], tone: "blue", layout: "wide", ...extra });
const baseProject = (extra = {}) => ({
  schemaVersion: 1,
  title: "T",
  subtitle: "S",
  updatedAt: "2026-12-23T00:00:00.000Z",
  pages: [{ id: "p1", number: 1, title: "Page 1", panels: [panel("s1")] }],
  ...extra,
});
const ids = (result) => result.issues.map((issue) => issue.id);

test("a clean project has no issues", () => {
  const result = reviewProject(baseProject({
    beats: [{ id: "b1", title: "Open", summary: "" }],
    characters: [{ id: "c1", name: "Maya", description: "" }],
    pages: [{ id: "p1", number: 1, title: "Page 1", panels: [panel("s1", { beatId: "b1", dialogue: [{ id: "d1", speaker: "maya", text: "Hi", kind: "speech" }] })] }],
  }));
  assert.deepEqual(result.issues, []);
});

test("a beat with no linked scene is flagged, and a linked one is not", () => {
  const result = reviewProject(baseProject({ beats: [{ id: "b1", title: "Open", summary: "" }, { id: "b2", title: "Close", summary: "" }] }));
  assert.ok(ids(result).includes("beat-uncovered-b1"));
  assert.ok(ids(result).includes("beat-uncovered-b2"));
  assert.equal(result.summary.beatsCovered, 0);
});

test("a scene linked to a deleted beat is flagged as a warning", () => {
  const result = reviewProject(baseProject({ pages: [{ id: "p1", number: 1, title: "Page 1", panels: [panel("s1", { beatId: "gone" })] }] }));
  const issue = result.issues.find((item) => item.id === "scene-missing-beat-s1");
  assert.equal(issue.severity, "warning");
  assert.deepEqual(issue.target, { section: "Pages", pageId: "p1", panelId: "s1" });
});

test("empty pages, empty descriptions and empty lines are reported", () => {
  const result = reviewProject(baseProject({
    pages: [
      { id: "p1", number: 1, title: "Page 1", panels: [panel("s1", { beat: "   ", dialogue: [{ id: "d1", speaker: "", text: "", kind: "caption" }] })] },
      { id: "p2", number: 2, title: "", panels: [] },
    ],
  }));
  assert.ok(ids(result).includes("scene-no-description-s1"));
  assert.ok(ids(result).includes("line-empty-d1"));
  assert.ok(ids(result).includes("page-empty-p2"));
});

test("speech without a speaker is a warning; unknown speakers are info", () => {
  const result = reviewProject(baseProject({
    characters: [{ id: "c1", name: "Maya", description: "" }],
    pages: [{ id: "p1", number: 1, title: "Page 1", panels: [panel("s1", { dialogue: [
      { id: "d1", speaker: "", text: "Who?", kind: "speech" },
      { id: "d2", speaker: "  MAYA ", text: "Me.", kind: "speech" },
      { id: "d3", speaker: "Omar", text: "Hey.", kind: "speech" },
      { id: "d4", speaker: "", text: "Rain falls.", kind: "caption" },
    ] })] }],
  }));
  assert.equal(result.issues.find((item) => item.id === "line-no-speaker-d1").severity, "warning");
  assert.ok(!ids(result).includes("line-unknown-speaker-d2"), "speaker match ignores case and spaces");
  assert.equal(result.issues.find((item) => item.id === "line-unknown-speaker-d3").severity, "info");
  assert.ok(!ids(result).includes("line-no-speaker-d4"), "captions do not need a speaker");
});

test("summary lists the names of saved characters", () => {
  const result = reviewProject(baseProject({ characters: [{ id: "c1", name: " Maya ", description: "" }, { id: "c2", name: "Ren", description: "" }] }));
  assert.equal(result.summary.characters, 2);
  assert.deepEqual(result.summary.characterNames, ["Maya", "Ren"]);
});

test("characters and places without names are flagged", () => {
  const result = reviewProject(baseProject({
    characters: [{ id: "c1", name: "  ", description: "" }],
    locations: [{ id: "l1", name: "", description: "" }],
  }));
  assert.ok(ids(result).includes("character-no-name-c1"));
  assert.ok(ids(result).includes("place-no-name-l1"));
});

test("summary counts scenes, pictures, lines and words", () => {
  const result = reviewProject(baseProject({
    notes: [{ id: "n1", title: "Premise", body: "One two three" }],
    beats: [{ id: "b1", title: "Open", summary: "Four words here" }],
    pages: [{ id: "p1", number: 1, title: "Page 1", panels: [
      panel("s1", { beat: "Five words in this scene", imageFile: "a.png", dialogue: [{ id: "d1", speaker: "A", text: "Hi there", kind: "speech" }] }),
      panel("s2", { beat: "", dialogue: [{ id: "d2", speaker: "", text: "", kind: "sfx" }] }),
    ] }],
  }));
  assert.equal(result.summary.scenes, 2);
  assert.equal(result.summary.scenesWithPicture, 1);
  assert.equal(result.summary.dialogueLines, 1);
  assert.equal(result.summary.words, 4 + 4 + 5 + 2); // note title+body, beat title+summary, scene, dialogue
});

test("review does not change the project", () => {
  const project = baseProject({ beats: [{ id: "b1", title: "Open", summary: "" }] });
  const before = JSON.stringify(project);
  reviewProject(project);
  assert.equal(JSON.stringify(project), before);
});
