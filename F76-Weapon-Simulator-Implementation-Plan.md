# Fallout 76 Weapon Simulator — Implementation Plan

Based on F76-Weapon-Simulator-Spec.md v1.3 and the supplied itemsmod.ini, reviewed 2026-12-16.

## Delivery approach

Build a Windows-friendly, local-first TypeScript React app with a Node.js server and SQLite. Each increment must run from a clean checkout, include automated tests, and update the README with commands and limitations. Begin with clearly labeled synthetic mechanics. Publish real mechanics only after evidence review.

The supplied export is JSON, version 3.02, despite its extension. Direct inspection found 1,095 rows and total quantity 1,679, with 2 player rows and 1,093 stash rows. Prior reports of 246 equipment matches and 541 legendary occurrences are historical reference points, not proof of weapon classification or mechanical accuracy. Export version does not identify the game build.

## Proposed repository

- apps/web — React views, client-side import worker, navigation and accessible controls.
- apps/server — loopback HTTP API, SQLite connection, repositories and production static hosting.
- packages/domain — shared schemas, pure compatibility and simulation functions, trace types.
- packages/importer — bounded parsing, observation extraction, classification and resolution.
- tools/catalog — offline normalization, validation, staging and explicit publication CLI.
- db/migrations — ordered SQL migrations; fixtures — synthetic examples and sanitized regression cases.
- tests — browser flows, API and migration integration tests.

Use a pinned Node LTS version and lockfile. Select a SQLite driver in the first increment by verifying clean Windows installation and transactional behavior. Prefer a maintained driver compatible with the pinned runtime. Suggested test stack is Vitest, HTTP integration tests and Playwright. Keep the engine independent of React and SQLite.

## Increment 0 — Runnable foundation

1. Create workspace scripts for dev, build, start, test, typecheck and browser tests. Configure Windows-compatible paths and environment variables.
2. Implement migration runner with schema_migrations, foreign keys enabled per connection, parameterized repositories and transactional migrations. Create initial revision, weapon, level, mod, operation, compatibility and evidence tables. Use composite revision-scoped keys and indexes.
3. Seed one immutable, explicitly synthetic revision idempotently. Start the server on loopback and serve the production UI.
4. Display a selectable example with baseline damage and magazine capacity. Add one ordinary mod, show signed deltas and trace, and reset.
5. Document startup and show data status in the UI. Validate Host and Origin, use a local session token for writes, and reject unrecognized request fields and arbitrary paths or SQL.

**Gate** — Clean database migration and seed succeed twice without duplication. UI changes and resets a stat. Tests cover migration rollback, foreign keys, API validation and one browser flow. Verify Windows installation early; record any unavailable Windows verification explicitly.

## Increment 1 — Shared calculation engine

1. Define typed configuration states for standard, selected and unknown slots. Represent missing numeric values as null with reasons. Resolve level, variant, slot and revision before calculation.
2. Implement compatibility decisions allowed, denied and unknown, including per-star and fourth-slot rules. Reject contradictory selections.
3. Implement ordered, scoped operations for supported flat, proportional, replacement and multiplicative changes. Specify synthetic stacking semantics in fixtures; reject ambiguous ordering and conflicting replacements. Preserve full precision until display.
4. Return baseline, current, numeric and percentage deltas where defined, trace, conditional previews and unknown reasons. Unknown conditions remain excluded from unconditional totals. Preserve damage channels and projectile metadata.
5. Build catalog search, level and variant selection, slot controls, per-slot reset, full reset and coverage labels. Expose cost direction separately from signed change.

**Gate** — Unit tests cover each operation, stacking, ordering, reset, incompatible selections, conditional unknowns, zero baselines and unknown propagation. Browser test exercises ordinary and legendary selections. No synthetic formula is presented as a verified game rule.

## Increment 2 — Local inventory import

1. Implement a file picker and drag/drop with a configurable 20 MiB default limit. Parse locally in a worker with bounded nesting and collection limits, progress and cancellation. Validate JSON, version, root shape and inventory arrays.
2. Preserve raw card entries in order, including repeated damage entries, channel metadata, projectile counts, descriptions and observed values. Avoid treating card values as clean baselines.
3. Create snapshot-local row IDs from character, location and row position. Preserve duplicates and quantities. Classify using catalog matches and corroboration; exclude plans and unrelated items. Retain diagnostics for unknown and ambiguous records.
4. Preview character and location counts and warnings. Add character, player/stash, level, star and resolution filters. Render imported strings as text. Keep exports in memory and exclude names and handles from logs.
5. Add sanitized fixtures that reproduce relevant structures and malformed cases. Run the supplied private file as a local opt-in regression without committing it.

**Gate** — Sample row and quantity totals match the observed values. Tests cover unsupported versions, malformed arrays, oversize input, repeated entries, duplicate names, cancellation and safe rendering. Historical match totals are only checked when the same reviewed catalog and classification rules are available.

## Increment 3 — Inventory to simulator

1. Resolve exact names and explicit aliases against the active revision; retain candidate choices for ambiguity. Resolve effects only where slot and compatibility evidence supports them.
2. Open each row in the same simulator using the shared configuration and engine. Show imported observations separately from calculated values.
3. For missing ordinary mods, retain unknown slots and mark manual selections as assumptions. Offer clean-baseline what-if mode. Compare only comparable values and explain discrepancies.
4. Preserve character and location when returning to the list. Reset restores the imported known selections and unknown states. Keep edits in memory.

**Gate** — Identical configurations and revisions produce identical catalog and inventory results. Tests prove observed values are never modified twice, duplicate rows open independently, and unresolved rows remain inspectable.

## Increment 4 — Saved simulations in SQLite

1. Add saved_simulations with save ID, name, revision and engine versions, validated configuration and scenario JSON, result and trace snapshots, and timestamps. Enforce revision references.
2. Implement POST /api/simulate and POST, GET, PATCH and DELETE /api/simulations with item routes for open, rename and delete. Recalculate server-side on save. GET /api/revisions exposes status and coverage. Catalog lookup uses GET /api/weapons and /api/weapons/:id.
3. Add save, list, reopen, rename, delete and explicit recalculate-as-new-snapshot actions. Retain old results and flag newer revisions. If the pinned engine is unavailable, show the stored result and explain the recalculation limitation.
4. Document database location, backup and restore using SQLite-safe procedures. Ignore database files, private exports and local secrets in version control.

**Gate** — Restart preserves snapshots and traces. New revisions do not alter existing saves. Deleting or renaming a save leaves catalog data unchanged. Integration tests cover unauthorized writes, invalid payloads, missing revisions and persistence.

## Increment 5 — Reviewed data ingestion

1. Time-box reader selection to one working session using the candidates already documented in the spec. Evaluate one authorized sample for IDs, baseline fields, slot relationships and provenance. Record tool commit and license limitations. Use manually reviewed normalized fixtures if extraction coverage is insufficient.
2. Implement a separate offline adapter with raw extraction, normalization, review and publication stages. Record manifest hash, input hashes, build, tool commit, schema version and timestamp. Store field-level evidence and source IDs.
3. Add ingestion_runs and source_records where needed. Validate references, units, compatibility and finite values in staging. Commit atomically, make repeated input idempotent and require explicit publication. Preserve old revisions and provide rollback by selecting a prior published revision.
4. Choose one family with the strongest available evidence. Verify level baselines, standard attachments, ordinary slots and supported legendary operations with controlled observations. Record exact conditions and tolerances. Mark unsupported, conflicting or stale fields visibly.

**Gate** — Invalid ingestion leaves the active revision intact. Repeated ingestion does not duplicate records. A reviewed real fixture reproduces supported values within documented tolerances. If evidence is missing, keep the synthetic app usable and record the specific gap.

## Increment 6 — Release and expansion

1. Expand one reviewed family at a time with compatibility and regression fixtures. Track coverage by family, level, stat and effect.
2. Run clean Windows install, migration, build, test, start and browser acceptance. Verify keyboard navigation, focus, contrast and narrow layouts.
3. Test backup and restore, migration failure recovery, revision rollback and large imports. Document supported versions and known gaps.
4. Publish a release checklist with command results, data revision, remaining limitations and reproduction steps.

**Gate** — Clean Windows checkout passes documented commands and core browser flows. Real-data claims link to reviewed evidence. DPS, target damage, ratings, recommendations, accounts, cloud sync, assets and live game integration remain deferred.

## Test strategy

| Layer | Coverage |
|---|---|
| Unit | Operations, compatibility, unknowns, conditions, parsing and matching |
| SQLite integration | Migrations, foreign keys, transactions, idempotency, revision isolation and snapshots |
| API | Schema validation, loopback protections, session token, errors and CRUD |
| Browser | Select and reset, import and open, partial configuration, save and reopen |
| Real fixtures | Patch-specific expected values, conditions, provenance and tolerances |
| Windows | Locked install, native SQLite driver, paths, startup and production build |

Suggested verification commands after scaffolding are npm ci, npm run typecheck, npm test, npm run test:e2e, npm run build and npm start. Add a documented browser installation step where required. Commands are proposed scripts to implement.

## Decisions and unresolved evidence

| Decision | Initial approach | Review point |
|---|---|---|
| SQLite driver and Node version | Pin after Windows smoke test | Increment 0 |
| First real family and reader | Choose from time-boxed sample evaluation | Increment 5 |
| Damage channel and AP rounding semantics | Preserve raw values; calculate only supported operations | Increment 5 |
| Inventory persistence | Memory only | After first release |
| Engine compatibility across versions | Pin engine version; retain snapshots and refuse unsupported recalculation | Increment 4 |

## Working agreement

For each increment, record delivered behavior, exact commands and results, and remaining gaps. Maintain an unresolved-data queue with evidence needed and the next review point. Continue independent work when mechanics evidence is pending. Do not commit raw game files or private exports. Avoid bulk research unless a specific implementation blocker requires it.
