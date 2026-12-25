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

export interface StoryNote {
  id: string;
  title: string;
  body: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
}

export interface ComicProject {
  schemaVersion: 1;
  title: string;
  subtitle: string;
  updatedAt: string;
  notes?: StoryNote[];
  characters?: Character[];
  pages: ComicPage[];
}
