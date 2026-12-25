export interface DialogueLine {
  id: string;
  speaker: string;
  text: string;
  kind: "speech" | "caption" | "sfx";
}

export interface ComicPanel {
  id: string;
  label: string;
  beat: string;
  artNote: string;
  dialogue: DialogueLine[];
  tone: "blue" | "rose" | "gold" | "mint";
  layout: "wide" | "square" | "tall";
}

export interface ComicPage {
  id: string;
  number: number;
  title: string;
  panels: ComicPanel[];
}

export interface ComicProject {
  schemaVersion: 1;
  title: string;
  subtitle: string;
  updatedAt: string;
  pages: ComicPage[];
}
