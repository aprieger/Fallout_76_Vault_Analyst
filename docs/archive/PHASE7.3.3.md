# Phase 7.3.3 — Game Knowledge Acquisition Engine (partial)

Based on delivered Phase 7.3.2 archive, not a newly fetched GitHub HEAD. No remote mutations. Goal: versioned local extraction and external evidence import, with no change to active scoring.

## Delivered
- Experimental native read-only ESM structural scanner (Python standard library), selection by record signature; checks header/group/record bounds, compression and extended subrecords. Preserves FormID, editor ID, flags, raw ordered fields and payload digest. No guessed numeric offsets. Input SHA-256 checked before and after extraction, user-observed four-part version recorded. Output checksum for accidental corruption (not authentication).
- Local snapshot index, summary, selected record subset and added/removed/changed identity diff. No automatic update detection or dependency invalidation yet.
- External CSV adapter with explicit field mapping, source identity and revision provenance, no inferred units. Exact display-name candidate mapping to existing canonical weapons; no automatic identity approval, no legendary mapping yet. Native localization is not resolved.
- Source inventory at tools/game-data/source-lock.json. Revisions not verified are null, not silently pinned. No external code bundled or automatically installed. Optional npm CLI wrapper and Windows instructions.
- Cache, ESM and BA2 ignored by Git. No actual game records shipped. No new production claims/models/benchmarks. No active release changes. All previous safety controls preserved.

## External audit
Public documentation inspected: fo76dm README, MIT LICENSE and pyproject.toml (package version 0.1.0, Python >=3.10, click, Pillow, conditional tomli); F76Damage README and GPL-3.0 listing; F76RDamageCalc README (limitations including bash, power attack, accuracy and recharge) and no visible license; fo76-dumps README (xEdit and ba2extract, Bethesda ownership of dumps). Both calculators share an author and are not independent by default. Bethesda and FO76-DATA retained as evidence leads. Git clone failed DNS; full code audit, exact commit pinning, external execution and current-patch dataset verification not completed. No source data reuse permission inferred from software licenses.

## Tests
Linux: existing build and 290 Node tests passed using global TypeScript 5.8.3; 14 new Python tests passed (including CLI subprocess, malformed inputs, snapshot checksum and mapping). Native Windows tests for this increment not run. No live ESM fixture available, so format assumptions remain experimental. Parser is not a complete FO76 decoder. No BA2 localization or external curves, numeric field semantics, FormID reference graph, modification operations, or benchmark calibration. No production grade support yet (previous 0/61). No Phase 7.4 implementation.

## Next acceptance gate
Run first local WEAP extraction and summary per tools/game-data/README.md. Share only summary initially; raw data stays local. Then validate the format and select the required record evidence, establish localized mapping, decode supported numeric fields against an audited external parser and controlled tests, and feed reviewed claims through existing publication process. Do not use static records alone as proof of live server behavior. No scrap, SELL or SCRIP activation.
