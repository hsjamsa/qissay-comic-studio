# Qissay (product name; domain qissay.com owned by owner)

A creator-first workspace for developing comics—from story notes and scripts to panels, page layouts, lettering, and export—without taking creative control away from the creator.

**This project is at the beginning.** The first milestone is a small, usable prototype you can review, not a claim that a complete comic-production suite already exists. Product name, license, and repository visibility have not been decided.

## Our goal

Keep a comic's story, characters, script, page plan, panel references, and dialogue connected in one understandable place. Help a creator move from an idea to a readable draft while keeping source work portable and under their control.

## Start here

- [Project charter and roles](AGENTS.md)
- [What the project is for](docs/PROJECT_CHARTER.md)
- [Scope and non-goals](docs/PRODUCT_SCOPE.md)
- [What the first version must do](docs/REQUIREMENTS.md)
- [Architecture and technology](docs/TECHNICAL_ARCHITECTURE.md)
- [Decisions and open questions](docs/DECISIONS.md)
- [Research notes and sources](docs/RESEARCH_NOTES.md)
- [Roadmap](docs/ROADMAP.md)
- [Testing and security plans](docs/TEST_PLAN.md)
- [Plain-language guide](docs/USER_GUIDE.md)
- [Change history](CHANGELOG.md)

## Project status

A local storyboard prototype is implemented: it supports page switching, panel selection/reordering, scene notes, multiple dialogue lines, and browser-local saving. It is not yet ready for valuable comic work or long-term storage. Browser-local saving is not a backup; export and recovery still need to be designed and tested.

## Development

The prototype uses Node.js, npm, TypeScript, React, and Vite. These technology choices are provisional and are recorded in [ADR-0001](docs/DECISIONS.md). No cloud service or AI provider is configured.

Run `npm install` once, `npm run dev` to start the local app, `npm run build` for a production build, and `npm test` for the focused panel-operation checks. Desktop: `npm run desktop:dev` runs the desktop app; `npm run desktop:build` builds the Windows installer. Desktop builds need Rust and Microsoft C++ Build Tools (see docs/TECHNICAL_ARCHITECTURE.md). Do not publish or share comic material from this project without checking where it is stored and getting the creator's permission.

## Project stewardship

The user is product owner and final approver. The AI coding assistant owns the day-to-day product, design, implementation, research, tests, security review, project planning, and documentation in this work thread. See [AGENTS.md](AGENTS.md) for boundaries and working rules.
