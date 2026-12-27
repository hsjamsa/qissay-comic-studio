import { useEffect, useState } from "react";
import { PictureSlot } from "./PictureSlot";
import type { Character, Location, StoryBeat, StoryNote } from "./types";

export function makeRecordId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`}`;
}

type StoryProps = {
  notes: StoryNote[];
  onChange: (notes: StoryNote[], coalesceKey?: string) => void;
};

export function StoryOutlinePanel({ beats, onChange }: { beats: StoryBeat[]; onChange: (beats: StoryBeat[], coalesceKey?: string) => void }) {
  function update(id: string, patch: Partial<StoryBeat>) {
    const field = Object.keys(patch).join(",");
    onChange(beats.map((beat) => (beat.id === id ? { ...beat, ...patch } : beat)), `beat:${id}:${field}`);
  }
  function move(index: number, step: number) {
    const target = index + step;
    if (target < 0 || target >= beats.length) return;
    const next = [...beats];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <section className="record-section" aria-labelledby="story-outline-heading">
      <div className="record-heading">
        <h2 id="story-outline-heading">Story outline</h2>
        <button className="primary-button" type="button" onClick={() => onChange([...beats, { id: makeRecordId("beat"), title: "", summary: "" }])}>＋ Add beat</button>
      </div>
      <p className="field-help">The big steps of your story, in order. Link each scene to a beat in the panel details.</p>
      {beats.length === 0 && <p className="empty-dialogue">No outline yet. Add the first beat, such as "Mara finds the signal".</p>}
      {beats.map((beat, index) => (
        <article className="record-card" key={beat.id} aria-label={`Beat ${index + 1}`}>
          <label className="field-title" htmlFor={`beat-title-${beat.id}`}>Beat {index + 1} title</label>
          <input dir="auto" id={`beat-title-${beat.id}`} className="text-field" value={beat.title} placeholder="e.g. Mara finds the signal" onChange={(event) => update(beat.id, { title: event.target.value })} />
          <label className="field-title" htmlFor={`beat-summary-${beat.id}`}>What happens</label>
          <textarea dir="auto" id={`beat-summary-${beat.id}`} className="text-field" rows={3} value={beat.summary} onChange={(event) => update(beat.id, { summary: event.target.value })} />
          <div className="record-actions">
            <button className="quiet-button" type="button" disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>
            <button className="quiet-button" type="button" disabled={index === beats.length - 1} onClick={() => move(index, 1)}>Move down</button>
            <button className="quiet-button" type="button" onClick={() => onChange(beats.filter((item) => item.id !== beat.id))}>Delete beat</button>
          </div>
        </article>
      ))}
    </section>
  );
}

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

type PlaceFormProps = {
  place: Location;
  projectPath: string | null;
  onPatch: (patch: Partial<Location>) => void;
  isNew: boolean;
};

/** Full place form, used both for a new place and for editing a saved one. */
function PlaceForm({ place, projectPath, onPatch, isNew }: PlaceFormProps) {
  return (
    <div className="character-sheet-top place-detail-body">
      <PictureSlot
        projectPath={projectPath}
        imageFile={place.imageFile}
        label={`Picture of ${place.name || "this place"}`}
        variant="scene"
        onChange={(imageFile) => onPatch({ imageFile })}
      />
      <div className="character-sheet-fields">
        <label className="field-title" htmlFor="place-name">Name</label>
        <input dir="auto" id="place-name" className="text-field" value={place.name} placeholder="e.g. Lighthouse at dawn" autoFocus={isNew} onChange={(event) => onPatch({ name: event.target.value })} />
        <label className="field-title" htmlFor="place-look">What it looks like (layout, colours, key objects)</label>
        <textarea dir="auto" id="place-look" className="text-field" rows={4} value={place.look ?? ""} onChange={(event) => onPatch({ look: event.target.value })} />
        <label className="field-title" htmlFor="place-mood">Mood and time of day</label>
        <input dir="auto" id="place-mood" className="text-field" value={place.mood ?? ""} onChange={(event) => onPatch({ mood: event.target.value })} />
        <label className="field-title" htmlFor="place-notes">Story notes about this place</label>
        <textarea dir="auto" id="place-notes" className="text-field" rows={4} value={place.description} onChange={(event) => onPatch({ description: event.target.value })} />
      </div>
    </div>
  );
}

/** Places: a list of saved places. "Add a place" opens the full form; it is saved only when you press Save place. */
export function LocationsPanel({ locations, projectPath, onChange }: LocationProps) {
  const [view, setView] = useState<{ kind: "list" } | { kind: "detail"; id: string } | { kind: "new"; draft: Location }>({ kind: "list" });
  const selectedId = view.kind === "detail" ? view.id : null;
  const selected = locations.find((location) => location.id === selectedId);

  useEffect(() => {
    if (selectedId && !locations.some((location) => location.id === selectedId)) setView({ kind: "list" });
  }, [selectedId, locations]);

  function update(id: string, patch: Partial<Location>) {
    const field = Object.keys(patch).join(",");
    onChange(locations.map((location) => (location.id === id ? { ...location, ...patch } : location)), `location:${id}:${field}`);
  }

  function saveNewPlace(draft: Location) {
    if (!draft.name.trim()) return;
    onChange([...locations, { ...draft, name: draft.name.trim() }]);
    setView({ kind: "list" });
  }

  function deleteSelected(id: string) {
    onChange(locations.filter((location) => location.id !== id));
    setView({ kind: "list" });
  }

  if (view.kind === "new") {
    const draft = view.draft;
    return (
      <section className="record-section place-detail" aria-labelledby="place-heading">
        <div className="record-heading place-detail-heading">
          <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ All places</button>
          <span className="field-help">New place</span>
        </div>
        <h2 id="place-heading" className="place-detail-title">Add a place</h2>
        <PlaceForm place={draft} projectPath={projectPath} isNew onPatch={(patch) => setView({ kind: "new", draft: { ...draft, ...patch } })} />
        <div className="record-actions">
          <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>Cancel</button>
          <button className="primary-button" type="button" disabled={!draft.name.trim()} onClick={() => saveNewPlace(draft)}>Save place</button>
        </div>
      </section>
    );
  }

  if (view.kind === "detail" && selected) return (
    <section className="record-section place-detail" aria-labelledby="place-heading">
      <div className="record-heading place-detail-heading">
        <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ All places</button>
        <button className="quiet-button" type="button" onClick={() => deleteSelected(selected.id)}>Delete place</button>
      </div>
      <h2 id="place-heading" className="place-detail-title">{selected.name || "Unnamed place"}</h2>
      <PlaceForm place={selected} projectPath={projectPath} isNew={false} onPatch={(patch) => update(selected.id, patch)} />
    </section>
  );

  return (
    <section className="record-section place-list" aria-labelledby="places-heading">
      <div className="record-heading">
        <h2 id="places-heading">Your places</h2>
        <button className="primary-button" type="button" onClick={() => setView({ kind: "new", draft: { id: makeRecordId("location"), name: "", description: "" } })}>＋ Add a place</button>
      </div>
      <p className="field-help">Places you use in the story. Add a place, then click it to edit its picture and notes.</p>
      {locations.length === 0 && <p className="empty-dialogue">No places yet. Add the first one above.</p>}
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
