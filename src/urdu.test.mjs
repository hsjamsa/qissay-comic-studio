import assert from "node:assert/strict";
import test from "node:test";
import { parseProject } from "./storage.ts";

const urduTitle = "میری کہانی";
const urduLine = "یہ ایک اردو مکالمہ ہے، جو دائیں سے بائیں لکھا جاتا ہے۔";

test("Urdu title and dialogue survive a save and load round trip", () => {
  const project = {
    schemaVersion: 1,
    title: urduTitle,
    subtitle: "",
    updatedAt: "2026-12-23T00:00:00.000Z",
    pages: [{
      id: "page-1", number: 1, title: "صفحہ ۱", panels: [{
        id: "panel-1", label: "1", beat: "منظر", artNote: "", tone: "blue", layout: "wide",
        dialogue: [{ id: "line-1", speaker: "علی", kind: "speech", text: urduLine }],
      }],
    }],
  };
  const parsed = parseProject(JSON.stringify(project));
  assert.ok(parsed, "project should parse");
  assert.equal(parsed.title, urduTitle);
  assert.equal(parsed.pages[0].title, "صفحہ ۱");
  assert.equal(parsed.pages[0].panels[0].dialogue[0].text, urduLine);
  assert.equal(parsed.pages[0].panels[0].dialogue[0].speaker, "علی");
});
