# Data model

**Status:** A minimal version-1 TypeScript project/page/panel/dialogue shape is implemented in `src/types.ts`; the richer model below remains a conceptual target.

## Design goals

- Keep narrative information structured but easy for a writer to understand.
- Stable identifiers survive reordering and preserve links.
- Keep dialogue and other editable text independent of artwork.
- Version the schema and validate before accepting imported content.
- Make project export portable and understandable; do not require a remote account.
- Never assume all comics are left-to-right, fixed-page, or the same format.

## Conceptual shape

```text
ComicProject
├── projectId, schemaVersion, title, createdAt, updatedAt
├── readingDirection: left-to-right | right-to-left | vertical-scroll | custom
├── format: flexible project settings (not a print guarantee)
├── notes[]
├── characters[] (name, role, look, voice, description, optional imageFile)
├── locations[]
├── scenes[]
└── pages[]
    ├── pageId, pageOrder, notes
    └── panels[]
        ├── panelId, panelOrder, description, transition/beat notes
        ├── dialogueItems[] (speaker, kind, text, optional lettering note)
        ├── optional imageFile (picture file name in the project's .assets folder)
        └── assetReferences[] (local project asset ID, role, alt/continuity note)
```

IDs are opaque strings. Page and panel order is explicit, not inferred from array index alone; UI may display simple numbering. References to characters/locations should be optional and must handle deleted/missing records without losing script text.

## Persistence and file format stages

### Prototype

The current prototype stores one schema-versioned JSON project string in browser `localStorage` and performs basic shape checks on load. There is no JSON export/import yet. Browser storage is not a backup.

### Before claiming a stable native format

Test large project behavior, asset handling, browser quotas, browser reset/loss, restore round trips, schema migration, corrupt files, and conflicts. Consider a documented archive bundle (manifest + project JSON + explicitly selected local assets) only after choosing a portable package format and dependencies.

## Safety requirements for import and migration

- Enforce file and entity size/count limits appropriate to the app.
- Accept only known schema versions; preserve original imported bytes or the original local project until validated migration succeeds.
- Reject dangerous/unknown object shapes and invalid references with a human-readable explanation.
- Never execute project text, HTML, SVG script, or external links as code.
- Do not fetch remote assets during import or preview.
- Imported asset file names must not control filesystem paths in future desktop code.
- Apply migrations to an in-memory copy, validate, then persist atomically where possible.

## Example: dialogue remains text

A panel may have an art reference plus two independent lines: one speech balloon spoken by a character, and a sound effect. A layout preview can display them as overlays, while export and later lettering tools retain editable text. Changing the line does not edit the source artwork.

## Compatibility policy

Format evolution will be documented in a changelog and version migration. If an import cannot be migrated safely, show a useful error and retain the user's existing project. Never silently discard unsupported fields.
