import { readingOrder } from "./comicOperations.ts";
import type { ComicPage } from "./types.ts";

/** Export width in pixels: a phone-width single column (see ADR-0004 and ADR-0023). */
export const STRIP_WIDTH = 940;
/** Each exported PNG part is at most this tall. Keeps files small and within common upload limits. */
export const PART_HEIGHT = 1400;

export type LayoutLine = { speaker: string; text: string; kind: string };

/** One scene in reading order, with its text. Pictures are added later by the drawing code. */
export type StripScene = {
  key: string;
  pageNumber: number;
  panelIndex: number;
  beat: string;
  imageFile?: string;
  lines: LayoutLine[];
};

/** Turns pages into scenes in reading order. Pages and panels are read in their saved order. */
export function buildStripScenes(pages: ComicPage[]): StripScene[] {
  const panelsById = new Map<string, { imageFile?: string }>();
  for (const page of pages) for (const panel of page.panels) panelsById.set(panel.id, { imageFile: panel.imageFile });
  return readingOrder(pages).map((step) => ({
    key: step.panelId,
    pageNumber: step.pageNumber,
    panelIndex: step.panelIndex,
    beat: step.beat,
    imageFile: panelsById.get(step.panelId)?.imageFile,
    lines: step.dialogue.map((line) => ({ speaker: line.speaker, text: line.text, kind: line.kind })),
  }));
}

/** Rough height in pixels of one scene block, so long strips can be split into parts. */
export function estimateSceneHeight(scene: StripScene): number {
  const picture = scene.imageFile ? Math.round(STRIP_WIDTH * 0.75) : 0;
  const textLines = 1 + scene.lines.length;
  return picture + 120 + textLines * 52 + 40;
}

/** Groups scenes into parts of about PART_HEIGHT pixels. A scene is never split across parts. */
export function splitIntoParts(scenes: StripScene[], partHeight = PART_HEIGHT): StripScene[][] {
  const parts: StripScene[][] = [];
  let current: StripScene[] = [];
  let used = 0;
  for (const scene of scenes) {
    const height = estimateSceneHeight(scene);
    if (current.length > 0 && used + height > partHeight) {
      parts.push(current);
      current = [];
      used = 0;
    }
    current.push(scene);
    used += height;
  }
  if (current.length > 0) parts.push(current);
  return parts;
}

/** File name for one exported part, e.g. "My comic - part 2 of 3.png". Characters unsafe for file names are removed. */
export function partFileName(title: string, index: number, total: number): string {
  const base = title.replace(/[\\/:*?"<>|\r\n]+/g, " ").replace(/\s+/g, " ").trim() || "Qissay comic";
  return total <= 1 ? `${base}.png` : `${base} - part ${index + 1} of ${total}.png`;
}
