import type { ComicProject } from "./types";

const STORAGE_KEY = "comic-studio.project.v1";

export type SaveResult = { ok: true } | { ok: false; message: string };

export type LoadResult = { project: ComicProject | null; error: string | null };

const MAX_PROJECT_BYTES = 5 * 1024 * 1024;

export function loadProject(): LoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { project: null, error: null };
    if (new Blob([raw]).size > MAX_PROJECT_BYTES) {
      return { project: null, error: "The saved project is larger than this prototype can safely open. The original has not been changed." };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isComicProject(parsed)) {
      return { project: null, error: "The saved project could not be read. The original has not been changed." };
    }
    return { project: parsed, error: null };
  } catch {
    return { project: null, error: "The saved project could not be opened. The original has not been changed." };
  }
}

export function saveProject(project: ComicProject): SaveResult {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    return { ok: true };
  } catch {
    return { ok: false, message: "Your browser could not save this project. Export or copy your work before closing this page." };
  }
}

export function parseProject(raw: string): ComicProject | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isComicProject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isComicProject(value: unknown): value is ComicProject {
  if (!isRecord(value)) return false;
  return value.schemaVersion === 1
    && typeof value.title === "string"
    && typeof value.subtitle === "string"
    && typeof value.updatedAt === "string"
    && (value.notes === undefined || (Array.isArray(value.notes) && value.notes.length <= 500 && value.notes.every((note) => isRecord(note)
      && typeof note.id === "string" && typeof note.title === "string" && typeof note.body === "string")))
    && (value.characters === undefined || (Array.isArray(value.characters) && value.characters.length <= 500 && value.characters.every((character) => isRecord(character)
      && typeof character.id === "string" && typeof character.name === "string" && typeof character.description === "string"
      && optionalText(character.role) && optionalText(character.look) && optionalText(character.voice) && optionalText(character.imageFile))))
    && (value.locations === undefined || (Array.isArray(value.locations) && value.locations.length <= 500 && value.locations.every((location) => isRecord(location)
      && typeof location.id === "string" && typeof location.name === "string" && typeof location.description === "string"
      && optionalText(location.look) && optionalText(location.mood) && optionalText(location.imageFile))))
    && (value.beats === undefined || (Array.isArray(value.beats) && value.beats.length <= 500 && value.beats.every((beat) => isRecord(beat)
      && typeof beat.id === "string" && typeof beat.title === "string" && typeof beat.summary === "string")))
    && Array.isArray(value.pages)
    && value.pages.length <= 500
    && value.pages.every((page) => isRecord(page)
      && typeof page.id === "string"
      && Number.isSafeInteger(page.number)
      && (page.number as number) > 0
      && typeof page.title === "string"
      && Array.isArray(page.panels)
      && page.panels.length <= 100
      && page.panels.every((panel) => isRecord(panel)
        && typeof panel.id === "string"
        && typeof panel.label === "string"
        && typeof panel.beat === "string"
        && typeof panel.artNote === "string"
        && optionalText(panel.imageFile)
        && ["blue", "rose", "gold", "mint"].includes(String(panel.tone))
        && ["wide", "square", "tall"].includes(String(panel.layout))
        && Array.isArray(panel.dialogue)
        && panel.dialogue.length <= 100
        && panel.dialogue.every((line) => isRecord(line)
          && typeof line.id === "string"
          && typeof line.text === "string"
          && typeof line.speaker === "string"
          && ["speech", "caption", "sfx"].includes(String(line.kind)))));
}

/** Optional text fields may be missing, but must be text when present. */
function optionalText(value: unknown): boolean {
  return value === undefined || (typeof value === "string" && value.length <= 2000);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
