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
  /** Name of the scene picture inside the project's .assets folder (desktop app only). */
  imageFile?: string;
  /** Id of the story beat this scene covers (optional). */
  beatId?: string;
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

/** A step in the story outline. Scenes can be linked to a beat. */
export interface StoryBeat {
  id: string;
  title: string;
  summary: string;
}

export interface Character {
  id: string;
  name: string;
  /** Notes on personality and story role. Kept as `description` for older projects. */
  description: string;
  role?: string;
  look?: string;
  voice?: string;
  /** Character picture (character sheet) inside the project's .assets folder. */
  imageFile?: string;
}

/** A place in the story: a set the artist draws and the writer describes. */
export interface Location {
  id: string;
  name: string;
  description: string;
  look?: string;
  mood?: string;
  /** Location picture inside the project's .assets folder (desktop app only). */
  imageFile?: string;
}

export interface ComicProject {
  schemaVersion: 1;
  title: string;
  subtitle: string;
  updatedAt: string;
  notes?: StoryNote[];
  characters?: Character[];
  locations?: Location[];
  beats?: StoryBeat[];
  pages: ComicPage[];
}
