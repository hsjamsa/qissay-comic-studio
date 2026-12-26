import type { Character, StoryNote } from "./types";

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

type CharacterProps = {
  characters: Character[];
  onChange: (characters: Character[], coalesceKey?: string) => void;
};

export function CharactersPanel({ characters, onChange }: CharacterProps) {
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
      {characters.length === 0 && <p className="empty-dialogue">No characters yet. Add names and notes to keep their look and voice consistent.</p>}
      {characters.map((character) => (
        <article className="record-card" key={character.id} aria-label={character.name || "Unnamed character"}>
          <label className="field-title" htmlFor={`char-name-${character.id}`}>Name</label>
          <input dir="auto" id={`char-name-${character.id}`} className="text-field" value={character.name} onChange={(event) => update(character.id, { name: event.target.value })} />
          <label className="field-title" htmlFor={`char-desc-${character.id}`}>Notes on look, voice, and role</label>
          <textarea dir="auto" id={`char-desc-${character.id}`} className="text-field" rows={3} value={character.description} onChange={(event) => update(character.id, { description: event.target.value })} />
          <div className="record-actions"><button className="quiet-button" type="button" onClick={() => remove(character.id)}>Delete character</button></div>
        </article>
      ))}
    </section>
  );
}
