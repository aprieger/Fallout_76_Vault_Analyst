# Fallout 76 Weapon Simulator — Product & Technical Specification

Version 1.3 · Implementation-ready specification · 2026-12-16

## 1. Goal

Build a local-first web app where a player selects a base weapon, adds normal weapon mods and legendary effects, and immediately sees how each choice changes the weapon's stats. Import an Invent-O-Matic-Extractor `itemsmod.ini` export to browse owned weapons. Clicking a weapon opens the same simulator with its known configuration and any uncertainty clearly shown.

The simulator is the source of calculations for both entry points. The app is advisory and read-only with respect to the game.

## 2. Scope

### First release

- Search a weapon catalog and select weapon level where supported.
- Show clean base stats and selectable ordinary mod slots with legal options.
- Select supported legendary effects by star slot, including a fourth slot where applicable.
- Recalculate immediately after each change; show base, current and signed difference.
- Explain each applied modifier, its source, operation and conditions.
- Import the supported 3.02 export, select character, browse player and stash weapons, open a weapon, and compare edits with the imported observation.
- Handle unknown stats, unresolved mods, unique variants and unsupported mechanics visibly.
- Run on Windows in a modern browser with a local development/start command.
- Save, list, reopen, recalculate and delete simulation snapshots in local SQLite.
- Import reviewed extracted catalog data through a separate local command and retain revision history.

### Deferred

Armor simulation, perk/loadout planner, target-specific damage simulation, trading, tier grades, recommendations, scrapping, community accounts, cloud sync and live game integration. Add only after the weapon calculation and import paths are reliable.

## 3. Findings from earlier work

| Finding | Consequence |
|---|---|
| The supplied export has 1,095 records and 1,679 total quantity in prior reports. Prior catalog matching identified 246 equipment rows and 541 legendary occurrences. | These are regression reference counts for that sample, not universal expectations. Equipment includes non-weapons. |
| Prior catalog matching reached 246/246 equipment and 541/541 effects, with zero ambiguous matches reported. | Name matching is useful; it does not prove correct base stats, installed normal mods or mechanics. |
| Prior reports recorded zero definitive configuration grades and no approved current mechanical models or benchmark anchors. | Rebuild around verified stat calculations first. Do not treat existing scores or synthetic formulas as game facts. |
| The export contains displayed damage, range, accuracy, rate of fire and card entries such as `$CAPACITY`, `$APCost`, `$dmg`, `$ATTACKMODE`, `DESC` and `legendaryMods`. | Preserve observations separately from base stats. Card values may already include adjustments. |
| Repeated `$dmg` entries can have channel indices and projectile counts. | Preserve order, raw channel and projectile metadata. Avoid summing repeated entries or naming channels without verification. |
| Prior reports could not reliably resolve installed ordinary mods or adjustment state. Exporter version is not game patch version. | Never infer an exact loadout from displayed stats alone. Ask the user to select missing mods. |
| Unique weapons and current patch rules can change. Official notes describe changes to unique legendary editing and elemental effects. | Version compatibility per weapon, slot and patch; avoid blanket rules for unique weapons. |
| Earlier infrastructure includes typed claims, finite validation, conditional rules, conflicts and versioned release manifests. | Reuse relevant tested concepts or code if useful. The new MVP need not inherit grading, policy or community workflows. |

Historical reports were produced on Linux with a fallback TypeScript compiler. Native Windows and locked-dependency acceptance remained outstanding. Current live patch and a reviewed real mechanical vertical slice were unconfirmed in Phase 7.2. These are reported findings, not a fresh audit of the current GitHub tree.

## 4. User experience

### Simulator

1. Search and select a weapon; choose level and variant where relevant.
2. Display its clean baseline, data patch and confidence/status.
3. Present ordinary slots from the selected weapon's actual slot registry. Offer default/standard options where verified.
4. Present legendary slots and eligible effects. Disabled choices explain incompatibility or missing verification.
5. Update stats immediately after selection. Reset individual slots or the whole build.
6. Show a calculation breakdown and conditional effects separately. Offer a scenario toggle only where the condition and formula are supported.

| Stat | Baseline | Current | Change |
|---|---:|---:|---:|
| Damage per shot | 100 | 120 | +20 |
| Magazine capacity | 20 | 30 | +10 |

Numbers above are synthetic UI examples. Use signed numeric changes and percentages where the baseline is nonzero. Indicate beneficial direction separately for costs such as AP. Avoid displaying a zero for unknown values.

### Inventory

1. Choose a local file or drag it into the import area.
2. Validate and preview character names, location counts, supported records and warnings before displaying results.
3. Select a character and search/filter by weapon, level, location, star count and unresolved status.
4. Show name, level, stars, observed damage and location where available. Clicking a row opens the shared simulator with an imported context banner.
5. Show observed card values separately from calculated values. Preselect only reliably identified effects or mods. Label unknown selections and allow manual completion.
6. Edits are a what-if session. Returning to the list leaves the original export unchanged. Reset restores known imported selections; unresolved slots remain unresolved.

Support keyboard navigation, visible focus, readable contrast, mobile layout and status text independent of color.

## 5. Data model

| Entity | Required information |
|---|---|
| WeaponDefinition | Stable ID, display name, aliases, family, variant, level-specific base stats, supported slots, patch, provenance and status |
| ModDefinition | Stable ID, name, slot, compatible weapon IDs or explicit rules, stat operations, conditions, stacking group and provenance |
| LegendaryEffect | Stable ID, name/aliases, star slot, compatibility, operations or conditional description, patch and evidence |
| Configuration | Weapon ID, level, variant, ordinary slot selections, star selections, scenario inputs, unresolved selections |
| StatDefinition | Key, unit, precision, display label, supported operations and display semantics |
| CalculationResult | Base and final values, per-stat deltas, ordered operation trace, conditional results, unknown reasons and data revision |
| ImportedWeapon | Snapshot-local row ID, character, location, raw name, resolved weapon candidate, level, quantity, raw card observations, parsed effects and unresolved fields |
| EvidenceRecord | Source URL/reference, patch, method, scope, review date, status and limitations |

Use explicit null/unknown states distinct from zero. Store numbers at calculation precision and round for display only. Version catalog data separately from app code. Avoid assuming an exporter handle is a persistent unique item ID.

## 6. Calculation engine

Use a pure deterministic function `simulate(configuration, knowledge, scenario)` shared by all views. It returns values and a trace. No UI component implements its own damage formula.

1. Resolve weapon, variant and level to a verified clean baseline.
2. Validate ordinary and legendary selections, slot limits and item-specific exceptions.
3. Resolve each modifier's scope, units, condition and patch.
4. Apply operations in explicitly documented stages using verified stacking groups, caps and dependencies.
5. Return final values, deltas, applied/skipped/unknown operations and reasons.

Support flat additions, proportional changes, replacement values and multiplicative operations only when their semantics are established. Do not assume all percentage bonuses stack identically. Reject contradictory replacements and ambiguous ordering. A missing condition is unknown. Show a conditional preview when supported and keep it out of unconditional totals. Unsupported effects remain visible with an explanation.

### Stat boundaries

| Stat | Treatment |
|---|---|
| Damage | Preserve damage channels and projectile count. State whether value is per projectile or per shot. Do not assume display damage equals damage against a target. |
| Fire rate | Record verified unit and firing behavior. Do not infer automatic/semi-automatic solely from `$SingleFire`. |
| Magazine | Integer capacity with verified changes; handle special ammo and charge behavior separately. |
| Range and accuracy | Preserve game display values and their scale; do not invent distance or hit probability conversions. |
| AP cost | Display units and reductions; validate rounding and any minimum against evidence. |
| DPS | Optional only when timing, reload, projectile and damage semantics are supported. Label burst versus sustained and scenario assumptions. |

No universal damage, resistance or DPS formula is established by the existing reports. Example engine tests may use synthetic formulas clearly labeled as such.

## 7. Import contract

The sample named `itemsmod.ini` is JSON despite its extension. Parse as data, never execute it. Root fields observed include `version`, `modName`, and `characterInventories`; character objects contain `playerInventory` and `stashInventory` alongside metadata.

- Check file size, JSON validity, supported version, root shape and array types. Reject unsafe or malformed structures with useful errors.
- Classify weapons using catalog matching and corroborating fields; do not classify every nonzero damage record as a weapon. Exclude plans and unrelated items.
- Resolve exact names and explicit aliases before offering ambiguous candidates for user selection. Preserve variant distinctions.
- Parse `ItemCardEntries` without destroying the original order or raw values. Treat `DESC` and star counts as evidence, not a guaranteed ordered list of known effects.
- Preserve duplicate rows independently and quantity explicitly. Use snapshot-local IDs. Do not silently merge identical names.
- Preserve card observations separately from simulated stats. Never use an adjusted card value as a clean baseline and apply its modifiers again.
- Report unmatched items, effects, unsupported fields and uncertain installed mods. Permit browsing partial records.
- Keep original file untouched. Default to browser/local processing and no uploads or telemetry. Avoid logging names, handles or raw exports.

## 8. Imported weapon behavior

Three states are possible.

| State | Behavior |
|---|---|
| Complete verified configuration | Calculate and show comparison with observed values, including discrepancies |
| Known weapon/effects, missing ordinary mods | Show imported observations and a partial configuration; provide a clean-baseline what-if mode and prompt for missing selections |
| Ambiguous weapon or unsupported mechanics | Show raw observations and uncertainty; allow explicit candidate selection where available |

Do not reverse-engineer exact installed mods from a stat match. Multiple configurations may produce the same card values. A manually selected configuration is a user assumption until validated. Label simulated differences from the imported card only when a comparable calculated result is available.

## 9. Knowledge and verification

Start with a small explicitly supported weapon family and one complete vertical slice. Collect base stats by level, ordinary slot options, legendary compatibility and operation semantics. Record patch, source, test conditions and review status. Separate live, historical, PTS and unverified evidence. Official patch notes establish documented changes; they may not establish every formula.

For controlled checks, record exact weapon, level, all mods, perks, health, target, status, team effects, observed card and measurement method. Compare one change at a time and test stacking separately. Avoid inferring combat DPS from a card change. Review source reuse rights and use original structured facts with attribution.

Publish immutable data revisions after validation. Mark stale or conflicting records unavailable for definitive calculations. New patches trigger review of affected records; retain prior revisions for reproducibility. No automatic promotion of pending claims.

### Reference material

- Project sources `F76 spec.md`, `itemsmod.ini`, `PHASE4.md`, `PHASE5.md`, `PHASE6.md`, `PHASE7.0.1.md`, `PHASE7.1.md`, `PHASE7.2.md`, `DEVELOPMENT-REPORT.md`.
- [Bethesda World Pets release notes](https://fallout.bethesda.net/en-US/news/fallout-76-world-pets-release-notes) document new weapon legendary effects and elemental changes.
- [Bethesda The Slasher release notes](https://bethesda.net/en-US/news/fallout-76-the-slasher-release-notes) document unique weapon legendary changes.
- [Bethesda The Backwoods release notes](https://fallout.bethesda.net/en-US/news/fallout-76-the-backwoods-release-notes) provide historical changes.

Exact live patch and full mechanical coverage remain to be verified. Source links do not certify all formulas.

## 10. Proposed architecture

Use a TypeScript React UI, a lightweight Node.js local server and SQLite. The server serves the production UI and owns database access. The runtime catalog is read from the active SQLite revision. Pin the runtime and dependencies in the project and verify the chosen SQLite driver on Windows in the first increment. Keep the calculation engine independent of framework, database and network access. Reuse existing importer and validation only after checking their contracts against the new scope.

| Module | Responsibility |
|---|---|
| catalog | Load and validate versioned weapons, mods, effects and aliases |
| compatibility | Determine allowed, denied or unknown selections with reasons |
| simulator | Ordered stat operations and calculation traces |
| importer | Parse export and produce observations and diagnostics |
| resolver | Match imported records and preserve uncertainty |
| UI | Catalog simulator, inventory browser, imported simulator context |
| tests | Synthetic mechanics, reviewed fixtures, importer regression and browser flows |

A local SQLite database stores versioned extracted catalog data and saved simulation results. A local server owns database access. No account or cloud service is required. Session edits remain in memory until saved. Inventory exports are not persisted by default.

## 11. Acceptance tests

- A clean weapon at a supported level reproduces its reviewed baseline.
- Equipping, replacing and removing a mod produces the expected stat and restores the original on reset.
- Multiple modifiers follow the verified stacking order; incompatible options cannot silently apply.
- Unknown and conditional effects are explained and do not become unconditional numeric bonuses.
- Fourth-star support is checked per applicable item and patch.
- The same configuration and knowledge revision produce identical results from catalog and inventory entry points.
- An import parses the supplied sample, retains player/stash separation, and reports matched, unmatched and ambiguous weapons without exposing private data.
- Imported observed values are not double-counted. Missing ordinary mods remain unknown.
- Malformed, oversized and unsupported exports produce actionable errors without changing files.
- Two duplicate names remain distinct rows. Opening a row preserves the correct character and location.
- Reviewed real fixtures document expected values and tolerances; synthetic fixtures test mechanics independently.
- Windows install/build/test and browser interaction pass on a clean checkout.

## 12. Development priorities

1. **Runnable preview** — start the local server, migrate SQLite, seed labeled synthetic data, select a mod, show the stat delta and reset.
2. **Inventory** — parse the local 3.02 export, browse player and stash records, and open rows in the shared simulator.
3. **Saved simulations** — save, list, reopen, recalculate and delete snapshots with pinned revisions.
4. **Reviewed data** — ingest one verified family through the offline adapter and publish its revision with evidence.
5. **Expansion** — add reviewed families incrementally and verify clean Windows installation.

These are product priorities for the future implementation plan. The preview and import flows can progress using explicitly synthetic fixtures.

## 13. Remaining decisions

- Which weapon family has the best available verified baseline and mod data for the first vertical slice?
- Which source provides normal mod IDs, compatibility and exact operations with suitable reuse rights?
- Which displayed stats can be reproduced reliably for the chosen patch?
- Whether to offer opt-in inventory snapshot persistence after the first release.

Choose the first family and primary extraction reader through a time-boxed sample evaluation. Record evidence gaps and continue independent development. The fresh start intentionally prioritizes stat simulation and inventory browsing. Existing rating and recommendation work is historical reference and remains outside this release.

## 14. Public data tooling references

These are development-time candidates, reviewed from upstream documentation on 2026-12-16. No tool has been run against a local game installation for this review.

| Tool | Potential role | License and caveat |
|---|---|---|
| [xEdit / FO76Edit](https://github.com/TES5Edit/TES5Edit) | Reference for FO76 record definitions and scripted record inspection | Repository identifies MPL-2.0; check the pinned revision and bundled dependencies. Use read-only copies. |
| [fo76utils](https://github.com/fo76utils/fo76utils) | Independent ESM and archive inspection utilities | MIT per upstream documentation. Confirm the needed record coverage. |
| [FO76-Tools](https://github.com/Mapekz/FO76-Tools) | Rust ESM and BA2 readers, JSON-oriented tooling and a record viewer | MIT. Evaluate schema completeness and pin a release or commit. |
| [fo76datamineTOOL](https://github.com/arquxx/fo76datamineTOOL) | Python parsing, JSON/CSV export and snapshot comparison | MIT in repository license. Treat decoded fields as unverified until checked. |
| [fo76-dumps](https://github.com/fwdekker/fo76-dumps) | Example pipeline using xEdit and ba2extract; published patch-oriented dumps | Public code and dumps; verify code permissions separately. Project states Bethesda owns dump contents. |

Tool licenses do not grant rights to redistribute game assets or extracted data. Review applicable terms and source licenses before distributing derived catalogs. Prefer minimal factual derived records with provenance. Keep raw game files outside the app and repository. Use authorized local files, read-only inputs and offline processing.

## 15. Refinements

- Separate raw extraction, normalized catalog, reviewed mechanics and runtime data. Preserve source identifiers and field-level provenance through each stage.
- Define a versioned catalog manifest with input hashes, game build, tool commit, schema version and generation timestamp. Keep game build separate from export version.
- Add an explicit support matrix by family, level, stat and effect. Label verified, partial, unknown and conflicting values consistently.
- Define baseline semantics for standard attachments, unique variants and level scaling. Explicitly distinguish an empty slot from an unknown installed selection.
- Specify import size and resource limits, safe rendering of untrusted strings, cancellation and diagnostics. Keep exports in memory by default.
- Treat measured card values and conditional effects as separate concepts. Omit DPS from the initial acceptance gate until timing evidence exists.
- Keep historical grading infrastructure, bulk asset extraction, recommendations and live integration outside the first release.

## 16. Development priorities and scope

Ship an end-to-end working application early. The first increment must start locally, display a selectable example and update a stat when a selection changes. Clearly label synthetic examples. The first verified family follows as evidence becomes available.

| Priority | Deliverable | Acceptance |
|---|---|---|
| P0 | Runnable local app and shared engine | One documented start command launches the UI; tests exercise a selection and reset. |
| P0 | Local inventory import | The supplied export opens, displays character and location, and preserves rows with warnings. |
| P0 | Shared inventory detail | Clicking a resolved row opens the simulator; unresolved rows show observations and allow candidate selection. |
| P0 | Saved simulations | Save, list, reopen and delete revision-pinned snapshots. |
| P1 | First reviewed data family | Supported stats and effects have independently checked fixtures and visible patch status. |
| P1 | Additional reviewed families | Each batch adds usable coverage with regression tests. |
| Deferred | DPS, elaborate scenarios, ratings, assets, cloud and live integration | Revisit after the core release is usable. |

### Progress rules

- Work in small runnable increments. Each increment includes code, tests and a brief demonstration or command output.
- Time-box initial tool research to one working session. Choose a provisional reader or record why manual reviewed fixtures are needed. Continue the UI, importer and engine with explicitly synthetic data.
- Do not make full catalog extraction, full legendary coverage or perfect mechanics a prerequisite for the working app.
- Keep an unresolved-data queue with specific evidence needed and a next review point. Escalate a blocker only when it prevents the next useful increment.
- Record completed functionality and remaining gaps separately. Avoid reporting research or generated schemas as a finished user feature.

### Minimum runtime contract

A configuration distinguishes standard, explicitly selected and unknown slots. Unknown inputs propagate to affected results. A partial calculation must identify which values remain unknown. Imported observations never become clean baselines. UI and import use the same engine revision.

### Definition of done

A feature is done when it runs from a clean checkout, its acceptance test passes, its limitations are visible and the README gives the exact verification command. Synthetic data demonstrates plumbing only. A real-data claim requires a reviewed fixture and provenance.

## 17. SQLite persistence

### Architecture

Use a local server-side SQLite repository with parameterized queries and migrations. The browser calls a narrow local API. The simulator remains a pure function and returns results without requiring a database write. The server can persist validated results and recalculate on save. Bind to loopback by default and protect write endpoints from cross-origin requests.

### Data ownership

| Table | Purpose |
|---|---|
| data_revisions | Game build, input hashes, tool commit, schema version, creation time and review status |
| source_records | Revision, source record ID, record type and permitted extracted fields with provenance |
| weapons | Revision-scoped weapon definitions, variant and level baselines |
| mods | Revision-scoped ordinary and legendary definitions, slots and operations |
| compatibility | Allowed, denied or unknown relationships and supporting evidence |
| evidence | Source references, review status, scope and limitations |
| saved_simulations | Configuration, scenario, engine version, data revision, calculated values, trace and timestamp |
| schema_migrations | Applied migration versions and timestamps |

Use foreign keys, indexed revision and weapon lookups, unique source IDs within a revision, and transactions. Preserve unknown values as NULL with reason codes. Use JSON columns for evolving traces and raw structured fields where appropriate, with application validation. Store only permitted extracted fields. Keep extracted facts, reviewed mechanics and computed results distinct.

### Ingestion and calculation lifecycle

1. An offline importer reads authorized game files through the chosen extraction tool and normalizes records into staging.
2. Validate references, schema and provenance. Commit a revision atomically; reject invalid batches without altering the active revision.
3. Publish reviewed records for runtime use. Preserve older revisions for reproducibility and rollback.
4. The web app calculates on selection changes and displays results immediately. An explicit Save action stores the configuration and result snapshot with the engine and catalog revisions.
5. Reload a saved simulation against its pinned revision. Show stale status if newer data exists. Recalculate explicitly into a new result without overwriting the old snapshot.
6. Provide listing, opening and deleting saved simulations. Imported player inventories remain in memory unless a future opt-in feature is approved.

### Local API and reliability

Expose catalog lookup, simulation, saved simulation CRUD and revision status through validated local endpoints. Keep ingestion an explicit developer command. Do not accept arbitrary SQL or game file paths from the browser. Use migration tests, foreign-key checks, transaction rollback tests and a documented backup/restore procedure. Keep database files and private exports out of version control.

### Acceptance

- A clean installation creates and migrates the database and loads a small fixture.
- Repeated ingestion of the same input is idempotent; failed ingestion leaves the previous revision usable.
- Saved calculations survive restart and retain their exact revision and trace.
- A new catalog revision does not silently change saved results.
- Deleting a saved simulation leaves catalog data intact.
- The app can simulate without saving a build, and unknown data remains visibly unknown.

## 18. Database contract

Use versioned SQL migrations and a repository layer. Use foreign keys, parameterized queries and transactions. The following relationships are the initial logical schema. Exact SQL types and indexes belong in migrations.

| Entity | Keys and relationships |
|---|---|
| data_revisions | Primary key revision_id; unique manifest hash; game build, tool revision and publication status |
| source_records | Revision foreign key; unique revision_id + source_id; record type and permitted source fields |
| weapons | Revision foreign key; unique revision_id + weapon_id; family and variant |
| weapon_levels | Weapon and revision foreign key; unique weapon + revision + level; baseline values |
| mods | Revision foreign key; unique revision + mod_id; slot and effect kind |
| mod_operations | Mod and revision foreign key; operation order, stat key, scope and condition |
| compatibility | Revision-scoped weapon and mod foreign keys; decision and evidence reference |
| stat_definitions | Revision-scoped stat key, unit, precision and display semantics |
| evidence | Revision-scoped evidence ID, source, review status and scope |
| saved_simulations | Primary key save_id; revision foreign key, engine version, configuration, scenario, result and trace snapshot |
| ingestion_runs | Run ID, input hash, status, diagnostics and resulting revision if successful |
| schema_migrations | Migration version and applied timestamp |

Use composite keys or equivalent constraints to prevent cross-revision references. Index active revision, weapon lookup and saved-simulation timestamps. Store structured traces and configuration as validated JSON; keep identifiers and relationships in columns. Unknown numeric values use NULL and reason codes. Keep result snapshots immutable; recalculation creates a new snapshot. Renaming or deleting a saved build must not alter catalog data.

## 19. Local API contract

| Method and path | Behavior |
|---|---|
| GET /api/weapons | Search and page through the active catalog |
| GET /api/weapons/:id | Return baseline, slots and compatibility for a specified revision |
| POST /api/simulate | Validate configuration and scenario; return calculation and trace |
| POST /api/simulations | Recalculate on the server and save a validated snapshot |
| GET /api/simulations | List saved snapshots |
| GET /api/simulations/:id | Open the stored snapshot and report revision status |
| PATCH /api/simulations/:id | Rename a saved snapshot without changing its calculation |
| DELETE /api/simulations/:id | Delete the selected snapshot |
| GET /api/revisions | List revisions, active status and coverage |

Validate inputs and return structured errors with a code and readable message. Bind to loopback by default, validate Host and Origin on requests, and protect state-changing endpoints with a local session token. Reject arbitrary SQL and filesystem paths. The browser processes inventory exports locally and sends only the explicitly selected configuration when saving a simulation.

## 20. Release and verification decisions

- Start with damage, capacity, AP cost, range and accuracy only where evidence supports their units and calculations. Show coverage per stat and family.
- Label synthetic, partial and reviewed data distinctly. A usable preview can ship before verified data coverage is complete.
- Use a configurable initial inventory size limit of 20 MiB. Validate shape, bound nesting and render imported text safely. Test limits with synthetic fixtures.
- Keep the simulator, inventory, saved builds and data status available as the primary navigation.
- New catalog revisions require explicit publication. Preserve previous revisions and indicate when a saved result uses older data. Recalculation requires an available compatible engine and catalog revision.
- Include migration rollback or recovery, ingestion idempotency, snapshot persistence, API validation and Windows startup in acceptance tests.
- Keep a short unresolved-data backlog with evidence needed and the next review point. Limit initial tool evaluation to one working session; proceed with labeled fixtures while evidence is pending.

The future implementation plan should deliver runnable increments with tests and recorded command results. Research and catalog expansion must not block independent application work.
