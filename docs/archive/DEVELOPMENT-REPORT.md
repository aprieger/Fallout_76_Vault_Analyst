# Phase 4 development report — v0.4.0

> **Latest checkpoint — December 15, 2026:** See [PHASE7.3-CONTINUATION.md](PHASE7.3-CONTINUATION.md). Acquired evidence integrated, 58/61 local 10mm roots decoded, 38/61 original and 39/62 general scoped rolls, 442 automated tests passed on Linux; 0 definitive grades. Prior Certification Windows validation passed; this increment still needs locked Windows validation. Earlier progress statements below are historical. Phase 7.3 remains open.

## Future development — interactive weapon detail and profile-based optimization (deferred)

See [FUTURE-WEAPON-OPTIMIZER.md](../../FUTURE-WEAPON-OPTIMIZER.md) for the user-requested clickable weapon detail view, transparent DPS/modifier breakdown, **Maximize DPS** ordinary-mod recommendation with the existing legendary roll locked, and later sustained/burst/VATS/AP optimization profiles. Proposed placement: Phase 7.6 Integration or a subsequent UX milestone; do not change the approved milestone sequence, current Phase 7.3 work or its >=55/61 definitive-grade gate. No implementation or scoring/policy changes in this documentation update.


## Phase 7.3 — Specialized and unified checkpoint (December 14, 2026)

See [PHASE7.3-SPECIALIZED-CHECKPOINT.md](PHASE7.3-SPECIALIZED-CHECKPOINT.md). Current latest implementation: 16 further original identities traced, 12 with scoped reference candidates, 25 new scoped original complete-roll rows (35/61 combined, 36/62 general 3.1), both Polished rolls scoped. `npm run weapon:unified -- CACHE --acceptance ORIGINAL_EXPORT` reads the native cache once; `--general SUPPORTED_EXPORT` uses the same candidate engines without the original checksum. `npm run weapon:specialized -- CACHE --acceptance ORIGINAL_EXPORT` emits details. 421 Linux tests pass; unified 2.03 s locally; Windows validation pending. No definitive grades or approved claims (0/61, 0/41), target 55/61 unchanged. Existing reports byte-identical. Prioritize legality, exact mechanical review, first definitive model and independent benchmark, not indefinite sensitivity expansion. No Phase 7.4 or disposal change.


Status: implemented and locally tested CLI/library workflow, pending user integration/acceptance. No Phase 5 work. No production gameplay actions or scrap candidates. Canonical catalog and ruleset unchanged.

## Baseline and regression

Inspected uploaded main ZIP (Phase 3 v0.3.0) and remote main tree via read-only GitHub access. Feature branches canonical-game-knowledge and gear-intelligence-evaluation were listed. GitHub branch creation for feature/inventory-optimization returned HTTP 403; nothing pushed, no PR or merge. Local ZIP is the deliverable. npm ci --offline failed because TypeScript 5.9.3 was not cached; global TypeScript 5.8.3 / Node 22.16.0 used. Original build, semantic validation and 64 tests passed. Updated build and 85 tests passed (21 new). Re-run with locked dependencies locally.

| Metric | Phase 3 | Phase 4 |
|---|---:|---:|
| Import records | 1095 | 1095 |
| Total quantities | 1679 | 1679 |
| Equipment matched | 246/246 | 246/246 |
| Effects matched | 541/541 | 541/541 |
| Ambiguous matches | 0 | 0 |
| Missing declared slots | 0 | 0 |
| Automated REVIEW | 245 | 245 |
| Automated PROTECTED | 1 | 1 |
| Automated KEEP/TRADE/SCRAP | 0/0/0 | 0/0/0 |
| Numeric scores (two profiles) | 0 | 0 |
| Unknown scores (two profiles) | 1722 | 1722 |
| Unknown compatibility checks | 541 | 541 |

See coverage-report.json, evaluation-report.json and cleanup-validation-report.json. All are aggregate only. The cleanup validation script exercised four items in a general-review checklist: one simulated user-completed, one reviewed, one blocked after user protection, one skipped. Three were marked reviewed in user state; one temporary KEEP override and one additional protection yielded effective KEEP 1, REVIEW 243, PROTECTED 2. Automated counts remained unchanged. Local state round trip and original export checksum checks passed. The test did not modify the inventory or perform an in-game action. Temporary state was deleted. Synthetic policy tests demonstrate the isolated eligible scrap lifecycle and rejection after protection/evidence changes; this harness is not a production feature.

## Work package assessment

A: baseline and remote inspection completed; branch write blocked. B/C/D: typed queue references, filters/sorts, independent user controls, notes/history and bulk partial-success/preview. E: real review lifecycle plus isolated synthetic scrap harness. F: aggregate JSON/Markdown and explicitly detailed outputs; no CSV. G: snapshot hash + row index, conservative candidate-only comparison; no automatic cross-snapshot transfer. H: local JSON schema validation, lock, atomic replace, CLI; no UI. I: conditional armor warning, explicit user patch attribution, exporter version distinction, unknown-compatibility reasons and evidence exclusions. Exporter-supplied game patch field is not part of the supported 3.02 schema. J: 21 added tests, baseline 64 retained. K: representative inventory regression passed.

## Decisions and limitations

- Bulk operations use deterministic partial success, duplicate IDs deduplicated; per-item statuses available in explicit detailed results. Invalid action rejects entire request before mutation.
- State scoped to exact export bytes, not assumed owned-instance identity. Identical byte reimports are idempotent; changed export needs separate state file. Historical state is kept locally, no snapshot database or automatic migration.
- Trade hold, favorite, collection and protection all act as preservation controls. Overrides allowed KEEP, TRADE, REVIEW only; protected rows cannot receive non-null overrides. Existing overrides can remain stored but masked by protection. Disposal intent is only a flag, never an eligibility signal.
- Review checklist completion is a user-reported organizational milestone, not proof of disposal or independent verification. Production scrap checklist creation and overrides are rejected. Synthetic harness is isolated, in-memory, not persisted and not exposed by CLI.
- Checklist evaluation fingerprint omits wall-clock evaluation timestamp itself but includes evaluation evidence, versions, context, item and controls. Changed evidence blocks; same revision can be explicitly revalidated. Revision changes require a new checklist. Read-only reports display current revalidation status but do not write it; mutating commands persist it. No automatic stale detection without reopening an export. No time-based certainty beyond Phase 3 knowledge freshness.
- State validation checks schema/shape and scoped IDs; local JSON is not authenticated or tamper-proof. Lock serializes writers; after process crash stale locks may need manual removal after confirming no writer. Atomic rename tested here on Linux, not on Windows. A private file can be deleted manually; no account/authorization system. State stores sensitive evidence signatures and history, not encrypted. Back up privately.
- Detailed exports require opt-in; default report redacts snapshot hash, names and IDs. Aggregate counts may still reveal broad inventory characteristics. Weight values are imported per-unit values times quantities, not guaranteed freed weight; unknown values excluded from subtotal and counted separately. No CSV, so no CSV formula injection surface added.
- Current patch mechanics, community rating calibration, approved assessments and import game patch remain unverified. All real dimensions unknown. No knowledge facts fabricated. No real scrap eligibility enabled.
- Browser/desktop UI, authentication, account data management, full import history, confirmed snapshots, CSV import/export, persistent evaluation history database, reliable owned-instance reconciliation, search/pagination/accessibility and original MVP requirements remain outstanding. Phase 4 final acceptance requires local user validation with locked dependencies and review of workflow fit. No claim that every original spec requirement is complete.

See PHASE4.md, INTEGRATE.md, CHANGED-FILES.md and historical Phase 3 report below.

---
# Phase 3 development report — v0.3.0

**Status:** implemented and locally tested provisional framework; not production-ready gear ratings, not a complete Phase 3 data-verification sign-off. No Phase 4 work. Target catalog `0.3.0-seed.1`, mechanics `0.3.0-mechanics.1`, ruleset `0.3.0-provisional.1`.

## Repository baseline and blockers

- GitHub `main` inspected at `c00db36053767d6b95d1b2fab3d1076888e9addc`. Phase 2 v0.2.0 is already integrated; its `feature/canonical-game-knowledge` branch remains available. Private previews were absent from the inspected recursive tree. No history rewrite or remote changes.
- Reconstructed the executable Phase 2 baseline from repository source retrieved via the GitHub connection, verifying the source/JSON/test hashes. The old downloadable ZIP could not be materialized in this environment. Original 15 tests were run before Phase 3 and passed. Both original test files remain byte-for-byte unchanged.
- GitHub branch creation for `feature/gear-intelligence-evaluation` returned HTTP 403. Direct git and npm network access were blocked by DNS. `npm ci --offline` failed because the pinned TypeScript 5.9.3 was not cached; regular `npm ci` failed with EAI_AGAIN. The delivered lockfile retains 5.9.3. Builds and tests here actually used Node 22.16.0 and global TypeScript 5.8.3. Re-run the locked build locally before pushing.

## Delivered and tested

| Area | Result |
|---|---|
| Canonical records | 376 equipment, 170 effect records; no stable ID removed |
| Verified game release | 1.7.28.12, World Pets, December 1, 2026; not complete mechanics verification |
| Verification | 6 equipment and 12 effect records have partial current mechanics facts; no complete real-record mechanics verification |
| Source reviews | 15 source records; reviewed authority, methodology, recency, reuse constraints and notes |
| Compatibility | 5 current broad eligibility rules, explicit unknown/deny/allow and named-item constraints |
| Builds | 11 templates, multiple profiles, preference-fit and conditional synergy observations |
| Community ratings | Validated independent data/model; 0 approved real ratings |
| Assessments | Independent dimension schema and aggregation; 0 approved real assessments |
| Evaluation | Pure deterministic TypeScript API, six dimensions, separate recommendation policy |
| Safety | Production scrap disabled unconditionally; synthetic policy tests only |
| Automated checks | 64 passed, 0 failed (15 preserved + 49 new) |
| Diagnostics | Aggregate coverage and evaluation reports included |

`npm run build` passed, including semantic validation. `npm test` passed all 64 cases. Coverage and evaluation commands executed against the supplied local export. Synthetic fixtures cover category and slot compatibility, named-item rules, low confidence, missing/ambiguous item or effect, one through four stars, stale data, invalid data, ratings scope/methodology/conflict, independent assessments, build differences, profile snapshots, determinism, source evidence, collection goals, all major scrap gates and positive KEEP/TRADE/PROTECTED/REVIEW decisions. The synthetic scrap pathway has a positive test and hard blockers; production path tested to reject it. Synthetic fixture values are not actual game assessments. No independent external manually verified golden inventory yet.

## Actual aggregate results

| Metric | Phase 2 | Phase 3 |
|---|---:|---:|
| Imported rows | 1,095 | 1,095 |
| Total quantity | 1,679 | 1,679 |
| Equipment candidates matched | 245/246 | 246/246 |
| Equipment match rate | 99.59% | 100% |
| Legendary entries matched | 539/541 | 541/541 |
| Legendary match rate | 99.63% | 100% |

Both known Phase 2 matching gaps addressed: Hazmat Suit and two Diver's descriptions. Garb of Mysteries also separated from ordinary combat armor. The category split now includes 105 regular armor, 67 PA, 61 weapons, 5 underarmor, 6 chassis, 2 protective apparel. Matching is in-sample coverage, not independently verified correctness.

The report evaluates all 246 equipment records with two example profiles (full-health and low-health ranged), unknown import patch and no personalized preservation goals. Actual results: REVIEW 245, PROTECTED 1, KEEP 0, TRADE 0, SCRAP_CANDIDATE 0. All 541 effect compatibility findings are unknown because the applicable current rules have not been verified for these particular effects and gear. All 1,722 dimension/profile scores are null. All 246 excluded from scrap. See `coverage-report.json` and `evaluation-report.json`. The raw export, private previews, character names and row identifiers are not included in this delivery.

## Design choices and residual risks

- No opaque total score. Numeric scoring only for fully verified applicable identity/mechanics and approved methodologies; explicit preferences/goal membership use documented binary checks. Recommendation confidence is a conservative gate, not a probability or measured combat score. Policy thresholds 75 KEEP/TRADE, 50 preservation and 25 low-score ceiling, 0.8 confidence, 90-day freshness are application policy proposals, not empirically calibrated facts. Synthetic test only for scrap.
- Complete mechanics and restrictions are not asserted for any actual item. Compatibility of a broad category is not proof of an item's unique restrictions. Historical card descriptions remain matchable but may prevent current recommendations. Original provisional mechanical text/parameters are retained as provisional references where not superseded; always consult stamps before using them.
- Receiver mods, perk interactions, full build effects, weapon DPS, armor set activation, trade markets, collectible rarity, and real mod-learning eligibility need verified data and methodology. The export's patch is not known. No universal tier conversions or speculative demand scores. Named item restrictions and new weapon elemental mod slots still need review.
- No approved real community ratings were seeded because current-patch, category/build scope, transparent methodology and reuse evidence have not all been established. Empty data is explicit and independently versioned. The system supports attributed source-specific tiers and scores but cannot yet provide genuine community rankings. Independent source review/permission or original data collection is required.
- Item identity remains import-scoped; no cross-export ownership reconciliation, persistent history, UI, API, database, bulk operations or live game integration. Audit snapshots retain revisions and selected preferences; retaining older datasets across releases is a repository maintenance responsibility, not automatic storage.
- Original Phase 2 behavior remains compatible for supported exports except deliberate protective-apparel categorization and new match observations. No game or item modification occurs.

## Phase 3 exit criterion

Transparent repeatable evaluations and safety scaffolding are working, with positive verified-*synthetic* decisions. The practical real-data rating objective is **not complete**: more patch verification, scoped and approved community ratings, numerical assessment methodology, and independent golden examples are needed before meaningful real inventory ratings can be trusted. Continue that work inside Phase 3. Do not start Phase 4.

## Phase 5 development — v0.5.0

Baseline GitHub main `24171dc1989cd36fbc34faf42baa816a808e9b1b` (Phase 4 merge), identical uploaded archive revision. Phase 5 adds local governed community events, review, publication, rating/trade aggregation, build exchange and opt-in evidence projection. See PHASE5.md for detailed implemented/deferred scope and policies. No public service/authentication. No real new game claims or numeric scores. Linux baseline build and 85 tests passed; final build and 143 tests passed (0 failed/skipped/cancelled); TypeScript 5.8.3 globally available, locked 5.9.3 npm ci unavailable due to registry DNS and missing offline cache. Windows/Linux matrix added, Windows not run locally. Aggregate real-inventory results in reports and root reports; input checksum unchanged, 9 optimization checks true. Real source registry initialized with one official source, no approved claims. Full Phase 5 acceptance remains partial (local foundation, limited catalog/rules projection, no deployed platform).

## Phase 6

See [PHASE6.md](PHASE6.md) for actual implementation scope, test results, architectural decisions and blockers. Aggregate regression outputs are in `reports/phase6/`. Earlier sections remain historical Phase 5 records.

## Phase 7.3 engineering preview

See [PHASE7.3.md](../../PHASE7.3.md) and `reports/phase7.3/` for the exact baseline, implementation, 270 passing tests, actual inventory coverage and remaining release blockers. This is a partial evidence-gated preview, not production scoring approval.

## Current checkpoint — 2026-12-12, Phase 7.3.4 handoff

See [HANDOFF.md](../../HANDOFF.md) and [ROADMAP.md](../../ROADMAP.md) for the current authoritative execution status. The supplied main(6) archive includes both acquisition hotfixes and the curve normalizer. Revalidated Linux build, 290 Node and 20 Python tests, actual seven snapshots, curve linkage and byte-identical legacy evaluation. 0/61 production weapon grades. Active knowledge unchanged; full external source audit, exact patch/override review, real mechanical vertical slice and Windows acceptance remain outstanding. No GitHub updates performed. Historical sections above remain unchanged.


# Phase 7.3.4 — actual 10mm/Quad reference calculation

See [PHASE7.3.4.md](PHASE7.3.4.md) for the complete incremental report, pinned source trace, results, regression logs, blockers and Windows reproduction. One actual static reference comparison (12→48 rounds, candidate cycle 195.49→284.16); 0/61 definitive grades and 0 provisional ranges unchanged, 295 Node/24 Python tests passed locally. No production scoring activation, new state schema or Phase 7.4 work.


## Phase 7.3.5

See [PHASE7.3.5.md](PHASE7.3.5.md) for the actual validation increment, evidence, tests and outstanding grade gate.

## Phase 7.3.6

See [PHASE7.3.6.md](PHASE7.3.6.md) and [PHASE7.3-REMAINING.md](PHASE7.3-REMAINING.md). ESM-first implementation, 327 passing tests, 0/61 definitive grades; active release unchanged.


## Phase 7.3.7

See [PHASE7.3.7.md](PHASE7.3.7.md). Functional partial generalized native reference evaluation for all 27 original weapon types; 23 exact curve-bearing types (53 rows), six primary ballistic arithmetic references (11 rows), prior six pistol results unchanged. 21 native pending values reproduced; zero approved and zero new pending. 0/61 definitive and 0/61 provisional owned grades, zero reviewed reference grades. 310 Node + 31 Python passed locally, fixed-time legacy/coverage byte-identical. Source/patch/criteria/benchmark and owned configuration gates remain. No Phase 7.4.

## Phase 7.3.8

See [PHASE7.3.8.md](PHASE7.3.8.md). 44/44 effects, 150/150 occurrences native identity, 142 isolated numeric occurrences, 38 field projections and 2/2 Polished curves. 143 stricter static matches are not verified legal compatibility (0/150). 21 exact claim reproductions + seven additional parameter checks, 41 pending unchanged, zero approved/new pending. 323 Node +36 Python passed, fixed-time regression identical. Zero definitive/provisional owned grades and reviewed reference grades. No Phase 7.4 or disposal changes.


## Phase 7.3.9

See [PHASE7.3.9.md](PHASE7.3.9.md). Exact reviewed-owned configuration bridge and actual inventory comparison command delivered: 24 descriptive reference metric bands, 3 display-only capacity bands, direct native comparisons for 59/61. Full definitive/provisional owned grades remain 0/61, reviewed full references 0; 41 pending claims unchanged. 331 Node + 36 Python passing; fixed-cohort legacy/coverage and release status byte-identical, 3.23s Linux combined run. No production scoring/disposal activation or Phase 7.4.

## Phase 7.3 task-based completion

See [PHASE7.3-TASKS.md](../../PHASE7.3-TASKS.md): actual native 10mm sustained-DPS comparison, ten targeted missing records, Windows 7.3.9 baseline confirmed, 334 Node +38 Python locally passed; original grading output identical. No approved grades, no new phase, no production policy change.


**Targeted evidence checkpoint:** First ten records returned with matching master hash and version; four further exact dependencies identified. See PHASE7.3-TASKS.md and evidence/phase7-tasks/targeted-evidence.json. No new phase or grade publication.

## Targeted evidence return — second batch complete

All four requested records returned with matching master hash/version and validated snapshot checksum `2894104fcdfc1ca0e1ea4ea5af192f827fd0747d718ab3268111be9f40b97bd6`. Ghost duration GLOB 006C1FA6 = 2 seconds. The three pinned PROJ DNAM records have explosion flags set and link to EXPL 000FD3AA (missile), 00118615 (Broadsider), 0006B8E6 (grenade launcher). Run `python tools/game-data/reference_targets.py CACHE FIRST_JSON --followup SECOND_JSON` to regenerate `evidence/phase7-tasks/targeted-followup-evidence.json`. Next exact request: `--records EXPL:0006B8E6 EXPL:000FD3AA EXPL:00118615` with existing extract-targeted CLI. Three explosion payloads still unknown, including possible downstream curves and named/alternate overrides; no total damage inferred. Python 43/43 passed, two new tests; Node unchanged and not rerun. No grade, production, phase, or acceptance change.


## Targeted evidence return — third batch complete

All three EXPL records returned on Windows with the original master hash and version 1.7.28.16; checksum `9fc0c8fe8e5707fdc704e90a29b2d46343cfebf2822271a9306bd1703f9ae1af`. Cumulative acquisition 17/17 previously requested. Using the pinned EXPL DATA schema (xEdit commit 063dd7521543617a84bfb998fe2664d6ed3aa59a), the decoder resolves linked CURV records and exact points from the already pinned archive: Auto Grenade Launcher L50 244 (0080F215), Missile Launcher L50 968 (0080F238), Broadsider L45 688 (0080F231). Static damage fields 0, 0, 1 respectively are retained separately, never added to the curve. Inner/outer radius fields 250/500, 250/500, 75/125 respectively; base weapon damage multiplier field 0 in all three, not interpreted as zero total attack damage. No total attack damage or DPS asserted. Three weapon types / seven original rows have selected-template payload curve inputs; distinct from full grades. Combined WEAP-local or selected-template explosion exact curve coverage is 26/27 types and 60/61 original rows (previously 23/27 and 53/61), not full mechanical evaluation.

Bunker Buster's named template has OMOD 00188C91 property 80 SET to PROJ 0006FEB0, not the default ammo projectile. Its exact actor-value links include AVIF 00919EE2 (custom mod 00471880) and 00097341 (legendary OMOD 005281B4). No missile curve assigned to Bunker Buster. Next exact extraction: `--records AVIF:00097341 AVIF:00919EE2 PROJ:0006FEB0`. Do not extract the same 17 again. The new projectile may expose a different EXPL link; no guessed ID. These new dependencies are needed only for the named template, not the three completed standard payload links.

Reproduce with `python tools/game-data/reference_targets.py CACHE FIRST_JSON --followup SECOND_JSON --explosions THIRD_JSON`. The output is `evidence/phase7-tasks/targeted-explosion-evidence.json`. This validates all three batch checksums and original native snapshots/curve archive, records raw fields and exact curve provenance, and traces template overrides. 46/46 Python tests passed, including three new synthetic tests. Node/TypeScript unchanged and not retested. No approved claims, grades, production activation, disposal policy changes, or new phase. Full attack/falloff, timing, legendary interactions, optimization and benchmark review remain outstanding. Continue first sustained-DPS grade independently of the named launcher dependency.


# Phase 7.3 task checkpoint — fourth targeted batch complete

All 20 requested records across four batches are acquired. Fourth batch snapshot checksum `60991b2f642981c655de4d3fd615c4c3c15a528cd95bf79d14edb577bb64d6bc`, client 1.7.28.16, same pinned master. The decoder validates each batch and existing native snapshot/curve archive, follows Bunker Buster's selected seeking projectile 0006FEB0 to EXPL 000FD3AA and CURV 0080F238 at level 50 = 968. This establishes selected-template explosion curve inputs for all four launcher types / eight original inventory rows. Combined with the prior 23 WEAP-local references / 53 rows, coverage is 27/27 types and 61/61 rows. These are exact numerical damage curve inputs, not complete attack damage, sustained DPS or grades. The named template has OMOD 00471880 actor-value operand 1 to AVIF 00919EE2 (ConvertExplosiveRadiusToDamage) and OMOD 005281B4 operand 50 to AVIF 00097341 (ArmorPenetration). AVIF maximum fields are 1 and 90 respectively; do not infer effective runtime cap, stacking or conversion formula from metadata. Raw static damage, intrinsic mechanics and all existing template blockers remain separate. No outstanding targeted FormIDs in this dependency trace. No new extraction requested.

Reproduce: `python tools/game-data/reference_targets.py CACHE FIRST_JSON --followup SECOND_JSON --explosions THIRD_JSON --named FOURTH_JSON`. Derived output: `evidence/phase7-tasks/targeted-named-evidence.json`. Three new Python tests, 49/49 passed; previous three-batch report regenerated byte-for-byte identical. Node/TypeScript unchanged and not retested. Raw game snapshots and private inventory excluded from source archive; retain original cache and four uploaded JSON batches locally. No approved claims, definitive potential/installed grades or production changes. The next task is completing the first sustained-DPS theoretical grade and supported legal optimization, including timing, damage-stage interpretation, scenario and benchmark review. No Phase 7.4.

## Latest checkpoint — sustained DPS and complete locked-roll scenarios (December 14, 2026)

See [PHASE7.3-SUSTAINED-CHECKPOINT.md](PHASE7.3-SUSTAINED-CHECKPOINT.md) for updated master checklist, full methodology, source corroboration, numbers, blockers and Windows reproduction. User-approved primary metric is optimized legal ordinary-mod potential with existing legendary roll locked, sustained DPS at 100%; installed configuration is optional and separate. `npm run weapon:sustained -- CACHE ORIGINAL_EXPORT` scans 19 receiver and 8 magazine roots, calculates 24 isolated-reference and 36 complete-roll scenario candidates for the 10mm, with proposed local ceiling grades only. Native NPE loadout corroborates Fast Trigger and Reload co-occurrence. Two original rows have scoped locked-roll calculations (Executioner's/Vital and Quad/Last Shot); neither is a definitive or provisional full grade. Current acceptance: **0/61 definitive optimized, 0/61 provisional full, 0 reviewed reference; target >=55/61 unchanged.** 27/27 curve inputs, all 20 targeted records acquired, no outstanding identified FormIDs. Build with bundled locked TS 5.9.3 passed; Node 338/338, Python 52/52. Original grade report byte-identical; Windows clean install/<=5s acceptance still outstanding. No change to active knowledge release, approval, safety or state. No Phase 7.4.

### 2026-12-14 — Phase 7.3 expanded candidate checkpoint

See [PHASE7.3-EXPANDED-CHECKPOINT.md](PHASE7.3-EXPANDED-CHECKPOINT.md) for implementation, evidence, reproducible commands, results and master checklist. `npm run weapon:expanded -- CACHE --acceptance ORIGINAL_EXPORT` evaluates the pinned cohort; `--general SUPPORTED_EXPORT` is the new candidate-only arbitrary supported-schema mode. Standalone `CACHE` produces reference comparisons. 105 scoped 10mm pairs per hypothesis; six pistol sensitivities; 398 Linux tests pass; old report unchanged. 2/61 scoped owned candidates, 0/61 definitive grades; independent calibration and complete legality/timing outstanding. Current increment Windows rerun pending. No production activation, no disposal changes, no Phase 7.4.

### Phase 7.3 — Ballistic checkpoint (2026-12-14)

See [PHASE7.3-BALLISTIC-CHECKPOINT.md](PHASE7.3-BALLISTIC-CHECKPOINT.md) for implementation, exact assumptions, coverage, tests, and Windows commands. Six additional ballistic primary-channel references and 3.1 observed-schema import support; 8 new scoped complete-roll rows plus 2 previous pistol rows, 0/61 definitive. 408/408 tests pass locally. Windows validation pending; no production grading promotion or Phase 7.4.

## Phase 7.3 — mechanical certification checkpoint

See [PHASE7.3-CERTIFICATION-CHECKPOINT.md](PHASE7.3-CERTIFICATION-CHECKPOINT.md). Targeted 10mm attachment audit (70 roots, 111 requested created-object IDs), five exact missing native dependencies, and independent factorial stacking review (6,104 calculations). 434 Linux tests pass; prior unified and legacy reports unchanged. Actual COBJ acquisition and reviewed role benchmark pending; original coverage 35/61 scoped, 0/61 definitive (target 55/61). Future weapon optimizer unchanged. No Phase 7.4 or disposal policy change.
