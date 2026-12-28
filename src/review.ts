import type { ComicProject } from "./types";

/** Where a review item sends the user when they press "Go to". */
export type ReviewSection = "Story" | "Pages" | "Characters" | "Places";

export interface ReviewTarget {
  section: ReviewSection;
  pageId?: string;
  panelId?: string;
}

export interface ReviewIssue {
  id: string;
  /** "warning" = likely a gap to fix; "info" = worth a look, not an error. */
  severity: "warning" | "info";
  area: ReviewSection;
  message: string;
  target: ReviewTarget;
}

export interface ReviewSummary {
  pages: number;
  scenes: number;
  scenesWithPicture: number;
  dialogueLines: number;
  words: number;
  characters: number;
  characterNames: string[];
  places: number;
  beats: number;
  beatsCovered: number;
}

export interface ReviewResult {
  summary: ReviewSummary;
  issues: ReviewIssue[];
}

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const normaliseName = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();

/** Checks a project for gaps and mismatches. Pure: it never changes the project. */
export function reviewProject(project: ComicProject): ReviewResult {
  const beats = project.beats ?? [];
  const characters = project.characters ?? [];
  const locations = project.locations ?? [];
  const beatIds = new Set(beats.map((beat) => beat.id));
  const scenes = project.pages.flatMap((page) => page.panels.map((panel) => ({ page, panel })));
  const linkedBeatIds = new Set(scenes.map(({ panel }) => panel.beatId).filter((id): id is string => Boolean(id) && beatIds.has(id as string)));
  const characterNames = new Set(characters.map((character) => normaliseName(character.name)).filter(Boolean));
  const issues: ReviewIssue[] = [];

  beats.forEach((beat, index) => {
    if (!linkedBeatIds.has(beat.id)) {
      issues.push({
        id: `beat-uncovered-${beat.id}`,
        severity: "warning",
        area: "Story",
        message: `Beat ${index + 1} (${beat.title || "Untitled beat"}) has no scene linked to it yet.`,
        target: { section: "Story" },
      });
    }
  });

  project.pages.forEach((page) => {
    const pageName = page.title || `Page ${page.number}`;
    if (page.panels.length === 0) {
      issues.push({ id: `page-empty-${page.id}`, severity: "warning", area: "Pages", message: `${pageName} has no scenes.`, target: { section: "Pages", pageId: page.id } });
    }
  });

  scenes.forEach(({ page, panel }) => {
    const where = `${page.title || `Page ${page.number}`}, panel ${panel.label}`;
    const target = { section: "Pages" as const, pageId: page.id, panelId: panel.id };
    if (panel.beatId && !beatIds.has(panel.beatId)) {
      issues.push({ id: `scene-missing-beat-${panel.id}`, severity: "warning", area: "Pages", message: `${where} is linked to a story beat that no longer exists. Choose a beat or leave it unlinked.`, target });
    }
    if (!panel.beat.trim()) {
      issues.push({ id: `scene-no-description-${panel.id}`, severity: "info", area: "Pages", message: `${where} has no scene description.`, target });
    }
    panel.dialogue.forEach((line) => {
      const lineTarget = { ...target };
      if (!line.text.trim()) {
        issues.push({ id: `line-empty-${line.id}`, severity: "info", area: "Pages", message: `${where} has a ${line.kind === "sfx" ? "sound effect" : line.kind} line with no text.`, target: lineTarget });
      }
      if (line.kind === "speech" && !line.speaker.trim() && line.text.trim()) {
        issues.push({ id: `line-no-speaker-${line.id}`, severity: "warning", area: "Pages", message: `${where} has speech with no speaker name.`, target: lineTarget });
      } else if (line.kind === "speech" && line.speaker.trim() && !characterNames.has(normaliseName(line.speaker))) {
        issues.push({ id: `line-unknown-speaker-${line.id}`, severity: "info", area: "Pages", message: `${where}: speaker "${line.speaker.trim()}" is not in Characters yet.`, target: lineTarget });
      }
    });
  });

  characters.forEach((character, index) => {
    if (!character.name.trim()) {
      issues.push({ id: `character-no-name-${character.id}`, severity: "warning", area: "Characters", message: `Character ${index + 1} has no name.`, target: { section: "Characters" } });
    }
  });

  locations.forEach((location, index) => {
    if (!location.name.trim()) {
      issues.push({ id: `place-no-name-${location.id}`, severity: "warning", area: "Places", message: `Place ${index + 1} has no name.`, target: { section: "Places" } });
    }
  });

  const dialogue = scenes.flatMap(({ panel }) => panel.dialogue);
  const storyWords = [
    ...(project.notes ?? []).map((note) => `${note.title} ${note.body}`),
    ...beats.map((beat) => `${beat.title} ${beat.summary}`),
    ...scenes.map(({ panel }) => panel.beat),
    ...dialogue.map((line) => line.text),
  ].reduce((total, text) => total + words(text), 0);

  return {
    summary: {
      pages: project.pages.length,
      scenes: scenes.length,
      scenesWithPicture: scenes.filter(({ panel }) => Boolean(panel.imageFile)).length,
      dialogueLines: dialogue.filter((line) => line.text.trim()).length,
      words: storyWords,
      characters: characters.length,
      characterNames: characters.map((character) => character.name.trim()).filter(Boolean),
      places: locations.length,
      beats: beats.length,
      beatsCovered: linkedBeatIds.size,
    },
    issues,
  };
}
