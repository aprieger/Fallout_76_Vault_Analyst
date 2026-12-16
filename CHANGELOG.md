# Changelog

> **Current checkpoint — MVP coverage expansion (December 2026).** User confirmed the prior MVP UI works on Windows. Informational grades: **53/61 original (21/27 identities, 40 distinct effects in graded rolls), 54/62 newer**, up from 44/61 and 45/62. Weapon Lab standard baseline support: **29/123 catalog identities, 61 exact weapon/level pairs**, up from 25 identities / 25 pairs. 70 traced pairs are not all executable. Real legal optima and certified grades remain zero; installed stats unknown. Historical certification outputs unchanged. No production activation or remote changes.


> **Prior checkpoint — informational weapon MVP (December 15, 2026; user-authorized strategy change).** The Weapons inventory page and new Weapon Lab now display provisional optimized-potential roll grades, modeled DPS ranges, candidate ordinary modifications, scenario selection and explicit confidence/limitations. Full certification is no longer a prerequisite for informational grades. Original cohort **44/61** estimated (17/27 identities, 37 effects represented); newer cohort **45/62** estimated. 0 certified optima and definitive grades; installed performance remains unknown. Native discovery remains 1,612 WEAP / 13,274 OMOD records; global obtainable denominator is not established. Previous 38/61 and 39/62 historical scoped results remain unchanged. The latest source is authoritative; earlier certification-first instructions and zero-provisional-grade statements below are historical. No production or disposal activation.

## Informational weapon grading MVP

- Integrated native theoretical estimates, roll grades, DPS sorting, scenario and grade filters, selected-cycle/mod detail, and independent Weapon Lab into the existing web app.
- Reused pinned general/ranged effect inputs and explicit Rapid timing hypothesis in the separate preview path. Expanded actual estimated inventory rows to 44/61 and 45/62.
- Fixed exact-match 3.1 weapon flag 6 handling; non-destructive reimport of older incomplete snapshots. No changes to certified grading or disposal controls. Added UI rendering, service, benchmark and cross-scope effect tests.


> **Prior Phase 7.3 — native optimizer integration (December 15, 2026):** Real native graphs now execute through the shared ordinary-mod optimizer without an inventory file. 10mm: 61 recipe-linked roots, 1,693,440 combinations represented by 1,386 arithmetic groups, 1,354,752 fully modeled for standard and Quad/Last Shot under declared hypotheses; Handmade L45: 58 roots, 493,920 combinations, 86,240 fully modeled. No reviewed legal optimum or definitive grade. Reviewed raw DPS optimum is now separate from benchmark availability. See HANDOFF.md and [independent calibration protocol](docs/WEAPON-CALIBRATION.md). Linux locked build and 465 tests pass; historical continuation JSON unchanged. Original cohort 38/61 scoped, 0/61 certified, 0/61 graded; newer cohort 39/62 scoped. No production activation or safety changes.

> **Prior Universal checkpoint — December 15, 2026:** [Universal weapon registry and reviewed optimized-potential bridge](docs/PHASE7.3-UNIVERSAL.md). Full pinned WEAP (1,612) and OMOD (13,274) discovery independent of inventory; dynamic exact-level reference and modifier queries; reusable ordinary-slot search and reviewed locked-roll optimization bridge. 456 tests pass (388 Node + 68 Python), exact historical Windows JSON parity; 38/61 original scoped, 39/62 general scoped, 0 definitive grades. Actual legal graph integration, obtainable catalog classification, real benchmark/holdout and Windows smoke validation remain open. No production activation or disposal changes.


## 0.6.0 — Phase 7.3 repository maintenance (2026-12-15)

- Moved TypeScript implementation into `src/`, root Node tests into `tests/`, permanent native evidence into `evidence/`, and expected-output fixtures into `test-fixtures/`.
- Preserved existing root CLI commands, web layout, exact canonical release bytes and native evidence hashes; moved historical documents to `docs/archive/` and review reproduction utilities to `tools/research/`.
- Excluded generated outputs, build products, cache, private files, dependencies and Git metadata from source distribution. Added source packaging and non-destructive pinned-cache copy helpers.
- Verified locked TypeScript 5.9.3 build, 379 Node and 63 Python tests, exact parity with all three continuation Windows outputs and unchanged original inventory grading. No mechanics or safety change; no definitive grades, no Phase 7.4.

For earlier changes see [historical specifications and reports](docs/archive/README.md) and [ruleset changelog](data/rulesets/CHANGELOG.md).
