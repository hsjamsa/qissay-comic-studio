import assert from "node:assert/strict";
import test from "node:test";
import { Autosave } from "./autosave.ts";

function createClock() {
  let nextId = 1;
  const timers = new Map();
  return {
    setTimer(callback, ms) {
      const id = nextId++;
      timers.set(id, { callback, ms });
      return id;
    },
    clearTimer(id) {
      timers.delete(id);
    },
    pending() {
      return timers.size;
    },
    delays() {
      return [...timers.values()].map((timer) => timer.ms);
    },
    tick() {
      const due = [...timers.values()];
      timers.clear();
      for (const timer of due) timer.callback();
    },
  };
}

function createDeferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

function setup(writeImpl, delayMs = 800) {
  const clock = createClock();
  const writes = [];
  const statuses = [];
  const autosave = new Autosave({
    delayMs,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
    onStatus: (status, message) => statuses.push({ status, message }),
    write: async (snapshot, path) => {
      writes.push({ snapshot, path });
      return writeImpl ? writeImpl(snapshot, path, writes.length - 1) : { ok: true };
    },
  });
  return { autosave, clock, writes, statuses };
}

test("autosave stays off without a file and reports unsaved changes", () => {
  const { autosave, clock, writes } = setup();

  autosave.notify({ text: "a" });
  autosave.notify({ text: "ab" });

  assert.equal(autosave.statusValue, "off");
  assert.equal(autosave.hasTarget(), false);
  assert.equal(autosave.hasUnsavedChanges(), true);
  assert.equal(autosave.targetPath, null);
  assert.equal(clock.pending(), 0);
  assert.equal(writes.length, 0);
});

test("opening a file sets a clean saved baseline without writing", async () => {
  const { autosave, writes } = setup();
  const loaded = { text: "from disk" };

  autosave.loadSaved("C:/comics/story.json", loaded);

  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.targetPath, "C:/comics/story.json");
  assert.equal(autosave.hasUnsavedChanges(), false);
  const result = await autosave.flush();
  assert.deepEqual(result, { ok: true });
  assert.equal(writes.length, 0);
});

test("rapid edits are coalesced into one write of the latest state after the delay", async () => {
  const { autosave, clock, writes, statuses } = setup();
  autosave.loadSaved("C:/comics/story.json", { text: "start" });

  autosave.notify({ text: "one" });
  autosave.notify({ text: "two" });
  autosave.notify({ text: "three" });

  assert.equal(autosave.statusValue, "saving");
  assert.equal(autosave.hasUnsavedChanges(), true);
  assert.equal(clock.pending(), 1);
  assert.deepEqual(clock.delays(), [800]);

  clock.tick();
  await settle();

  assert.deepEqual(writes, [{ snapshot: { text: "three" }, path: "C:/comics/story.json" }]);
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
  assert.deepEqual(statuses.map((entry) => entry.status), ["saved", "saving", "saved"]);
});

test("reverting to the saved state cancels a pending write", () => {
  const { autosave, clock, writes } = setup();
  const original = { text: "start" };
  autosave.loadSaved("C:/comics/story.json", original);

  autosave.notify({ text: "changed" });
  assert.equal(clock.pending(), 1);
  autosave.notify(original);
  assert.equal(clock.pending(), 0);
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
  assert.equal(writes.length, 0);
});

test("a failed autosave is reported and retried after the next change", async () => {
  let shouldFail = true;
  const { autosave, clock, writes, statuses } = setup(async () => {
    return shouldFail ? { ok: false, message: "Disk is full." } : { ok: true };
  });
  autosave.loadSaved("C:/comics/story.json", { text: "start" });

  autosave.notify({ text: "unsaved" });
  clock.tick();
  await settle();

  assert.equal(writes.length, 1);
  assert.equal(autosave.statusValue, "error");
  assert.equal(autosave.statusMessage, "Disk is full.");
  assert.equal(autosave.hasUnsavedChanges(), true);
  assert.equal(statuses.at(-1).status, "error");

  shouldFail = false;
  autosave.notify({ text: "unsaved again" });
  assert.equal(autosave.statusValue, "saving");
  clock.tick();
  await settle();

  assert.equal(writes.length, 2);
  assert.deepEqual(writes[1].snapshot, { text: "unsaved again" });
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
});

test("write failures thrown by the writer are caught as errors", async () => {
  const { autosave, clock } = setup(async () => {
    throw new Error("boom");
  });
  autosave.loadSaved("C:/comics/story.json", { text: "start" });
  autosave.notify({ text: "unsaved" });
  clock.tick();
  await settle();

  assert.equal(autosave.statusValue, "error");
  assert.equal(autosave.hasUnsavedChanges(), true);
});

test("writes are serialized and the newest change always lands last", async () => {
  const first = createDeferred();
  let active = 0;
  let maxActive = 0;
  const { autosave, clock, writes } = setup(async (snapshot, _path, index) => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    if (index === 0) await first.promise;
    active -= 1;
    return { ok: true };
  });
  autosave.loadSaved("C:/comics/story.json", { text: "start" });

  autosave.notify({ text: "first edit" });
  clock.tick();
  await settle();
  assert.equal(writes.length, 1);

  autosave.notify({ text: "second edit" });
  clock.tick();
  await settle();
  assert.equal(writes.length, 1, "second write waits for the first");

  first.resolve();
  await settle();

  assert.equal(maxActive, 1);
  assert.deepEqual(writes.map((write) => write.snapshot.text), ["first edit", "second edit"]);
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
});

test("explicit save writes immediately, switches the target file, and cancels pending autosave", async () => {
  const { autosave, clock, writes } = setup();
  const project = { text: "current" };

  const result = await autosave.saveTo("C:/comics/first.json", project);

  assert.deepEqual(result, { ok: true });
  assert.equal(autosave.targetPath, "C:/comics/first.json");
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
  assert.deepEqual(writes, [{ snapshot: project, path: "C:/comics/first.json" }]);

  autosave.notify({ text: "pending edit" });
  assert.equal(clock.pending(), 1);
  const savedAs = { text: "saved elsewhere" };
  const second = await autosave.saveTo("C:/comics/second.json", savedAs);

  assert.deepEqual(second, { ok: true });
  assert.equal(clock.pending(), 0);
  assert.equal(autosave.targetPath, "C:/comics/second.json");
  assert.deepEqual(writes.at(-1), { snapshot: savedAs, path: "C:/comics/second.json" });
  clock.tick();
  await settle();
  assert.equal(writes.length, 2);
});

test("a save requested while an autosave is in flight waits and writes last", async () => {
  const hold = createDeferred();
  const { autosave, clock, writes } = setup(async (_snapshot, _path, index) => {
    if (index === 0) await hold.promise;
    return { ok: true };
  });
  autosave.loadSaved("C:/comics/old.json", { text: "start" });

  autosave.notify({ text: "autosave in flight" });
  clock.tick();
  await settle();

  const savedAs = { text: "new file" };
  const pending = autosave.saveTo("C:/comics/new.json", savedAs);
  hold.resolve();
  assert.deepEqual(await pending, { ok: true });

  assert.equal(writes.length, 2);
  assert.deepEqual(writes[1], { snapshot: savedAs, path: "C:/comics/new.json" });
  assert.equal(autosave.targetPath, "C:/comics/new.json");
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
});

test("a stale write finishing after another file is opened does not mark the new file saved", async () => {
  const hold = createDeferred();
  const { autosave, clock, writes } = setup(async (_snapshot, _path, index) => {
    if (index === 0) await hold.promise;
    return { ok: true };
  });
  autosave.loadSaved("C:/comics/old.json", { text: "old start" });

  autosave.notify({ text: "old edit" });
  clock.tick();
  await settle();
  assert.equal(writes.length, 1);

  const opened = { text: "opened file" };
  autosave.loadSaved("C:/comics/opened.json", opened);
  hold.resolve();
  await settle();

  assert.equal(writes.length, 1, "the stale write never writes the opened project to the old path");
  assert.equal(autosave.targetPath, "C:/comics/opened.json");
  assert.equal(autosave.statusValue, "saved");
  assert.equal(autosave.hasUnsavedChanges(), false);
});

test("flush writes pending changes immediately and leaves the timer cancelled", async () => {
  const { autosave, clock, writes } = setup();
  autosave.loadSaved("C:/comics/story.json", { text: "start" });

  autosave.notify({ text: "closing edit" });
  assert.equal(clock.pending(), 1);

  const result = await autosave.flush();

  assert.deepEqual(result, { ok: true });
  assert.equal(clock.pending(), 0);
  assert.deepEqual(writes.map((write) => write.snapshot.text), ["closing edit"]);
  assert.equal(autosave.statusValue, "saved");

  const again = await autosave.flush();
  assert.deepEqual(again, { ok: true });
  assert.equal(writes.length, 1);
});

test("flush reports a failed write so the app can keep the window open", async () => {
  const { autosave } = setup(async () => ({ ok: false, message: "Permission denied." }));
  autosave.loadSaved("C:/comics/story.json", { text: "start" });
  autosave.notify({ text: "cannot save" });

  const result = await autosave.flush();

  assert.deepEqual(result, { ok: false, message: "Permission denied." });
  assert.equal(autosave.hasUnsavedChanges(), true);
  assert.equal(autosave.statusValue, "error");
});
