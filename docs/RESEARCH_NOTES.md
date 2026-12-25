# Research notes

**Last reviewed:** 2026-12-23

This document distinguishes published facts, product observations, and our design interpretations. External products are research references, not endorsements or proof that their claims apply to our product.

## ArtCraft: what we reviewed

### Project shape and origin

ArtCraft today combines the original ArtCraft Studio (image/video creation with controllable 2D/3D scene staging) and a growing suite of separate creative applications. The founder describes the original product as a tool for independent filmmaking: aspiring filmmakers often lacked the resources and creative autonomy to realize their visions. He also describes a workflow problem: text prompts alone were not enough to control sets, character poses, and repeated shots.

A later expansion into Craft Apps had a different catalyst. Brandon Thomas described frustration with Adobe annual plans billed monthly and early cancellation fees. He explained the personal impact of a fee that could reach roughly $200 for someone who only needed an app for a short festival film. The fee story should not be confused with the original trigger for ArtCraft Studio.

Public reports say Claude Code and Claude Opus were used substantially in building the newer Rust apps. That does not mean every ArtCraft product began from scratch with Claude Code, nor that a high-feature-count early-alpha app is complete or ready to replace a professional tool. Assess maturity from the relevant app/repository status, not a headline.

### Useful engineering/product ideas

- **Control rather than prompt-only generation:** build a composition/plan the creator can inspect and change before rendering.
- **Use the same domain operation for UI and automation:** PhotoCraft describes UI, command-line, JSON control, and MCP clients using one command registry. This can reduce drift, but a comic MVP should first implement a small clean domain layer, not copy a 500-command design.
- **Keep the application independent from its rendering shell:** PhotoCraft documents a data-oriented document model, engine, and separate UI. For us, preserve separation between comic project data, application actions, and preview.
- **Scope automation to explicit file folders:** PhotoCraft's docs emphasize read/write roots and fail-closed path handling. This is important if agents are ever allowed to work with comics or assets.
- **Be candid about maturity:** ArtCraft project pages distinguish early alpha from professional readiness. We must similarly disclose limitations.

### Things not to carry over

- The Craft Apps' large multi-application scope; our focus is a comic-development workflow.
- Their user interfaces, source code, visual assets, logos, product names, or marketing copy.
- A premise of recreating another vendor's product or optimizing for feature parity.
- An assumption that using a coding agent substitutes for architecture, accessibility, testing, legal review, or owner approval.

### Licensing note

The ArtCraft repository says its code is dual-licensed MIT or Apache-2.0, but its NOTICE says the ArtCraft name, wordmark, and logos are trademarks not covered by the code license; third-party material has separate conditions. We are not copying code or bundled material. If that changes, review the exact file's license, notices, and transitive assets with appropriate legal advice before using it.

## Comic workflow references

### Established comic creation features

Clip Studio Paint's public product documentation describes page management, panel framing/templates, story editing, dialogue and balloons, lettering, multi-page exports, webtoon slicing, CMYK preview, and PSD interchange. This supports the observation that page planning, lettering, format-specific preview, and export are distinct user needs. It does not imply we should reproduce its interface or replace its drawing features.

Interviews with comic writers/editors/letterers emphasize the value of clear panel-by-panel scripts, visual references, explicit sound effects and lettering notes, and organized collaboration/administration. A script should communicate intent to collaborators while leaving room for the artist's interpretation.

### Webtoon and vertical-scroll workflow

- WEBTOON and Tapas present a vertical, phone-first reading format where panel gaps and pacing carry the rhythm. Tapas recommends a vertical scroller setup and gives an example upload width of 940 px with no height limit.
- WEBTOON CANVAS offers creator resources, publishing checklists, genre, thumbnail, series description, scheduling, and analytics. These are platform features, not something we will copy.
- A common writer–artist webtoon pipeline has six stages: storyline, character design, script/storyboard, draft revision, inking/coloring/shading, and finish. The writer usually leads the first three stages. This supports ADR-0005.
- Limitation: these are secondary sources. No direct creator interviews have been done (see Research gaps).

### Product inference for our studio

A valuable gap to explore is the continuity *between* story notes, script, storyboard/layout, references, lettering text, and review/export—not to duplicate a painting tool. Text must remain editable and artwork should be imported/linked rather than forced through generation. Whether creators actually want this combined workflow is a product hypothesis to validate with the owner and later with independent creators.

## Sources

### First-party ArtCraft material

- ArtCraft repository, README, repository home: https://github.com/storytold/artcraft
- ArtCraft repository agent guidance (architecture and repo boundaries): https://github.com/storytold/artcraft/blob/main/AGENTS.md
- ArtCraft Studio: https://getartcraft.com/studio
- Craft Apps overview: https://getartcraft.com/apps
- ArtCraft / PhotoCraft notice and trademark carve-outs: https://github.com/storytold/artcraft/blob/main/NOTICE
- PhotoCraft README and agent instructions: https://github.com/storytold/PhotoCraft and https://github.com/storytold/PhotoCraft/blob/main/AGENTS.md
- PhotoCraft architecture, control protocol, MCP/security scope guidance: https://github.com/storytold/PhotoCraft/tree/main/docs
- Brandon Thomas, founder background: https://ai.engineer/speakers/brandon-thomas
- Brandon Thomas, ArtCraft project origins: https://news.ycombinator.com/item?id=46857596
- Brandon Thomas talk transcript, open-source and cancellation-fee trigger: https://ai.engineer/code/2026/talks/brandon-thomas
- Ars Technica coverage of the Craft Apps/Claude Code work and maturity context: https://arstechnica.com/ai/2026/10/07/software-is-over-bold-ai-developer-takes-aim-at-adobe-with-open-source-clones/
- PhotoCraft early-alpha qualification: https://github.com/storytold/PhotoCraft

### Comic-workflow references

- Clip Studio Paint comics/manga overview: https://www.clipstudio.net/en/comics-manga/
- Clip Studio Paint text/balloon tools and story editor: https://www.clipstudio.net/en/comics-manga/tool/text-balloons/
- Clip Studio Paint export and printing: https://www.clipstudio.net/en/comics-manga/tool/exporting-printing/
- Prism Comics, Standard Comic Script interview: https://www.prismcomics.org/interview-camilla-zhang-steenz-on-the-standard-comic-script-scs/
- Comic Book Yeti, creative-team workflow interview: https://www.comicbookyeti.com/post/strength-in-numbers-an-interview-with-the-creative-team-of-ithaqa
- WWAC, interview on comic scripting and project administration: https://womenwriteaboutcomics.com/2023/12/writing-comic-scripts-rowser-part-two/

## Research gaps

- Direct interviews/usability sessions with comic creators, especially webtoon writers and artists (not yet performed).
- Real-world workflow comparisons across manga, US comics, graphic novels, and webtoons.
- Print vendor specifications, accessible publishing formats, and standards/licensing.
- Browser persistence, offline, and large-project performance measured on target devices.
- Market and competitor analysis beyond a small set of product/reference pages.
- Legal advice on product naming, license, and any future generative-AI claims.
