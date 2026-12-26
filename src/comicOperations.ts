import type { ComicPage } from "./types";

export function movePanelOnPage(page: ComicPage, panelId: string, direction: -1 | 1): ComicPage {
  const from = page.panels.findIndex((panel) => panel.id === panelId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= page.panels.length) return page;

  const panels = [...page.panels];
  [panels[from], panels[to]] = [panels[to], panels[from]];
  return {
    ...page,
    panels: panels.map((panel, index) => ({ ...panel, label: String(index + 1).padStart(2, "0") })),
  };
}

export function adjacentPanelId(page: ComicPage, panelId: string, direction: -1 | 1): string {
  if (page.panels.length === 0) return "";
  const current = page.panels.findIndex((panel) => panel.id === panelId);
  const start = current < 0 ? (direction === 1 ? -1 : page.panels.length) : current;
  const next = Math.min(page.panels.length - 1, Math.max(0, start + direction));
  return page.panels[next].id;
}

export interface ReadingStep {
  pageNumber: number;
  pageTitle: string;
  panelIndex: number;
  panelId: string;
  panelLabel: string;
  beat: string;
  dialogue: { id: string; speaker: string; text: string; kind: string }[];
}

// Reading order: pages by page number, then panels in their saved order.
export function readingOrder(pages: ComicPage[]): ReadingStep[] {
  return [...pages]
    .sort((a, b) => a.number - b.number)
    .flatMap((page) =>
      page.panels.map((panel, index) => ({
        pageNumber: page.number,
        pageTitle: page.title,
        panelIndex: index + 1,
        panelId: panel.id,
        panelLabel: panel.label,
        beat: panel.beat,
        dialogue: panel.dialogue.map((line) => ({ ...line })),
      })),
    );
}
