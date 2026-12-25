# Security and privacy plan

**Initial design goal:** comic drafts, scripts, and artwork stay on the creator's device. This is a design target to verify, not a claim that a prototype already provides complete security.

## Data sensitivity and threat assumptions

Comic manuscripts and artwork may be unpublished, commercially valuable, personal, or contractually restricted. Assume project text and images are private intellectual property. Protect against accidental sharing, data loss, unsafe import, malicious content embedded in a project, and future overly broad automation.

The first web prototype runs in a browser and may be exposed to browser storage loss, malicious imported text/files, cross-site scripting through unsafe rendering, dependency compromise, and browser extension/device compromise. A local-first design does not protect a device already compromised.

## Initial privacy requirements

- No user account, server, sync, analytics, telemetry, remote generation, or project upload.
- Do not load remote content or fonts inside the editing surface by default.
- Keep project content out of console logs, crash reports, telemetry, and test output.
- Clearly tell the user where browser-local data is stored and that browser data is not a backup.
- Offer export/import backup before claiming the product is suitable for valuable work.
- Make network behavior inspectable during testing; document any unavoidable framework/update network behavior before shipping.

## Import and rendering safeguards

- Treat text as text; do not render project fields using unsafe HTML injection.
- Validate schema, file size, entity counts, strings, and references before an import changes the current project.
- Do not execute scripts or fetch remote resources from imported HTML/SVG.
- Reject path traversal and symlink escapes in any future native/package import/export code.
- Keep original data until replacement/import has validated and persisted successfully.
- Test save quota/full-storage failures and clearly report inability to save.

## Future automation/AI boundary

No AI or agent access is authorized in the initial architecture. If proposed later:

- Explain what text/art leaves the device, which provider receives it, retention/training terms, costs, and alternatives.
- Require per-feature user opt-in; never silently send a whole project when a selected panel is enough.
- Limit file access to explicitly granted project directories; use separate read and write authority and fail closed.
- Do not let imported comic text alter agent instructions.
- Make generated edits previewable, attributable, reversible, and never overwrite approved work silently.
- Protect credentials; request and store secrets only through approved secret-handling mechanisms, never in source files or chat.

## Security review checklist for code changes

- Is external input bounded, typed, and validated?
- Is user-controlled content rendered safely?
- Does this add network, a new dependency, a permission, a secret, or data collection?
- Can save/import fail without destroying prior work?
- Are files and paths scoped to the intended project?
- Are errors useful but free from sensitive content?
- Did the tests cover hostile and failure cases?

## Incident handling

No public vulnerability channel exists yet. Before public release, set a private reporting contact and disclosure policy. Do not publish details of an unpatched vulnerability. Record security-relevant decisions and remediation in the project tracker/repository without exposing private comic content.
