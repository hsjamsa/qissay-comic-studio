import { useEffect, useState } from "react";
import { PictureSlot } from "./PictureSlot";
import type { Character, Location, StoryBeat, StoryNote } from "./types";

export function makeRecordId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`}`;
}

type StoryPanelProps = {
  notes: StoryNote[];
  onChangeNotes: (notes: StoryNote[], coalesceKey?: string) => void;
  beats: StoryBeat[];
  onChangeBeats: (beats: StoryBeat[], coalesceKey?: string) => void;
};

type StoryView = { kind: "list" } | { kind: "note"; id: string } | { kind: "beat"; id: string };

/** Story tab: a list of story notes and a list of outline beats. Click one to open its details. */
export function StoryPanel({ notes, onChangeNotes, beats, onChangeBeats }: StoryPanelProps) {
  const [view, setView] = useState<StoryView>({ kind: "list" });
  const note = view.kind === "note" ? notes.find((item) => item.id === view.id) : undefined;
  const beat = view.kind === "beat" ? beats.find((item) => item.id === view.id) : undefined;

  useEffect(() => {
    if ((view.kind === "note" && !note) || (view.kind === "beat" && !beat)) setView({ kind: "list" });
  }, [view, note, beat]);

  function updateNote(id: string, patch: Partial<StoryNote>) {
    onChangeNotes(notes.map((item) => (item.id === id ? { ...item, ...patch } : item)), `note:${id}:${Object.keys(patch).join(",")}`);
  }
  function updateBeat(id: string, patch: Partial<StoryBeat>) {
    onChangeBeats(beats.map((item) => (item.id === id ? { ...item, ...patch } : item)), `beat:${id}:${Object.keys(patch).join(",")}`);
  }
  function moveBeat(index: number, step: number) {
    const target = index + step;
    if (target < 0 || target >= beats.length) return;
    const next = [...beats];
    [next[index], next[target]] = [next[target], next[index]];
    onChangeBeats(next);
  }

  if (note) return (
    <section className="record-section place-detail" aria-labelledby="story-item-heading">
      <div className="record-heading place-detail-heading">
        <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ Story</button>
        <button className="quiet-button" type="button" onClick={() => { onChangeNotes(notes.filter((item) => item.id !== note.id)); setView({ kind: "list" }); }}>Delete note</button>
      </div>
      <h2 id="story-item-heading" className="place-detail-title">{note.title || "Untitled note"}</h2>
      <label className="field-title" htmlFor="note-title">Title</label>
      <input dir="auto" id="note-title" className="text-field" value={note.title} onChange={(event) => updateNote(note.id, { title: event.target.value })} />
      <label className="field-title" htmlFor="note-body">Note</label>
      <textarea dir="auto" id="note-body" className="text-field" rows={8} value={note.body} onChange={(event) => updateNote(note.id, { body: event.target.value })} />
    </section>
  );

  if (beat) {
    const index = beats.findIndex((item) => item.id === beat.id);
    return (
      <section className="record-section place-detail" aria-labelledby="story-item-heading">
        <div className="record-heading place-detail-heading">
          <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ Story</button>
          <div className="record-actions">
            <button className="quiet-button" type="button" onClick={() => { onChangeBeats(beats.filter((item) => item.id !== beat.id)); setView({ kind: "list" }); }}>Delete beat</button>
          </div>
        </div>
        <h2 id="story-item-heading" className="place-detail-title">Beat {index + 1}: {beat.title || "Untitled beat"}</h2>
        <label className="field-title" htmlFor="beat-title">Beat title</label>
        <input dir="auto" id="beat-title" className="text-field" value={beat.title} placeholder="e.g. Mara finds the signal" onChange={(event) => updateBeat(beat.id, { title: event.target.value })} />
        <label className="field-title" htmlFor="beat-summary">What happens</label>
        <textarea dir="auto" id="beat-summary" className="text-field" rows={6} value={beat.summary} onChange={(event) => updateBeat(beat.id, { summary: event.target.value })} />
      </section>
    );
  }

  return (
    <>
      <section className="record-section place-list" aria-labelledby="story-notes-heading">
        <div className="record-heading">
          <h2 id="story-notes-heading">Story notes</h2>
          <button className="primary-button" type="button" onClick={() => { const id = makeRecordId("note"); onChangeNotes([...notes, { id, title: "Untitled note", body: "" }]); setView({ kind: "note", id }); }}>＋ Add note</button>
        </div>
        {notes.length === 0 && <p className="empty-dialogue">No story notes yet. Add a premise, tone, or big question to keep the story on track.</p>}
        {notes.length > 0 && <ul className="place-row-list" aria-label="Story notes">
          {notes.map((item) => (
            <li key={item.id}>
              <button className="place-row" type="button" onClick={() => setView({ kind: "note", id: item.id })}>
                <span className="place-row-mark" aria-hidden="true">✎</span>
                <span className="place-row-text"><span className="place-row-name">{item.title || "Untitled note"}</span>{item.body && <span className="place-row-mood">{item.body.slice(0, 80)}</span>}</span>
                <span className="place-row-chevron" aria-hidden="true">›</span>
              </button>
            </li>
          ))}
        </ul>}
      </section>

      <section className="record-section place-list" aria-labelledby="story-outline-heading">
        <div className="record-heading">
          <h2 id="story-outline-heading">Story outline</h2>
          <button className="primary-button" type="button" onClick={() => { const id = makeRecordId("beat"); onChangeBeats([...beats, { id, title: "", summary: "" }]); setView({ kind: "beat", id }); }}>＋ Add beat</button>
        </div>
        <p className="field-help">The big steps of your story, in order. Link each scene to a beat in the panel details.</p>
        {beats.length === 0 && <p className="empty-dialogue">No outline yet. Add the first beat, such as "Mara finds the signal".</p>}
        {beats.length > 0 && <ul className="place-row-list" aria-label="Story beats">
          {beats.map((item, index) => (
            <li key={item.id} className="beat-list-item">
              <button className="place-row" type="button" onClick={() => setView({ kind: "beat", id: item.id })}>
                <span className="place-row-mark" aria-hidden="true">{index + 1}</span>
                <span className="place-row-text"><span className="place-row-name">{item.title || "Untitled beat"}</span>{item.summary && <span className="place-row-mood">{item.summary.slice(0, 80)}</span>}</span>
                <span className="place-row-chevron" aria-hidden="true">›</span>
              </button>
              <div className="beat-move-buttons">
                <button className="quiet-button" type="button" aria-label={`Move beat ${index + 1} up`} disabled={index === 0} onClick={() => moveBeat(index, -1)}>▲ Up</button>
                <button className="quiet-button" type="button" aria-label={`Move beat ${index + 1} down`} disabled={index === beats.length - 1} onClick={() => moveBeat(index, 1)}>▼ Down</button>
              </div>
            </li>
          ))}
        </ul>}
      </section>
    </>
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
type CharacterFormProps = {
  character: Character;
  projectPath: string | null;
  onPatch: (patch: Partial<Character>) => void;
  isNew: boolean;
};

function CharacterForm({ character, projectPath, onPatch, isNew }: CharacterFormProps) {
  return (
    <div className="character-sheet-top place-detail-body">
      <PictureSlot
        projectPath={projectPath}
        imageFile={character.imageFile}
        label={`Character picture for ${character.name || "this character"}`}
        variant="portrait"
        onChange={(imageFile) => onPatch({ imageFile })}
      />
      <div className="character-sheet-fields">
        <label className="field-title" htmlFor="char-name">Name</label>
        <input dir="auto" id="char-name" className="text-field" value={character.name} autoFocus={isNew} onChange={(event) => onPatch({ name: event.target.value })} />
        <label className="field-title" htmlFor="char-role">Role in the story</label>
        <input dir="auto" id="char-role" className="text-field" value={character.role ?? ""} placeholder="e.g. hero, rival, mentor" onChange={(event) => onPatch({ role: event.target.value })} />
        <label className="field-title" htmlFor="char-look">Look (height, hair, clothes, distinct marks)</label>
        <textarea dir="auto" id="char-look" className="text-field" rows={3} value={character.look ?? ""} onChange={(event) => onPatch({ look: event.target.value })} />
        <label className="field-title" htmlFor="char-voice">Voice and way of speaking</label>
        <textarea dir="auto" id="char-voice" className="text-field" rows={2} value={character.voice ?? ""} onChange={(event) => onPatch({ voice: event.target.value })} />
        <label className="field-title" htmlFor="char-desc">Notes on personality and backstory</label>
        <textarea dir="auto" id="char-desc" className="text-field" rows={3} value={character.description} onChange={(event) => onPatch({ description: event.target.value })} />
      </div>
    </div>
  );
}

/** Characters: a list of saved characters. "Add a character" opens the full sheet; it is saved only when you press Save character. */
export function CharactersPanel({ characters, projectPath, onChange }: CharacterProps) {
  const [view, setView] = useState<{ kind: "list" } | { kind: "detail"; id: string } | { kind: "new"; draft: Character }>({ kind: "list" });
  const selectedId = view.kind === "detail" ? view.id : null;
  const selected = characters.find((character) => character.id === selectedId);

  useEffect(() => {
    if (selectedId && !characters.some((character) => character.id === selectedId)) setView({ kind: "list" });
  }, [selectedId, characters]);

  function update(id: string, patch: Partial<Character>) {
    const field = Object.keys(patch).join(",");
    onChange(characters.map((character) => (character.id === id ? { ...character, ...patch } : character)), `character:${id}:${field}`);
  }

  function saveNewCharacter(draft: Character) {
    if (!draft.name.trim()) return;
    onChange([...characters, { ...draft, name: draft.name.trim() }]);
    setView({ kind: "list" });
  }

  function deleteSelected(id: string) {
    onChange(characters.filter((character) => character.id !== id));
    setView({ kind: "list" });
  }

  if (view.kind === "new") {
    const draft = view.draft;
    return (
      <section className="record-section place-detail" aria-labelledby="character-heading">
        <div className="record-heading place-detail-heading">
          <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ All characters</button>
          <span className="field-help">New character</span>
        </div>
        <h2 id="character-heading" className="place-detail-title">Add a character</h2>
        <CharacterForm character={draft} projectPath={projectPath} isNew onPatch={(patch) => setView({ kind: "new", draft: { ...draft, ...patch } })} />
        <div className="record-actions">
          <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>Cancel</button>
          <button className="primary-button" type="button" disabled={!draft.name.trim()} onClick={() => saveNewCharacter(draft)}>Save character</button>
        </div>
      </section>
    );
  }

  if (view.kind === "detail" && selected) return (
    <section className="record-section place-detail" aria-labelledby="character-heading">
      <div className="record-heading place-detail-heading">
        <button className="quiet-button" type="button" onClick={() => setView({ kind: "list" })}>‹ All characters</button>
        <button className="quiet-button" type="button" onClick={() => deleteSelected(selected.id)}>Delete character</button>
      </div>
      <h2 id="character-heading" className="place-detail-title">{selected.name || "Unnamed character"}</h2>
      <CharacterForm character={selected} projectPath={projectPath} isNew={false} onPatch={(patch) => update(selected.id, patch)} />
    </section>
  );

  return (
    <section className="record-section place-list" aria-labelledby="characters-heading">
      <div className="record-heading">
        <h2 id="characters-heading">Your characters</h2>
        <button className="primary-button" type="button" onClick={() => setView({ kind: "new", draft: { id: makeRecordId("character"), name: "", description: "" } })}>＋ Add a character</button>
      </div>
      <p className="field-help">Characters in the story. Add a character, then click it to edit its picture, look, voice and notes.</p>
      {characters.length === 0 && <p className="empty-dialogue">No characters yet. Add the first one above.</p>}
      {characters.length > 0 && <ul className="place-row-list" aria-label="Saved characters">
        {characters.map((character) => (
          <li key={character.id}>
            <button className="place-row" type="button" onClick={() => setView({ kind: "detail", id: character.id })}>
              <span className="place-row-mark" aria-hidden="true">◉</span>
              <span className="place-row-text">
                <span className="place-row-name">{character.name || "Unnamed character"}</span>
                {character.role && <span className="place-row-mood">{character.role}</span>}
              </span>
              <span className="place-row-chevron" aria-hidden="true">›</span>
            </button>
          </li>
        ))}
      </ul>}
    </section>
  );
}
