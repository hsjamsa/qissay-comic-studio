import assert from "node:assert/strict";
import test from "node:test";
import { History } from "./history.ts";

function createClock(start = 0) {
  let time = start;
  return {
    now: () => time,
    advance(ms) {
      time += ms;
    },
  };
}

test("starts with nothing to undo or redo", () => {
  const history = new History({ text: "a" });
  assert.equal(history.canUndo, false);
  assert.equal(history.canRedo, false);
  assert.equal(history.undo(), null);
  assert.equal(history.redo(), null);
});

test("undo and redo walk through recorded states", () => {
  const history = new History({ text: "a" });
  history.record({ text: "b" });
  history.record({ text: "c" });
  assert.equal(history.undoDepth, 2);
  assert.deepEqual(history.undo(), { text: "b" });
  assert.deepEqual(history.undo(), { text: "a" });
  assert.equal(history.undo(), null);
  assert.deepEqual(history.redo(), { text: "b" });
  assert.deepEqual(history.redo(), { text: "c" });
  assert.equal(history.redo(), null);
  assert.equal(history.canRedo, false);
});

test("a new edit after undo clears the redo steps", () => {
  const history = new History({ text: "a" });
  history.record({ text: "b" });
  history.record({ text: "c" });
  history.undo();
  assert.equal(history.canRedo, true);
  history.record({ text: "d" });
  assert.equal(history.canRedo, false);
  assert.deepEqual(history.redo(), null);
  assert.deepEqual(history.undo(), { text: "b" });
});

test("stored history is not affected by later mutation of caller objects", () => {
  const first = { text: "a", items: [1] };
  const history = new History(first);
  first.items.push(2);
  const second = { text: "b", items: [3] };
  history.record(second);
  second.items.push(4);
  assert.deepEqual(history.undo(), { text: "a", items: [1] });
  const redo = history.redo();
  redo.items.push(5);
  assert.deepEqual(history.undo(), { text: "a", items: [1] });
  assert.deepEqual(history.redo(), { text: "b", items: [3] });
});

test("same-key typing within the window merges into one undo step", () => {
  const clock = createClock();
  const history = new History({ text: "" }, { now: clock.now });
  history.record({ text: "h" }, "beat");
  clock.advance(300);
  history.record({ text: "he" }, "beat");
  clock.advance(300);
  history.record({ text: "hel" }, "beat");
  assert.equal(history.undoDepth, 1);
  assert.deepEqual(history.undo(), { text: "" });
  assert.deepEqual(history.redo(), { text: "hel" });
});

test("continuous typing keeps extending the merge window", () => {
  const clock = createClock();
  const history = new History({ text: "" }, { now: clock.now, coalesceMs: 1000 });
  history.record({ text: "a" }, "beat");
  clock.advance(900);
  history.record({ text: "ab" }, "beat");
  clock.advance(900);
  history.record({ text: "abc" }, "beat");
  assert.equal(history.undoDepth, 1);
  clock.advance(1000);
  history.record({ text: "abcd" }, "beat");
  assert.equal(history.undoDepth, 2);
  assert.deepEqual(history.undo(), { text: "abc" });
});

test("a different key starts a new undo step", () => {
  const clock = createClock();
  const history = new History({ a: "", b: "" }, { now: clock.now });
  history.record({ a: "x", b: "" }, "field-a");
  clock.advance(100);
  history.record({ a: "x", b: "y" }, "field-b");
  assert.equal(history.undoDepth, 2);
  assert.deepEqual(history.undo(), { a: "x", b: "" });
  assert.deepEqual(history.undo(), { a: "", b: "" });
});

test("edits without a key never merge", () => {
  const clock = createClock();
  const history = new History({ n: 0 }, { now: clock.now });
  history.record({ n: 1 });
  clock.advance(10);
  history.record({ n: 2 });
  assert.equal(history.undoDepth, 2);
  assert.deepEqual(history.undo(), { n: 1 });
});

test("a pause longer than the window starts a new undo step", () => {
  const clock = createClock();
  const history = new History({ text: "" }, { now: clock.now, coalesceMs: 1200 });
  history.record({ text: "a" }, "beat");
  clock.advance(1200);
  history.record({ text: "ab" }, "beat");
  assert.equal(history.undoDepth, 2);
  assert.deepEqual(history.undo(), { text: "a" });
});

test("editing after undo does not merge with the undone typing step", () => {
  const clock = createClock();
  const history = new History({ text: "" }, { now: clock.now });
  history.record({ text: "a" }, "beat");
  clock.advance(100);
  history.record({ text: "ab" }, "beat");
  assert.deepEqual(history.undo(), { text: "" });
  clock.advance(100);
  history.record({ text: "z" }, "beat");
  assert.equal(history.undoDepth, 1);
  assert.deepEqual(history.undo(), { text: "" });
  assert.deepEqual(history.redo(), { text: "z" });
});

test("the oldest steps are dropped beyond the limit", () => {
  const history = new History({ n: 0 }, { limit: 3 });
  for (let n = 1; n <= 5; n += 1) history.record({ n });
  assert.equal(history.undoDepth, 3);
  assert.deepEqual(history.undo(), { n: 4 });
  assert.deepEqual(history.undo(), { n: 3 });
  assert.deepEqual(history.undo(), { n: 2 });
  assert.equal(history.undo(), null);
});

test("reset clears both undo and redo stacks", () => {
  const history = new History({ text: "a" });
  history.record({ text: "b" });
  history.undo();
  history.reset({ text: "loaded" });
  assert.equal(history.canUndo, false);
  assert.equal(history.canRedo, false);
  assert.equal(history.undo(), null);
  history.record({ text: "edited" });
  assert.deepEqual(history.undo(), { text: "loaded" });
});

test("replaceCurrent changes the baseline without adding a step", () => {
  const history = new History({ text: "a" });
  history.record({ text: "b" });
  history.replaceCurrent({ text: "b", saved: true });
  assert.equal(history.undoDepth, 1);
  assert.deepEqual(history.undo(), { text: "a" });
  assert.deepEqual(history.redo(), { text: "b", saved: true });
});
