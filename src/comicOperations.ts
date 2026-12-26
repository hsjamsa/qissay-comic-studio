import type { ComicPage, ComicPanel } from "./types";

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

export const MAX_PAGES = 500;
export const MAX_PANELS_PER_PAGE = 100;

export function relabelPanels(panels: ComicPanel[]): ComicPanel[] {
  return panels.map((panel, index) => ({ ...panel, label: String(index + 1).padStart(2, "0") }));
}

export function renumberPages(pages: ComicPage[]): ComicPage[] {
  return pages.map((page, index) => ({ ...page, number: index + 1 }));
}

/** Returns a copy of the panel with new ids; dialogue lines get new ids too. */
export function copyPanel(panel: ComicPanel, newId: (prefix: string) => string): ComicPanel {
  return {
    ...panel,
    id: newId("panel"),
    dialogue: panel.dialogue.map((line) => ({ ...line, id: newId("line") })),
  };
}

export function duplicatePanelOnPage(page: ComicPage, panelId: string, newId: (prefix: string) => string): ComicPage {
  const index = page.panels.findIndex((panel) => panel.id === panelId);
  if (index < 0 || page.panels.length >= MAX_PANELS_PER_PAGE) return page;
  const panels = [...page.panels];
  panels.splice(index + 1, 0, copyPanel(page.panels[index], newId));
  return { ...page, panels: relabelPanels(panels) };
}

export function deletePanelFromPage(page: ComicPage, panelId: string): ComicPage {
  const panels = page.panels.filter((panel) => panel.id !== panelId);
  if (panels.length === page.panels.length) return page;
  return { ...page, panels: relabelPanels(panels) };
}

export function movePageInProject(pages: ComicPage[], pageId: string, direction: -1 | 1): ComicPage[] {
  const from = pages.findIndex((page) => page.id === pageId);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= pages.length) return pages;
  const next = [...pages];
  [next[from], next[to]] = [next[to], next[from]];
  return renumberPages(next);
}

export function duplicatePageInProject(pages: ComicPage[], pageId: string, newId: (prefix: string) => string): ComicPage[] {
  const index = pages.findIndex((page) => page.id === pageId);
  if (index < 0 || pages.length >= MAX_PAGES) return pages;
  const source = pages[index];
  const copy: ComicPage = {
    ...source,
    id: newId("page"),
    title: `${source.title} (copy)`,
    panels: source.panels.map((panel) => copyPanel(panel, newId)),
  };
  const next = [...pages];
  next.splice(index + 1, 0, copy);
  return renumberPages(next);
}

export function deletePageFromProject(pages: ComicPage[], pageId: string): ComicPage[] {
  if (pages.length <= 1) return pages; // a project always keeps at least one page
  const filtered = pages.filter((page) => page.id !== pageId);
  if (filtered.length === pages.length) return pages;
  return renumberPages(filtered);
}

export function deleteDialogueLine(panel: ComicPanel, lineId: string): ComicPanel {
  return { ...panel, dialogue: panel.dialogue.filter((line) => line.id !== lineId) };
}
