import assert from "node:assert/strict";
import test from "node:test";
import { parseProject } from "./storage.ts";

function projectWith(extraPanel = {}, extraCharacter = {}) {
  return {
    schemaVersion: 1,
    title: "Test",
    subtitle: "",
    updatedAt: "2026-12-23T00:00:00.000Z",
    characters: [{ id: "c-1", name: "Mira", description: "", role: "hero", look: "tall", voice: "soft", imageFile: "img-1-2.png", ...extraCharacter }],
    pages: [{
      id: "page-1", number: 1, title: "", panels: [{
        id: "panel-1", label: "1", beat: "", artNote: "", tone: "blue", layout: "wide", dialogue: [], imageFile: "img-3-4.jpg", ...extraPanel,
      }],
    }],
  };
}

test("character sheet fields and picture references survive a round trip", () => {
  const parsed = parseProject(JSON.stringify(projectWith()));
  assert.ok(parsed);
  assert.equal(parsed.characters[0].imageFile, "img-1-2.png");
  assert.equal(parsed.characters[0].role, "hero");
  assert.equal(parsed.pages[0].panels[0].imageFile, "img-3-4.jpg");
});

test("older projects without picture or sheet fields still open", () => {
  const old = projectWith();
  delete old.characters[0].imageFile;
  delete old.characters[0].role;
  delete old.pages[0].panels[0].imageFile;
  assert.ok(parseProject(JSON.stringify(old)));
});

test("a picture reference that is not text is refused", () => {
  assert.equal(parseProject(JSON.stringify(projectWith({ imageFile: 42 }))), null);
  assert.equal(parseProject(JSON.stringify(projectWith({}, { imageFile: { path: "/etc/x" } }))), null);
});
