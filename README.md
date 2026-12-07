# Vault Analyst ingestion 0.2.0 — canonical knowledge preview

Standalone TypeScript module, Node 22 recommended. This is an additive extension of ingestion v0.1.0, not the frontend or an evaluation engine. No game access or modification. The included knowledge revision is **0.2.0-seed.1**, a provisional research dataset, not a certified complete or current-patch catalog.

## Run locally

```sh
npm ci
npm run build
npm test
npm run coverage -- "path/to/itemsmod.ini"
node cli.mjs "path/to/itemsmod.ini" private-preview.json
```

The CLI output must not already exist. Output contains private character and inventory information; never commit it. The coverage command prints aggregate counts only. The real sample is not bundled. Supported input: Invent-O-Matic-Extractor 3.02 JSON (including .ini), up to 25 MiB. Multiple characters and stash/player inventories remain supported. Malformed rows are retained with issues. Account metadata and serverHandleID are not exported. Import IDs are scoped to a snapshot, not persistent game IDs. All unprotected records default to REVIEW; favorite, transfer locked and quest records stay PROTECTED. No scoring or scrap advice.

## Knowledge structure

- `data/equipment.json`: canonical equipment records, tags, configuration aliases, family/slot/weight, named status, base relationships and provenance. Existing seed IDs are preserved. Armor sets expand to separate slot records. Some generated families and slot combinations need individual confirmation.
- `data/effects.json`: category/slot-specific effect IDs, name aliases, prefixes, description patterns, provisional compatibility, optional mechanical parameters and source links. Similar names are separate for weapons and armor. Some effects have names only, deliberately lacking patterns until evidence is available.
- `data/sources.json`: reference metadata and reuse caveats. Source IDs are research leads, not blanket certification of every record.
- `data/metadata.json`: catalog/schema revision. The game version is unknown.
- `knowledge.ts`: TypeScript contracts and basic semantic validation.
- `matching.ts`: exact/normalized matching, explicit aliases and known single-prefix removal, with no fuzzy acceptance. Effect matching uses anchored patterns, slot, equipment category and weapon tags where applicable. Configuration information is returned when an explicit alias identifies it.
- `generate-data.mjs`: regenerates `catalog.ts` from JSON for dependency-free runtime access. `npm run build` regenerates and compiles. Do not edit generated catalog.ts or dist directly.
- `coverage.mjs`: aggregate diagnostics for a local inventory.

## Interpretation and maintenance

A match means a deterministic candidate was found, not that its game mechanics or item-specific eligibility are verified. Match confidence is a heuristic indicator (not a statistical probability). Provisional matches carry explicit warnings. Mechanics and compatibility are separately unresolved where sources disagree; no scoring is performed. Descriptions can vary by patch, and the exact game version represented by the inventory is unknown. Exact display name matching cannot detect a player deliberately renaming a different item to a known name. No stable Form/Editor IDs were verified. No suffix removal or fuzzy suggestion engine is enabled. Unknown items remain reviewable. Armor category flags are broad; unknown armor is not confirmed regular armor. Specific weapon restrictions, armor set bonuses, legacy statuses, aliases and official December patch changes need further research. Do not use this catalog to authorize scrapping or predict current performance.

To add data: edit the JSON record, preserve stable IDs, add source references and record verification date only when actually verified, add an anchored description variant and synthetic tests, then run build/test/coverage. Treat an absent pattern as unknown. Keep current mechanics separate from old card wording. If multiple candidates match, leave the ID null. Verify cross-category effect restrictions and item-specific restrictions before publishing a verified catalog release. Do not add community scores to mechanics data. Review source reuse terms before redistribution at scale.

## Sources and research gaps

Research leads are in `data/sources.json`. Nuka Knights (revision listed June 24, 2026), Ghoul Earth, Fallout Wiki, and Bethesda's World Pets release notes were consulted at varying depth. The official release notes were available through search excerpts but the full page could not be opened. Some community tables conflict with each other and with the historical export, e.g. Bloodied, Two Shot, elemental armor retaliation, Life Saving, and VATS AP costs. All records remain provisional; numerical parameters present are source-supported reference values, not guaranteed current values. No claim of complete weapon, unique item, or effect coverage is made. No blanket source license assertion is made.

## Integration and privacy

See `INTEGRATE.md`. Both generated previews were observed on main. This ZIP cannot delete tracked files; execute the git removal commands in the integration guide. Historical copies will remain accessible after ordinary deletion. No history rewrite was performed. GitHub integration was read-only in this session; no branch, commit or PR was created. The original source was retrieved through the connector and the importer reconstructed with focused integration changes; no live git clone was possible. Original test cases and new tests were executed against the updated code, not against an independently checked-out baseline. Local build used TypeScript 5.8.3; the existing lockfile pins 5.9.3, so rerun after npm ci before merging. No private raw rows, names, or previews are included in the coverage report.
