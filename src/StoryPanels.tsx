import { PictureSlot } from "./PictureSlot";
import type { Character, Location, StoryNote } from "./types";

export function makeRecordId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`}`;
}

type StoryProps = {
  notes: StoryNote[];
  onChange: (notes: StoryNote[], coalesceKey?: string) => void;
};

export function StoryNotesPanel({ notes, onChange }: StoryProps) {
  function update(id: string, patch: Partial<StoryNote>) {
    const field = Object.keys(patch).join(",");
    onChange(notes.map((note) => (note.id === id ? { ...note, ...patch } : note)), `note:${id}:${field}`);
  }
  function remove(id: string) {
    onChange(notes.filter((note) => note.id !== id));
  }

  return (
    <section className="record-section" aria-labelledby="story-notes-heading">
      <div className="record-heading">
        <h2 id="story-notes-heading">Story notes</h2>
        <button className="primary-button" type="button" onClick={() => onChange([...notes, { id: makeRecordId("note"), title: "Untitled note", body: "" }])}>＋ Add note</button>
      </div>
      {notes.length === 0 && <p className="empty-dialogue">No story notes yet. Add a premise, tone, or big question to keep the story on track.</p>}
      {notes.map((note) => (
        <article className="record-card" key={note.id} aria-label={note.title || "Untitled note"}>
          <label className="field-title" htmlFor={`note-title-${note.id}`}>Title</label>
          <input dir="auto" id={`note-title-${note.id}`} className="text-field" value={note.title} onChange={(event) => update(note.id, { title: event.target.value })} />
          <label className="field-title" htmlFor={`note-body-${note.id}`}>Note</label>
          <textarea dir="auto" id={`note-body-${note.id}`} className="text-field" rows={3} value={note.body} onChange={(event) => update(note.id, { body: event.target.value })} />
          <div className="record-actions"><button className="quiet-button" type="button" onClick={() => remove(note.id)}>Delete note</button></div>
        </article>
      ))}
    </section>
  );
}

type LocationProps = {
  locations: Location[];
  projectPath: string | null;
  onChange: (locations: Location[], coalesceKey?: string) => void;
};

/** Location sheet: a picture of the place plus what the writer and artist need to keep it consistent. */
export function LocationsPanel({ locations, projectPath, onChange }: LocationProps) {
  function update(id: string, patch: Partial<Location>) {
    const field = Object.keys(patch).join(",");
    onChange(locations.map((location) => (location.id === id ? { ...location, ...patch } : location)), `location:${id}:${field}`);
  }

  return (
    <section className="record-section" aria-labelledby="places-heading">
      <div className="record-heading">
        <h2 id="places-heading">Places</h2>
        <button className="primary-button" type="button" onClick={() => onChange([...locations, { id: makeRecordId("location"), name: "New place", description: "" }])}>＋ Add place</button>
      </div>
      <p className="field-help">Places in the story: add a picture so every panel set in this place looks the same, then describe it.</p>
      {locations.length === 0 && <p className="empty-dialogue">No places yet. Add a place such as a house, street or city.</p>}
      {locations.map((location) => (
        <article className="record-card character-sheet" key={location.id} aria-label={location.name || "Unnamed place"}>
          <div className="character-sheet-top">
            <PictureSlot
              projectPath={projectPath}
              imageFile={location.imageFile}
              label={`Picture of ${location.name || "this place"}`}
              variant="scene"
              onChange={(imageFile) => update(location.id, { imageFile })}
            />
            <div className="character-sheet-fields">
              <label className="field-title" htmlFor={`loc-name-${location.id}`}>Name</label>
              <input dir="auto" id={`loc-name-${location.id}`} className="text-field" value={location.name} onChange={(event) => update(location.id, { name: event.target.value })} />
              <label className="field-title" htmlFor={`loc-look-${location.id}`}>What it looks like (layout, colours, key objects)</label>
              <textarea dir="auto" id={`loc-look-${location.id}`} className="text-field" rows={3} value={location.look ?? ""} onChange={(event) => update(location.id, { look: event.target.value })} />
              <label className="field-title" htmlFor={`loc-mood-${location.id}`}>Mood and time of day</label>
              <input dir="auto" id={`loc-mood-${location.id}`} className="text-field" value={location.mood ?? ""} onChange={(event) => update(location.id, { mood: event.target.value })} />
              <label className="field-title" htmlFor={`loc-desc-${location.id}`}>Story notes about this place</label>
              <textarea dir="auto" id={`loc-desc-${location.id}`} className="text-field" rows={3} value={location.description} onChange={(event) => update(location.id, { description: event.target.value })} />
            </div>
          </div>
          <div className="record-actions"><button className="quiet-button" type="button" onClick={() => onChange(locations.filter((item) => item.id !== location.id))}>Delete place</button></div>
        </article>
      ))}
    </section>
  );
}

type CharacterProps = {
  characters: Character[];
  projectPath: string | null;
  onChange: (characters: Character[], coalesceKey?: string) => void;
};

/** Character sheet: picture plus the look, role, voice and notes a writer and artist need. */
export function CharactersPanel({ characters, projectPath, onChange }: CharacterProps) {
  function update(id: string, patch: Partial<Character>) {
    const field = Object.keys(patch).join(",");
    onChange(characters.map((character) => (character.id === id ? { ...character, ...patch } : character)), `character:${id}:${field}`);
  }
  function remove(id: string) {
    onChange(characters.filter((character) => character.id !== id));
  }

  return (
    <section className="record-section" aria-labelledby="characters-heading">
      <div className="record-heading">
        <h2 id="characters-heading">Characters</h2>
        <button className="primary-button" type="button" onClick={() => onChange([...characters, { id: makeRecordId("character"), name: "New character", description: "" }])}>＋ Add character</button>
      </div>
      <p className="field-help">A character sheet: add a picture so the artist and you keep the look consistent, then describe the role, look and voice.</p>
      {characters.length === 0 && <p className="empty-dialogue">No characters yet. Add a character to start a character sheet.</p>}
      {characters.map((character) => (
        <article className="record-card character-sheet" key={character.id} aria-label={character.name || "Unnamed character"}>
          <div className="character-sheet-top">
            <PictureSlot
              projectPath={projectPath}
              imageFile={character.imageFile}
              label={`Character picture for ${character.name || "this character"}`}
              variant="portrait"
              onChange={(imageFile) => update(character.id, { imageFile })}
            />
            <div className="character-sheet-fields">
              <label className="field-title" htmlFor={`char-name-${character.id}`}>Name</label>
              <input dir="auto" id={`char-name-${character.id}`} className="text-field" value={character.name} onChange={(event) => update(character.id, { name: event.target.value })} />
              <label className="field-title" htmlFor={`char-role-${character.id}`}>Role in the story</label>
              <input dir="auto" id={`char-role-${character.id}`} className="text-field" value={character.role ?? ""} placeholder="e.g. hero, rival, mentor" onChange={(event) => update(character.id, { role: event.target.value })} />
              <label className="field-title" htmlFor={`char-look-${character.id}`}>Look (height, hair, clothes, distinct marks)</label>
              <textarea dir="auto" id={`char-look-${character.id}`} className="text-field" rows={3} value={character.look ?? ""} onChange={(event) => update(character.id, { look: event.target.value })} />
              <label className="field-title" htmlFor={`char-voice-${character.id}`}>Voice and way of speaking</label>
              <textarea dir="auto" id={`char-voice-${character.id}`} className="text-field" rows={2} value={character.voice ?? ""} onChange={(event) => update(character.id, { voice: event.target.value })} />
              <label className="field-title" htmlFor={`char-desc-${character.id}`}>Notes on personality and backstory</label>
              <textarea dir="auto" id={`char-desc-${character.id}`} className="text-field" rows={3} value={character.description} onChange={(event) => update(character.id, { description: event.target.value })} />
            </div>
          </div>
          <div className="record-actions"><button className="quiet-button" type="button" onClick={() => remove(character.id)}>Delete character</button></div>
        </article>
      ))}
    </section>
  );
}
