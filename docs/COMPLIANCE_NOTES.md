# Compliance and licensing notes

**Status:** Initial planning only; this is not legal advice or a certification.

## Current boundaries

- No product license has been chosen. Do not present the code as open source until a license is selected and notices/dependencies are reviewed.
- No ArtCraft code, assets, logo, brand, or wording is copied into this repository. Its repositories are referenced for architectural research only.
- Product name is a working title and has not been trademark/domain-cleared.
- Do not bundle fonts, sample art, icons, sound effects, templates, or user works without recording source, license, attribution, and permitted uses.
- Demo story content and screenshots should be original and fictional. Avoid copying protected characters or recognizable franchise materials.
- Do not claim print compliance, accessibility conformance, model safety, copyright clearance, or commercial-use rights without evidence specific to the feature, assets, jurisdiction, and workflow.

## Before distribution

1. Choose and review a project license (including dependency and contributor implications).
2. Inventory direct and transitive dependency licenses; create attribution notices where required.
3. Clear the product name and brand; confirm domain and app/package namespace.
4. Review privacy/data handling and applicable consumer/privacy rules for intended deployment markets.
5. Review intellectual-property treatment of imported/generated work and any AI provider/model terms before AI use.
6. Verify font and image rights for bundled assets and exports.
7. Test export against named destination specifications before calling it print-ready.
8. Create support, security reporting, retention, and release/update policies.

## External research links

Research sources and exact references are listed in [RESEARCH_NOTES.md](RESEARCH_NOTES.md).
## Bundled font: Noto Nastaliq Urdu

- Package: `@fontsource/noto-nastaliq-urdu` 6.0.0 (exact version, npm). Font: Noto Nastaliq Urdu by Google, self-hosted via Fontsource.
- Licence: SIL Open Font Licence 1.1 (`node_modules/@fontsource/noto-nastaliq-urdu/LICENSE`). Permits bundling and redistribution; the font may not be sold on its own. Keep the licence file with any distributed build.
- Only the Arabic-script subset file is loaded (`arabic-400.css`).
