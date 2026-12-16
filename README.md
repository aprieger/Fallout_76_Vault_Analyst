# Vault Analyst v0.6.0 — Phase 7.3 continuation

> **Current checkpoint — MVP coverage expansion (December 2026).** User confirmed the prior MVP UI works on Windows. Informational grades: **53/61 original (21/27 identities, 40 distinct effects in graded rolls), 54/62 newer**, up from 44/61 and 45/62. Weapon Lab standard baseline support: **29/123 catalog identities, 61 exact weapon/level pairs**, up from 25 identities / 25 pairs. 70 traced pairs are not all executable. Real legal optima and certified grades remain zero; installed stats unknown. Historical certification outputs unchanged. No production activation or remote changes.


> **Prior checkpoint — informational weapon MVP (December 15, 2026; user-authorized strategy change).** The Weapons inventory page and new Weapon Lab now display provisional optimized-potential roll grades, modeled DPS ranges, candidate ordinary modifications, scenario selection and explicit confidence/limitations. Full certification is no longer a prerequisite for informational grades. Original cohort **44/61** estimated (17/27 identities, 37 effects represented); newer cohort **45/62** estimated. 0 certified optima and definitive grades; installed performance remains unknown. Native discovery remains 1,612 WEAP / 13,274 OMOD records; global obtainable denominator is not established. Previous 38/61 and 39/62 historical scoped results remain unchanged. The latest source is authoritative; earlier certification-first instructions and zero-provisional-grade statements below are historical. No production or disposal activation.

## Start using weapon grading now

Run `npm ci`, `npm run build`, `npm start`, then open http://127.0.0.1:4176/. Import an inventory (3.02 or 3.1) or visit Weapon Lab without importing. Click a weapon to inspect provisional optimized grade, DPS, candidate ordinary mods, assumptions and distinct installed/ certified fields. All data stays local. No native cache required for this bundled preview. See [current handoff](HANDOFF.md) for the grading methodology, scope and validation. The older development sections below are historical.


> **Prior Phase 7.3 — native optimizer integration (December 15, 2026):** Real native graphs now execute through the shared ordinary-mod optimizer without an inventory file. 10mm: 61 recipe-linked roots, 1,693,440 combinations represented by 1,386 arithmetic groups, 1,354,752 fully modeled for standard and Quad/Last Shot under declared hypotheses; Handmade L45: 58 roots, 493,920 combinations, 86,240 fully modeled. No reviewed legal optimum or definitive grade. Reviewed raw DPS optimum is now separate from benchmark availability. See HANDOFF.md and [independent calibration protocol](docs/WEAPON-CALIBRATION.md). Linux locked build and 465 tests pass; historical continuation JSON unchanged. Original cohort 38/61 scoped, 0/61 certified, 0/61 graded; newer cohort 39/62 scoped. No production activation or safety changes.

> **Prior Universal checkpoint — December 15, 2026:** [Universal weapon registry and reviewed optimized-potential bridge](docs/PHASE7.3-UNIVERSAL.md). Full pinned WEAP (1,612) and OMOD (13,274) discovery independent of inventory; dynamic exact-level reference and modifier queries; reusable ordinary-slot search and reviewed locked-roll optimization bridge. 456 tests pass (388 Node + 68 Python), exact historical Windows JSON parity; 38/61 original scoped, 39/62 general scoped, 0 definitive grades. Actual legal graph integration, obtainable catalog classification, real benchmark/holdout and Windows smoke validation remain open. No production activation or disposal changes.


> **Historical checkpoint — December 15, 2026:** Phase 7.3 continuation (38/61 original and 39/62 general scoped rolls; 0 definitive grades) passed Windows validation: 379 Node + 63 Python tests, clean locked install and build, 2.317-second acceptance run. Repository maintenance has now separated source, evidence, test fixtures and historical docs; the cleaned build passes the same 442 tests on Linux with TypeScript 5.9.3, and all three continuation outputs exactly match the supplied Windows JSON. See [repository cleanup](docs/REPOSITORY-CLEANUP.md) and [continuation report](docs/archive/PHASE7.3-CONTINUATION.md). The cleaned layout still needs a Windows smoke run. No change to grading, release, safety, or phase scope. Earlier checkpoint statements below are historical.

## Phase 7.3 — Specialized and unified checkpoint (December 14, 2026)

See [docs/archive/PHASE7.3-SPECIALIZED-CHECKPOINT.md](docs/archive/PHASE7.3-SPECIALIZED-CHECKPOINT.md). Current latest implementation: 16 further original identities traced, 12 with scoped reference candidates, 25 new scoped original complete-roll rows (35/61 combined, 36/62 general 3.1), both Polished rolls scoped. `npm run weapon:unified -- CACHE --acceptance ORIGINAL_EXPORT` reads the native cache once; `--general SUPPORTED_EXPORT` uses the same candidate engines without the original checksum. `npm run weapon:specialized -- CACHE --acceptance ORIGINAL_EXPORT` emits details. 421 Linux tests pass; unified 2.03 s locally; Windows validation pending. No definitive grades or approved claims (0/61, 0/41), target 55/61 unchanged. Existing reports byte-identical. Prioritize legality, exact mechanical review, first definitive model and independent benchmark, not indefinite sensitivity expansion. No Phase 7.4 or disposal change.


A local TypeScript library and CLI for importing Fallout 76 Invent-O-Matic-Extractor 3.02 JSON exports, matching equipment and effects, and producing deterministic, explainable evaluations. **Read-only, advisory, no game process interaction.** Phase 4 adds a local, advisory cleanup workflow. No real inventory scrap candidates can be produced by the production evaluator.

## Current development checkpoint

Start with [ROADMAP.md](ROADMAP.md), [HANDOFF.md](HANDOFF.md) and [PHASE7.3-TASKS.md](PHASE7.3-TASKS.md). Task-based sustained-DPS MVP: `npm run weapon:potential -- CACHE` compares two receivers and two magazines for two fixed 10mm rolls. Reference-only, not exhaustive legal potential or a grade. `tools/game-data/extract-targets.ps1` requests ten exact native links. Phase 7.3.9 adds `npm run weapon:grade -- CACHE ORIGINAL_EXPORT` for actual native metric comparisons and descriptive single-metric bands; 59/61 original rows have direct native field comparisons, 24 reference metric bands, 3 display-only capacity bands. Full owned grades 0/61, provisional 0/61, reviewed full reference grades 0. See [docs/archive/PHASE7.3.9.md](docs/archive/PHASE7.3.9.md). Optional `--private-detail` emits grouped roll details; keep private. Phase 7.3.8 resolves native legendary identities for all 44 effects/150 occurrences; isolated numeric evidence covers 142 occurrences and both Polished curves. `npm run weapon:effects -- CACHE [ORIGINAL_EXPORT]` reports native reference-only results. The optional export must be the original fixed cohort. Phase 7.3.7 base evaluator remains available via `npm run weapon:base -- CACHE [ORIGINAL_EXPORT]`. Production weapon grades remain 0/61; static attachment matches are not approved legal compatibility. See [docs/archive/PHASE7.3.8.md](docs/archive/PHASE7.3.8.md) and `evidence/phase7.3.8/`. Gameplay validation optional; no raw private caches distributed.

## Phase 7.1 foundation (historical development snapshot)

See [docs/archive/PHASE7.1.md](docs/archive/PHASE7.1.md) for the implementation and acceptance report, and [docs/archive/PHASE7.0.1.md](docs/archive/PHASE7.0.1.md) for the technical specification. Phase 7.1 adds optional unrated V2 intelligence, structured configuration observations, synthetic-tested scoring/mechanical infrastructure and pure versioned-run contracts. Existing Phase 6 application, CLI, protections and legacy recommendation policy are retained. No production mechanical ratings, SELL, SCRIP or scrap candidates are activated.

Run `npm run build`, `npm test`, or `npm run test:foundation` after installing locked dependencies. Data JSON files are pinned by `data/knowledge-release.json`; intentional future data updates must update the reviewed manifest. No automatic state migration is performed.

## Repository layout

- `src/`: TypeScript implementation; `src/catalog.ts` and `src/gear-data.ts` are generated during build.
- Root `.mjs` files: stable CLI entry points and JS orchestration. `web/`: UI and local server.
- `data/`: immutable/pinned knowledge data and releases. `evidence/`: retained native reference evidence and attestations. `test-fixtures/`: reproducible regression inputs and expected outputs.
- `tests/`: Node regression tests; `web/service.test.mjs` and Python tests under `tools/game-data/` remain colocated.
- `tools/`: acquisition, research, validation and packaging helpers. `docs/archive/`: historical specs and checkpoint reports (old output paths may refer to the backed-up project).
- `reports/`, `dist/`, `knowledge-cache/`, `private/`, `node_modules/`: local-only, excluded from source packages.

See [repository maintenance and migration](docs/REPOSITORY-CLEANUP.md). From a fresh extraction, run `npm ci`, `npm run build`, and `npm test` before launching. Keep your old cache and private state; do not extract the new source over an old working tree. For local reports use a directory under `reports/` (create it first). For a new source-only ZIP: `python tools/package-source.py ../Vault_Analyst_Source.zip`.

## Getting started

Node.js 22 LTS is recommended. No runtime dependencies. TypeScript is a development dependency locked to 5.9.3.

```bash
npm ci
npm run build
npm test
npm run coverage -- /path/to/private/itemsmod.ini
npm run evaluate -- /path/to/private/itemsmod.ini --archetype full-health-ranged --archetype low-health-ranged
```

On Windows use your local export path in quotes. The `evaluate` and `coverage` commands emit **aggregate diagnostics only**. Optional `--as-of 2026-12-07T20:00:00Z` fixes the evaluation timestamp; `--game-version VERSION` sets the target patch, and `--import-game-version VERSION` is an assertion by the caller about the export's patch (default unknown, not inferred). Only assert it if independently established. The old import CLI remains available:

```bash
npm run import -- /path/to/private/itemsmod.ini /path/to/private/inventory-preview.json
```

The import preview contains sensitive inventory and character data and must stay local. Keep the original export and personalized profiles outside the repository, or in the ignored `private/` folder. Do not upload them to GitHub. `coverage-report.json` and `evaluation-report.json` are aggregate-only reports, not raw exports.

## What was added

- Separate, source-stamped catalog identity and mechanic verification, with patch version, date, scope and freshness. 376 equipment records and 170 effect records, all original stable IDs preserved. Hazmat Suit and Garb of Mysteries are classified as protective apparel. Historical effect wording remains distinguishable from a current mechanic.
- Compatibility evaluation with `compatible`, `incompatible`, and `unknown`, plus a distinct catalog-domain status. Five scoped official broad weapon-eligibility rules, and conservative handling of named items, categories, weapon types and effect star slots.
- Eleven editable build archetypes; multiple active build profiles, per-character selection, explicit preferences and conditional effect/build observations.
- Source-specific community rating schema, validation, review state, tier conflict handling, numeric methodology and independent revision. **Approved community records are currently empty**; research leads are not consensus.
- Pure, versioned `createEvaluationEngine` and recommendation policy, no UI/database/AI dependence. Separate combat, build compatibility, trade, collectibility, utility, set/collection dimensions. Source evidence, reasons, warnings, compatibility, freshness, recommendation rule ID, profile/preference snapshots.
- Source-scoped dimension assessment infrastructure for approved, explicit methodologies. No real numeric assessment records are approved yet. Synthetic fixtures test positive and negative decisions.

## Library example

```js
import { readFileSync } from 'node:fs';
import { parseInventory } from './dist/importer.js';
import { catalog, legendary, sources, metadata } from './dist/catalog.js';
import { compatibility, archetypes, synergies, ratings, assessments, ruleset } from './dist/gear-data.js';
import { profileFromArchetype } from './dist/builds.js';
import { createEvaluationEngine, defaultUserPreferences } from './dist/evaluation.js';

const inventory = parseInventory(readFileSync('/private/itemsmod.ini', 'utf8'), catalog, 'local-import', legendary);
const engine = createEvaluationEngine({catalog, legendary, sources, metadata,
  compatibility, archetypes, synergies, ratings, assessments}, ruleset);
const profiles = ['full-health-ranged', 'low-health-ranged'].map(id =>
  profileFromArchetype(archetypes.records.find(a => a.id === id)));
const context = { evaluatedAt: '2026-12-07T20:00:00Z',
  gameVersion: metadata.gameVersion, importGameVersion: null };
const item = inventory.items.find(i => [4, 8].includes(i.stats.filterFlag));
if (item) {
  const result = engine.evaluateItem(item, profiles, defaultUserPreferences, context);
  // result contains private item information; inspect locally, do not commit.
  console.log(result.recommendation, result.recommendationReasons);
}
```

Use a unique stable profile ID per profile. `characterId: null` means all characters; a non-null `characterId` is the exact normalized character identifier in this local import. Profile IDs, protected import-scoped item IDs, and desired **canonical** item IDs are distinct. `collectionGoalsKnown: true` means the supplied desired item/family lists are complete for the stated collection objective, not that the game has no other collectible items.

For the CLI, `--profiles /private/profiles.json` takes an array of full `BuildProfile` records; alternatively repeat `--archetype ID`. `--preferences /private/preferences.json` accepts `{protectedItemIds: [], desiredItemIds: [], desiredSetFamilies: [], collectionGoalsKnown: false}`. For protected per-row IDs use the same import ID as the caller. The aggregate CLI uses `evaluation-` followed by the SHA-256 of the input bytes, and the normalized row ID appends its row index. This prevents a protection ID from silently carrying over to a changed export; the checksum and row IDs are never emitted by aggregate diagnostics. In the library, choose a unique import ID and never reuse it after an export changes. Phase 4 stores snapshot-scoped decisions; cross-snapshot reconciliation only proposes manual review candidates.

Available archetype IDs: `general-purpose`, `full-health-ranged`, `low-health-ranged`, `vats-critical`, `heavy-gunner`, `power-armor`, `melee`, `stealth`, `commando`, `rifleman`, `shotgun`.

## Data and evaluation semantics

`data/*.json` and `data/rulesets/*.json` are the source of truth; `src/catalog.ts`, `src/gear-data.ts`, and `dist/` are generated. Run `npm run build` after edits; it generates TypeScript, compiles, and runs semantic validation. Do not hand-edit generated files. Bump affected dataset revisions, pin those revisions in a new ruleset, update the generator to select it, and add tests. Keep old revisions if historical replay is required. The engine snapshots the validated data, returns the exact revisions and context, and has no internal clock or nondeterministic scoring.

**A match is not a mechanic certification.** A provisional identity, stale patch, unresolved effect, unknown compatibility, incomplete protection flags, low confidence or unresolved restriction moves the item toward REVIEW. A partially verified fact can be described without authorizing a complete score. The number 0 is reserved for a measured negative preference/goal result or an approved scale; missing evidence is `null`. The confidence value is a conservative evidence gate (0–1), not a calibrated probability. In particular, confidence zero means insufficient complete evidence for a decision.

Build fit is a limited equal-weight explicit category/tag/requested-effect preference metric, not a DPS or complete build optimizer. Health, VATS, stealth, damage type and other priorities may have qualitative conditional observations; receiver/fire mode is not inferred. Trade is desirability, not a price. Collection membership is explicit goal matching, not a verified armor set activation calculation. Exact-roll assessments also require matching level, known broad configuration and ruleset; a production assessment methodology must document any additional assumptions about mods, condition, target, game mode or other variables before approval. No such production methodology is approved in this release.

Production `recommend()` and `evaluateItem()` never emit `SCRAP_CANDIDATE`. The separately named `evaluateSyntheticPolicy()` exists only to test all-low fixture policy and requires a synthetic ruleset. Never use it with real items. There is no action execution, game memory access or mod-learning guarantee.

See `docs/archive/DEVELOPMENT-REPORT.md`, `SOURCE-VERIFICATION.md`, `docs/archive/INTEGRATE.md` and `data/rulesets/CHANGELOG.md` for results, decisions, remaining work and the manual GitHub workflow.

## Phase 4: local optimization

Run `npm run optimize -- <export.ini> <state.private.json> <command> [request.private.json]`. Use a separate state file for each distinct export; create its parent directory first. State files, detailed requests and exports are private and must not be committed. A report is aggregate by default. Set `detailed: true` only when you intend to see or export private item details. See [docs/archive/PHASE4.md](docs/archive/PHASE4.md) for the complete request schema, examples, policy, lifecycle, persistence, reporting, versioning and limitations.

```bash
npm run optimize -- /path/to/itemsmod.ini /path/to/workflow.private.json report
node validate-optimization.mjs /path/to/itemsmod.ini
```

Validation above is tailored to the representative 1,095-record export. It never modifies it and prints only aggregate results. The existing evaluator continues to produce no real scrap candidates. General-review checklist confirmations are organizational only, never disposal eligibility. See the Phase 4 development report and integration instructions.

## Phase 5 — governed community knowledge

See [docs/archive/PHASE5.md](docs/archive/PHASE5.md) for event schemas, moderation, source quality, publication, aggregation, shared builds and PowerShell examples. Phase 5 is a local single-writer foundation, not an authenticated public community service. No new ratings, market observations or numeric assessments are asserted as real. Evaluation remains unchanged unless a community store is explicitly supplied. Production scrap stays disabled.

```powershell
npm run community -- --help
npm run community -- community.private.json batch data/community-source-seed.json
npm run community -- community.private.json coverage 2026-12-07
node validate-community.mjs
npm run evaluate -- "C:\private\itemsmod.ini" --community-store community.private.json --platform PC --as-of 2026-12-07T20:00:00Z
node compare-community.mjs "C:\private\itemsmod.ini" community.private.json 2026-12-07T20:00:00Z
```

The seed is an optional reviewed source reference, not a set of approved game claims. Do not re-import it into the same store. Keep all local stores, backups, request files, and inventory exports private. Generate aggregate regression and synthetic validation outputs locally under `reports/`; old outputs remain in the backed-up checkpoint.

## Phase 6 graphical application (0.6.0)

See [docs/archive/PHASE6.md](docs/archive/PHASE6.md) for Windows startup, user guide, architecture, validation, and outstanding limitations. Run `npm ci`, `npm run build`, `npm test`, then `npm start` and open http://127.0.0.1:4176/. This is a partial local MVP, not a public deployment.

### Phase 7.2 knowledge foundation

See [docs/archive/PHASE7.2.md](docs/archive/PHASE7.2.md) for release status, review contract, Windows commands and outstanding live-patch evidence gate. After building, `npm run test:knowledge` runs synthetic knowledge tests; `npm run knowledge:release -- status` describes the checked-in release; `npm run knowledge:gaps -- --input PATH --aggregate` reports research priorities without imported item identities. Explicit private release publication and rollback are documented separately. Pending claims do not change legacy evaluations or enable production scoring.

## Phase 7.3 weapon evaluation preview

See [PHASE7.3.md](PHASE7.3.md) for implementation, Windows verification and outstanding acceptance gates. `npm run test:weapons` exercises synthetic reviewed-reference models. `npm run weapon:coverage -- "C:\private\itemsmod.ini"` reports actual aggregate coverage; add `--gaps` for detailed canonical research questions (not private rows). Production weapon grading remains disabled pending verified game knowledge and benchmark calibration. Existing actions and protections are unchanged.

### Phase 7.3.2 observational weapon evidence

Run `npm run weapon:observe -- FILE` for aggregate displayed statistics, parsed advertised legendary parameters and narrow hypothetical conditional examples. This output is not production scoring, clean base stats, or verified DPS. See `docs/archive/PHASE7.3.2.md`. Treat inventory-specific aggregate output as private if sharing externally.

### Phase 7.3.3 experimental game data acquisition

`npm run game:data -- --help` exposes the optional Python 3.10+ static-file acquisition CLI. See [local extraction workflow](tools/game-data/README.md) and [Phase 7.3.3 report](docs/archive/PHASE7.3.3.md). Raw data stays in ignored `knowledge-cache/`. Neither extraction nor external CSV import grants mechanical approval or changes active scoring.

### Phase 7.3.4 curve linkage

See [curve normalization](tools/game-data/CURVES.md). The supplied archive contains the native record-limit fix and curve module. Run `py -3 -m unittest discover -s tools/game-data -v` on Windows (20 tests at this checkpoint). Python remains optional for the TypeScript runtime.


### Phase 7.3.4 — local mechanical reference

`npm run weapon:reference -- "C:\path\knowledge-cache" "C:\path\itemsmod.ini"` uses the existing pinned seven ESM snapshots and curve ZIP (optional inventory). Emits a 10mm/Quad static reference calculation and grouped card cross-check; no game changes, no publication, no grade. See [docs/archive/PHASE7.3.4.md](docs/archive/PHASE7.3.4.md) and [ROADMAP.md](ROADMAP.md). Keep caches and inventory private; source deliverables do not redistribute them.

### Phase 7.3.5

`npm run weapon:reference -- CACHE [INVENTORY]` now emits a targeted pistol damage-mod trace, scoped archive attestation and observed-damage sensitivity. All reference results remain nonproduction. See PHASE7.3.5.md.

### Phase 7.3.6 ESM-first checkpoint

See [remaining plan](docs/archive/PHASE7.3-REMAINING.md) and [implementation report](docs/archive/PHASE7.3.6.md). Existing `npm run weapon:reference -- CACHE [ORIGINAL_INVENTORY]` now includes six native default pistol references and conditional Quad projections. Only the 10mm has a candidate cycle DPS calculation. Candidate endpoints and pending claims are not grades. Validate inactive candidate with `npm run knowledge:release -- validate --data-dir data/release-candidates/7.3.6-esm-first --as-of 2026-12-13T03:43:00Z`. Exporter 3.1 observations are separate; production importer remains pinned to 3.02. No further gameplay is mandatory for theoretical scoring.

## Latest checkpoint — sustained DPS and complete locked-roll scenarios (December 14, 2026)

See [docs/archive/PHASE7.3-SUSTAINED-CHECKPOINT.md](docs/archive/PHASE7.3-SUSTAINED-CHECKPOINT.md) for updated master checklist, full methodology, source corroboration, numbers, blockers and Windows reproduction. User-approved primary metric is optimized legal ordinary-mod potential with existing legendary roll locked, sustained DPS at 100%; installed configuration is optional and separate. `npm run weapon:sustained -- CACHE ORIGINAL_EXPORT` scans 19 receiver and 8 magazine roots, calculates 24 isolated-reference and 36 complete-roll scenario candidates for the 10mm, with proposed local ceiling grades only. Native NPE loadout corroborates Fast Trigger and Reload co-occurrence. Two original rows have scoped locked-roll calculations (Executioner's/Vital and Quad/Last Shot); neither is a definitive or provisional full grade. Current acceptance: **0/61 definitive optimized, 0/61 provisional full, 0 reviewed reference; target >=55/61 unchanged.** 27/27 curve inputs, all 20 targeted records acquired, no outstanding identified FormIDs. Build with bundled locked TS 5.9.3 passed; Node 338/338, Python 52/52. Original grade report byte-identical; Windows clean install/<=5s acceptance still outstanding. No change to active knowledge release, approval, safety or state. No Phase 7.4.

### 2026-12-14 — Phase 7.3 expanded candidate checkpoint

See [docs/archive/PHASE7.3-EXPANDED-CHECKPOINT.md](docs/archive/PHASE7.3-EXPANDED-CHECKPOINT.md) for implementation, evidence, reproducible commands, results and master checklist. `npm run weapon:expanded -- CACHE --acceptance ORIGINAL_EXPORT` evaluates the pinned cohort; `--general SUPPORTED_EXPORT` is the new candidate-only arbitrary supported-schema mode. Standalone `CACHE` produces reference comparisons. 105 scoped 10mm pairs per hypothesis; six pistol sensitivities; 398 Linux tests pass; old report unchanged. 2/61 scoped owned candidates, 0/61 definitive grades; independent calibration and complete legality/timing outstanding. Current increment Windows rerun pending. No production activation, no disposal changes, no Phase 7.4.

### Phase 7.3 — Ballistic checkpoint (2026-12-14)

See [docs/archive/PHASE7.3-BALLISTIC-CHECKPOINT.md](docs/archive/PHASE7.3-BALLISTIC-CHECKPOINT.md) for implementation, exact assumptions, coverage, tests, and Windows commands. Six additional ballistic primary-channel references and 3.1 observed-schema import support; 8 new scoped complete-roll rows plus 2 previous pistol rows, 0/61 definitive. 408/408 tests pass locally. Windows validation pending; no production grading promotion or Phase 7.4.

## Phase 7.3 — mechanical certification checkpoint

See [docs/archive/PHASE7.3-CERTIFICATION-CHECKPOINT.md](docs/archive/PHASE7.3-CERTIFICATION-CHECKPOINT.md). Targeted 10mm attachment audit (70 roots, 111 requested created-object IDs), five exact missing native dependencies, and independent factorial stacking review (6,104 calculations). 434 Linux tests pass; prior unified and legacy reports unchanged. Actual COBJ acquisition and reviewed role benchmark pending; original coverage 35/61 scoped, 0/61 definitive (target 55/61). Future weapon optimizer unchanged. No Phase 7.4 or disposal policy change.
