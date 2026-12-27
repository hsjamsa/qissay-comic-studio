import { useEffect, useState } from "react";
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

/** Places: a list of saved places; click one to edit it. Add a place, save it, then edit. */
export function LocationsPanel({ locations, projectPath, onChange }: LocationProps) {
  const [view, setView] = useState<{ kind: "list" } | { kind: "detail"; id: string }>({ kind: "list" });
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedId = view.kind === "detail" ? view.id : null;
  const selected = locations.find((location) => location.id === selectedId);

  useEffect(() => {
    if (selectedId && !locations.some((location) => location.id === selectedId)) setView({ kind: "list" });
  }, [selectedId, locations]);

  function update(id: string, patch: Partial<Location>) {
    const field = Object.keys(patch).join(",");
    onChange(locations.map((location) => (location.id === id ? { ...location, ...patch } : location)), `location:${id}:${field}`);
  }

  function saveNewPlace() {
    const name = newName.trim();
    if (!name) return;
    const location: Location = { id: makeRecordId("location"), name, description: "" };
    onChange([...locations, location]);
    setNewName("");
    setSaving(false);
    setView({ kind: "list" });
  }

  function deleteSelected(id: string) {
    onChange(locations.filter((location) => location.id !== id));
    setView({ kind: "list" });
  }

  if (view.kind === "detail" && selected) return (
    <section className="record-section place-detail" aria-labelledby="place-heading">
      <div className="record-heading place-detail-heading">
        <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ All places</button>
        <button className="quiet-button" type="button" onClick={() => deleteSelected(selected.id)}>Delete place</button>
      </div>
      <h2 id="place-heading" className="place-detail-title">{selected.name || "Unnamed place"}</h2>
      <div className="character-sheet-top place-detail-body">
        <PictureSlot
          projectPath={projectPath}
          imageFile={selected.imageFile}
          label={`Picture of ${selected.name || "this place"}`}
          variant="scene"
          onChange={(imageFile) => update(selected.id, { imageFile })}
        />
        <div className="character-sheet-fields">
          <label className="field-title" htmlFor="place-name">Name</label>
          <input dir="auto" id="place-name" className="text-field" value={selected.name} onChange={(event) => update(selected.id, { name: event.target.value })} />
          <label className="field-title" htmlFor="place-look">What it looks like (layout, colours, key objects)</label>
          <textarea dir="auto" id="place-look" className="text-field" rows={4} value={selected.look ?? ""} onChange={(event) => update(selected.id, { look: event.target.value })} />
          <label className="field-title" htmlFor="place-mood">Mood and time of day</label>
          <input dir="auto" id="place-mood" className="text-field" value={selected.mood ?? ""} onChange={(event) => update(selected.id, { mood: event.target.value })} />
          <label className="field-title" htmlFor="place-notes">Story notes about this place</label>
          <textarea dir="auto" id="place-notes" className="text-field" rows={4} value={selected.description} onChange={(event) => update(selected.id, { description: event.target.value })} />
        </div>
      </div>
    </section>
  );

  return (
    <section className="record-section place-list" aria-labelledby="places-heading">
      <div className="record-heading">
        <h2 id="places-heading">Your places</h2>
        <button className="primary-button" type="button" onClick={() => { setNewName(""); setSaving(true); }}>＋ Add a place</button>
      </div>
      <p className="field-help">Places you use in the story. Add a place, then click it to edit its picture and notes.</p>
      {saving && <div className="place-new-form" role="group" aria-label="Add a new place">
        <label className="field-title" htmlFor="new-place-name">Place name</label>
        <input dir="auto" id="new-place-name" className="text-field" value={newName} onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && newName.trim()) saveNewPlace(); if (event.key === "Escape") setSaving(false); }} placeholder="e.g. Lighthouse at dawn" autoFocus />
        <div className="record-actions">
          <button className="quiet-button" type="button" onClick={() => setSaving(false)}>Cancel</button>
          <button className="primary-button" type="button" disabled={!newName.trim()} onClick={saveNewPlace}>Save place</button>
        </div>
      </div>}
      {locations.length === 0 && !saving && <p className="empty-dialogue">No places yet. Add the first one above.</p>}
      {locations.length > 0 && <ul className="place-row-list" aria-label="Saved places">
        {locations.map((location) => (
          <li key={location.id}>
            <button className="place-row" type="button" onClick={() => setView({ kind: "detail", id: location.id })}>
              <span className="place-row-mark" aria-hidden="true">⌂</span>
              <span className="place-row-text">
                <span className="place-row-name">{location.name || "Unnamed place"}</span>
                {location.mood && <span className="place-row-mood">{location.mood}</span>}
              </span>
              <span className="place-row-chevron" aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>}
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
