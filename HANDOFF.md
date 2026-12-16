# Next-chat handoff — Vault Analyst

> **Current Phase 7.3 — native optimizer integration (December 15, 2026):** Real native graphs now execute through the shared ordinary-mod optimizer without an inventory file. 10mm: 61 recipe-linked roots, 1,693,440 combinations represented by 1,386 arithmetic groups, 1,354,752 fully modeled for standard and Quad/Last Shot under declared hypotheses; Handmade L45: 58 roots, 493,920 combinations, 86,240 fully modeled. No reviewed legal optimum or definitive grade. Reviewed raw DPS optimum is now separate from benchmark availability. See HANDOFF.md and [independent calibration protocol](docs/WEAPON-CALIBRATION.md). Linux locked build and 465 tests pass; historical continuation JSON unchanged. Original cohort 38/61 scoped, 0/61 certified, 0/61 graded; newer cohort 39/62 scoped. No production activation or safety changes.


## Current functional handoff — native graph to shared optimizer

- `tools/game-data/native_optimizer.py` pins the native cache, resolves exact base identity/level, joins recipe-linked roots and native slot topology, preserves template and unknown applicability evidence. `native-optimizer-engine.mjs` uses the existing shared search, grouping only scenario-specific arithmetic-equivalent roots (with exact multiplicities), and reports conditional candidates separately from reviewed legality. No inventory input required.
- 10mm standard: modeled maximum across eight declared corners 336.1714–341.6030 DPS; Quad/Last Shot 467.7183–483.3682, no common winner. Quad/Rapid/Swift: 376,320 modeled combinations, 495.7340–543.6591 DPS. These bounds apply only to fully modeled groups at fixed damage/cadence and stated capacity/reload/Last Shot intervals, never to missing mechanics or actual legal optimum. Two reflex sights conditionally modeled, Recon unresolved. 62 recipes (58 no CTDA, four with CTDA); eight exact unconditional noninherited template traces, six complete seven-slot traces representing four distinct root sets. Recipe presence and template co-occurrence are not legal approval.
- Handmade L45 plain: shared graph/cycle path, 308 groups, 86,240/493,920 modeled, candidate maximum 363.8109 DPS. Unsupported auto timing, projectile and ammo conversion roots remain explicit. No extrapolation of 10mm-specific automatic cadence or legendary models to Handmade.
- `evaluateOptimized()` now separates reviewed complete legal optimum from benchmark availability. Real reviewed CLI abstains on the active unconfirmed release. No new approved claim, benchmark, grade, or publication. Installed performance remains null independently. [Calibration design](docs/WEAPON-CALIBRATION.md): 16 proposed calibration and 24 held-out locks in disjoint families; independently screen legality and freeze before labels; no measurement yet. 85% exact / 95% within-one thresholds retained.
- Next critical task: resolve the 14 untargeted nonappearance active headers and prove the relevance/exclusions of 294 appearance headers, resolve FNAM and actual recipe/slot compatibility; trace Recon ENCH 00185922 -> MGEF 00185923 script `ReconScopeEquippedEffectScript` (SPEL 00184D85, QUST 000A07F3, KYWD 0017E5C2), plus default PROJ 0001F277 if material. Use targeted existing evidence first, not wholesale extraction. Independently corroborate timing, capacity, reload and effect interactions; establish a reviewed legal optimum before grading. Do not treat grouped candidate counts as legal configurations. Do not broaden registry tooling before finishing this slice.
- Locked TypeScript 5.9.3 build, 397 Node +68 Python tests pass. Three historical continuation JSON outputs exactly equal prior validated outputs. Native reference CLI queries 2.33–2.89 seconds on Linux (not complete acceptance grading timing). Windows and browser smoke outstanding. Preserve private/cache locally; no remote push, Phase 7.4, or disposal policy changes.

Windows reproduction (PowerShell, after restoring pinned cache):

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
$cache = Join-Path (Get-Location) 'knowledge-cache'
node weapon-certification.mjs $cache --optimize 00004822 45
node weapon-certification.mjs $cache --optimize 00004822 45 effect:w:1:quad effect:w:2:last-shot
node weapon-certification.mjs $cache --optimize 00113854 45
node weapon-certification.mjs --reviewed weapon:10mm-pistol 45 scenario:exploration optimization:10mm effect:w:1:quad effect:w:2:last-shot
```

The last command deliberately abstains until the active release has a confirmed patch and reviewed exact population/scenario/model/benchmark; example scenario/optimization IDs are not approved production records. Keep outputs local and ignored; do not modify active release flags to obtain a grade.

> **Prior Universal checkpoint — December 15, 2026:** [Universal weapon registry and reviewed optimized-potential bridge](docs/PHASE7.3-UNIVERSAL.md). Full pinned WEAP (1,612) and OMOD (13,274) discovery independent of inventory; dynamic exact-level reference and modifier queries; reusable ordinary-slot search and reviewed locked-roll optimization bridge. 456 tests pass (388 Node + 68 Python), exact historical Windows JSON parity; 38/61 original scoped, 39/62 general scoped, 0 definitive grades. Actual legal graph integration, obtainable catalog classification, real benchmark/holdout and Windows smoke validation remain open. No production activation or disposal changes.


> **Latest checkpoint — December 15, 2026:** Phase 7.3 continuation (38/61 original and 39/62 general scoped rolls; 0 definitive grades) passed Windows validation: 379 Node + 63 Python tests, clean locked install and build, 2.317-second acceptance run. Repository maintenance has now separated source, evidence, test fixtures and historical docs; the cleaned build passes the same 442 tests on Linux with TypeScript 5.9.3, and all three continuation outputs exactly match the supplied Windows JSON. See [repository cleanup](docs/REPOSITORY-CLEANUP.md) and [continuation report](docs/archive/PHASE7.3-CONTINUATION.md). The cleaned layout still needs a Windows smoke run. No change to grading, release, safety, or phase scope. Earlier checkpoint statements below are historical.

## Future development — interactive weapon detail and profile-based optimization (deferred)

See [FUTURE-WEAPON-OPTIMIZER.md](FUTURE-WEAPON-OPTIMIZER.md) for the user-requested clickable weapon detail view, transparent DPS/modifier breakdown, **Maximize DPS** ordinary-mod recommendation with the existing legendary roll locked, and later sustained/burst/VATS/AP optimization profiles. Proposed placement: Phase 7.6 Integration or a subsequent UX milestone; do not change the approved milestone sequence, current Phase 7.3 work or its >=55/61 definitive-grade gate. No implementation or scoring/policy changes in this documentation update.


## Phase 7.3 — Specialized and unified checkpoint (December 14, 2026)

See [docs/archive/PHASE7.3-SPECIALIZED-CHECKPOINT.md](docs/archive/PHASE7.3-SPECIALIZED-CHECKPOINT.md). Current latest implementation: 16 further original identities traced, 12 with scoped reference candidates, 25 new scoped original complete-roll rows (35/61 combined, 36/62 general 3.1), both Polished rolls scoped. `npm run weapon:unified -- CACHE --acceptance ORIGINAL_EXPORT` reads the native cache once; `--general SUPPORTED_EXPORT` uses the same candidate engines without the original checksum. `npm run weapon:specialized -- CACHE --acceptance ORIGINAL_EXPORT` emits details. 421 Linux tests pass; unified 2.03 s locally; Windows validation pending. No definitive grades or approved claims (0/61, 0/41), target 55/61 unchanged. Existing reports byte-identical. Prioritize legality, exact mechanical review, first definitive model and independent benchmark, not indefinite sensitivity expansion. No Phase 7.4 or disposal change.


## Latest checkpoint — sustained DPS and complete locked-roll scenarios (December 14, 2026)

See [docs/archive/PHASE7.3-SUSTAINED-CHECKPOINT.md](docs/archive/PHASE7.3-SUSTAINED-CHECKPOINT.md) for updated master checklist, full methodology, source corroboration, numbers, blockers and Windows reproduction. User-approved primary metric is optimized legal ordinary-mod potential with existing legendary roll locked, sustained DPS at 100%; installed configuration is optional and separate. `npm run weapon:sustained -- CACHE ORIGINAL_EXPORT` scans 19 receiver and 8 magazine roots, calculates 24 isolated-reference and 36 complete-roll scenario candidates for the 10mm, with proposed local ceiling grades only. Native NPE loadout corroborates Fast Trigger and Reload co-occurrence. Two original rows have scoped locked-roll calculations (Executioner's/Vital and Quad/Last Shot); neither is a definitive or provisional full grade. Current acceptance: **0/61 definitive optimized, 0/61 provisional full, 0 reviewed reference; target >=55/61 unchanged.** 27/27 curve inputs, all 20 targeted records acquired, no outstanding identified FormIDs. Build with bundled locked TS 5.9.3 passed; Node 338/338, Python 52/52. Original grade report byte-identical; Windows clean install/<=5s acceptance still outstanding. No change to active knowledge release, approval, safety or state. No Phase 7.4.

Historical checkpoint descriptions below remain for provenance; the latest checklist above supersedes them where they conflict.

Read **ROADMAP.md** first.

## Latest checkpoint — Phase 7.3 task-based completion

Read [PHASE7.3-TASKS.md](PHASE7.3-TASKS.md). User chose sustained DPS only MVP and asked about replaceable ordinary mods; recommended optimized potential, separate factory and installed grades. 7.3.9 baseline Windows 331+36 passed. New `weapon:potential` calculates 8 bounded native 10mm cases (not global optimum or legal proof), best tested 249.13 standard / 372.62 isolated Quad DPS. Exact targeted extraction script requests 10 known links; run locally and keep different master hashes separate. New local 334+38 pass; original 61 report byte-identical. No real grade published, safety unchanged; next scoped timing, legality and benchmark review. No phase increment.

## Prior checkpoint — Phase 7.3.9 inventory grading integration (partial)

Read [docs/archive/PHASE7.3.9.md](docs/archive/PHASE7.3.9.md), ROADMAP and remaining plan. New `npm run weapon:grade -- CACHE ORIGINAL_EXPORT` verifies original export and reuses one native cache load with existing reference evaluators, importer, scoring and evaluation. 24 descriptive reference metric bands (6 x 4), 3 owned display-only capacity bands (2 S, 1 D), 59/61 rows with direct native comparisons (58 capacity, 59 AP, 3 nominal damage); 38 isolated effect occurrence projections, 8 display-field comparisons. No full grades: definitive 0/61, provisional 0/61, independently reviewed full references 0. Opt-in `EvaluationKnowledge.reviewedWeapons` bridges exact trusted configuration to existing reviewed scorer; pending bundle abstains, ordinary production scoring remains disabled. 41 candidate claims pending unchanged, 0 approved/new. No data acquisition or gameplay requirement. 331 Node +36 Python tests pass on Linux, original reports and active/candidate validation byte-identical; combined command 3.23s Linux, Windows locked acceptance outstanding. No state, override, policy, or remote changes. Next material work: exact installed mods/intrinsics or proved invariance and fully reviewed scoped role benchmark/model; do not count narrow descriptive metrics toward acceptance. No Phase 7.4.

## Prior checkpoint — Phase 7.3.8 functional partial increment

Read [docs/archive/PHASE7.3.8.md](docs/archive/PHASE7.3.8.md), ROADMAP and remaining plan. New `npm run weapon:effects -- CACHE [ORIGINAL_EXPORT]` evaluates actual native OMOD/ENCH/MGEF/PERK/CURV evidence: 44/44 identities, 150/150 occurrences, 40 types/142 occurrences with isolated numeric evidence, 38 field projections, both Polished curves. Raw target/slot 150, stricter static 143, verified legal compatibility 0. Four trace-only effects; missing global Executioner's threshold and unresolved stacking/owned mods remain. Prior base/pistol and fixed-time legacy outputs unchanged. 21 existing native claims reproduced, seven additional parameter corroborations; 41 pending, zero approved/new pending. Active release unchanged. 323 Node +36 Python pass on Linux; Windows locked TS5.9.3 still outstanding. No state/override/policy changes or Phase 7.4. Retain existing private cache and export outside source ZIP. Next first reviewed legal reference, exact configuration and supported contextual grading, not a new acquisition phase.

## Prior checkpoint — Phase 7.3.7 functional partial increment

Read [docs/archive/PHASE7.3.7.md](docs/archive/PHASE7.3.7.md), [docs/archive/PHASE7.3-REMAINING.md](docs/archive/PHASE7.3-REMAINING.md) and ROADMAP. New `npm run weapon:base -- CACHE [ORIGINAL_EXPORT]` uses all existing pinned ESM and curve data; 27/27 original identities and native template traces (61 rows), 23 curve-bearing types (53 rows), 22 unchanged direct curve inputs (52 rows), 24 direct capacity fields (58 rows), 25 direct AP fields (59 rows), six primary ballistic arithmetic references (11 rows). Exact named All Rise and Bunker Buster template links resolved; intrinsic/legendary interactions not solved. No default substitution for any owned mods. Prior six pistol results unchanged. Derived evidence and reproduction reports in `reports/phase7.3.7/`. Local numerical review reproduced 21/21 native candidate values; remaining 20 outside this base calculation, 41 pending unchanged, zero approved. Active `7.2-knowledge.1` untouched. 0/61 definitive and 0 provisional owned grades, 0 reviewed reference grades, 0/150 compatibility. Linux build, 310 Node +31 Python pass, fixed-time aggregate reports identical. User Windows 7.3.6 locked validation passed (301+26). Updated locked compiler and native Windows outstanding; locked offline install failed, global TS5.8.3 used. No Phase 7.4, no state/override/policy changes or remote push.

Next functional work: continue exact role-specific mechanical models and first reviewed reference grade from existing data, not more preparation. Four launcher templates need linked projectile/explosion semantics; energy, pellet, charge, bolt, reload and spin-up timing uncertain. Owned configuration unknowns require exact mods or proved invariance. Existing source/patch, legal configuration and benchmark criteria gates remain; gameplay optional. Keep original 61 cohort fixed and all disposal restrictions. Use clean source ZIP or incremental patch; retain local knowledge-cache and private files outside Git.

## Prior checkpoint — 7.3.6 ESM-first partial implementation

Read docs/archive/PHASE7.3-REMAINING.md and PHASE7.3.6.md. User explicitly adopted ESM-first theoretical evaluation; no mandatory gameplay validation. Existing cache sufficient. Six native default pistol calculations, six Quad capacity projections, four candidate anchor pairs; only 10mm DPS convention supported. New isolated reviewed real-reference evaluator requires exact approved native configuration and bound criterion plan. Inactive candidate release `data/release-candidates/7.3.6-esm-first` validates, 41 pending, 0 approved; do not activate as a graded release. Active `7.2-knowledge.1` unchanged. Original 0/61 grades, 0 provisional, 0/150 compatibility; fixed-cohort reports byte-identical. Windows 7.3.6 locked build and 301 Node + 26 Python tests passed per supplied log; six native references calculated. Linux 301 Node + 26 Python passed. Fresh export 3.1 directly observed only, not supported by production importer. Standard and both named rolls report 77. Next complete first real reviewed theoretical criterion graph, legal references and calibrated benchmark approval, not further gameplay. Keep exact current patch/source review and safety gates; no Phase 7.4.

## Prior checkpoint — 7.3.5 partial validation

Read `docs/archive/PHASE7.3.5.md` and `evidence/phase7.3.5/`. User confirmed Startup contains exact curve; both UpdateMain archives lack it. Full runtime precedence unknown. Windows npm ci/build/295 Node tests and reference/coverage passed for 7.3.4. New 7.3.5 tests 296 Node + 25 Python on Linux. Trace of 52 pistol OMOD roots/89 records found no direct 0.975 or -0.025 Value1 and no damage operation in default chain. Displayed-input sensitivity 190.60→277.06, same candidate +45.36%; no cause, grade or publication. Original 0/61 unchanged. Next: fresh standard level-45 10mm card/export with exact mods and character context; matched Quad timing and independent xEdit decode, then reviewed anchors. Do not repeat archive acquisition or broaden diagnostics. See precise protocol in report. Historical instructions below superseded where conflicting.

## Prior checkpoint — 7.3.4 partial reference implementation (supersedes prior status below)

`docs/archive/PHASE7.3.4.md` and `evidence/phase7.3.4/` document the actual numeric comparison. Run `npm run weapon:reference -- CACHE [INVENTORY]` with the existing seven snapshots and curve ZIP (already in the user's consolidated upload, not redistributed). Native standard 10mm/Quad capacity 12→48; candidate cycle damage/sec 195.49→284.16 under explicit unverified assumptions. Original two card capacities/AP/rates match; displayed damage 75.075 vs startup 77. Pinned FO76 xEdit schema commit `063dd7521543617a84bfb998fe2664d6ed3aa59a`. ENCH/MGEF/PERK chain resolved; no second capacity bonus. Startup metadata reports code 1.7.28.16/data 1.7.28.17; two UpdateMain archives listed, override presence and actual precedence unknown. No published claims/models/benchmarks, no grade or provisional range; 0/61 unchanged; 295 Node + 24 Python passing, locked compiler install still blocked. Production safety unchanged.

Next: one exact curve path in the two UpdateMain archives (existing B.A.E.); independent xEdit decode with form versions; matched level-45 standard/Quad-only controlled test as described in the report. Only after review proceed to benchmark and grade. No more acquisition infrastructure.

## Prior handoff (historical; retain for provenance)

 Resume Phase 7.3.4 mechanical interpretation, not acquisition infrastructure. User wants real weapon evaluation and measurable progress. Current app is a stable preview, not a graded release.

## Baseline

- User-supplied `Fallout_76_Vault_Analyst-main(6).zip` is the working authority, SHA-256 `b2be744d30eea6b5f1310fe4129859d8594c2530284ed289db63fa4f58a24c5c`. Reconstructed source tree `4897abc0038e5088b5c259e004adc6f8415e768f` (local reconstruction, not asserted remote commit). GitHub: https://github.com/aprieger/Fallout_76_Vault_Analyst. Windows target. No remote check/push during handoff. Handoff ZIP/patch adds documentation, aggregate revalidation logs and CI Python test coverage; no scoring or data release changes.
- Latest hotfix and curve normalization files already present, byte-identical to prior increments. Do not reapply old patches. `package.json` remains 0.6.0; active knowledge release `7.2-knowledge.1` unchanged, unconfirmed current patch, 0 usable claims/models/benchmarks, production scoring false.
- 290/290 Node + 20/20 Python tests; Linux build and pinned release validation passed, Node 22.16.0, global tsc 5.8.3. Locked TypeScript 5.9.3 not used in this run; native Windows full current validation still needed. Windows Python 3.12.3 initial 14 tests passed and subsequent live ESM/curve extraction succeeded; 20-test suite not yet verified on Windows. Legacy aggregate output byte-identical to prior fixed-time report. No state migration, no live game modification.
- Baseline cohort: 1095 inventory records, quantity 1679, 246 gear, 541 effect occurrences, 61 weapon records, 27 distinct weapon IDs, 150 matched occurrences/44 effects, two fourth-star weapon effects. 0/61 definitive and 0 provisional configuration ranges, 0/150 verified weapon compatibility, 621 gap keys/324 critical. Full legacy recommendations 245 REVIEW / 1 PROTECTED. Weapon subset 61 REVIEW; all SCRAP/SELL/SCRIP blocked. Original private export SHA-256 `2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24`.

## What to load in the next chat

Use the consolidated repository archive from this handoff or current GitHub main after verifying changes. The following previously uploaded datasets are required for actual mechanical interpretation. They are not bundled into the repository. If not available in the new chat, attach them again, or explicitly use accessible project files. Do not ask the user to re-extract files already available. The local Windows copies are in `knowledge-cache/`. The raw data and source hashes are not independently authenticated by the game publisher; use them as local observations only.

| File | Contents |
|---|---|
| `weap-1.7.28.16.json` | 1,612 weapon records |
| `omod-1.7.28.16.json` | 13,274 modification records |
| `kywd-1.7.28.16.json` | 11,115 keywords |
| `curv-1.7.28.16.json` | 3,903 curve definitions |
| `mgef-1.7.28.16.json` | 3,313 magic effects |
| `ench-1.7.28.16.json` | 1,183 enchantments |
| `perk-1.7.28.16.json` | 2,040 perks |
| `curves-1.7.28.16.zip` | 4,327 JSON files from Startup.ba2 (4,326 numerical tables, 98,718 points) |
| `itemsmod.ini` | Original fixed cohort, private, not committed |

All seven snapshots loaded using actual `acquire.load`, identical ESM source SHA-256 `d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed`, same observed version and master counts, complete selected records and unique FormIDs across snapshots. 36,440 total selected; 5,819,973 scanned. Curve ZIP resolved 3,843/3,903 curve records, 1,059 weapon CVT0 links, 39 non-increasing tables, 53 unresolved path records and 7 no-path. No interpolation assumed. Exact file/snapshot hashes in `evidence/handoff/acquisition.json`. Archive overrides remain unverified. Earlier chat's candidate FormID mappings and numerical examples are research leads, not reviewed claims; re-derive from source before relying on them.

## Code to reuse

- `tools/game-data/acquire.py`: read-only ESM structural scan, snapshot validation, CSV import, diff, index, select, candidate map. `normalize_curves.py`: exact-point lookup and path linking. `source-lock.json`: existing external sources, null revisions are not pinned; full audit unavailable. `CURVES.md` and `README.md`: usage. B.A.E. was used manually for Startup.ba2; no integrated BA2 parser. Consider audited FO76-specific schema (xEdit, esm-parser, fo76utils, fo76dm) and existing external exporters, not new generic infrastructure. F76Damage/F76RDamageCalc share author, not independent sources.
- `weapon-card-evidence.ts`, `weapon-observe.mjs`: aggregate observed card data, research only. `weapon-coverage.mjs`: actual cohort scoreboard, `--gaps`/`--worklist` existing. `configuration.ts`: unknown installed mods/variant/stat-adjustment state; observed SingleFire not assumed semiauto.
- `weapon-models.ts`, `mechanics.ts`, `scoring.ts`, `weapon-evaluation.ts`, `weapon-analysis.ts`: candidate cycle math and synthetic-only exact-reference path, explicit compatibility/benchmark/context checks. Current real `weaponUnknowns` intentionally abstains. `knowledge-claims.ts`, `knowledge-release.mjs`, manifest and review stores: approved evidence contract; preserve synthetic isolation and current production gates. `evaluation.ts`, `snapshot-evaluation.ts`: existing real pipeline. Do not rewrite these wholesale.
- `docs/archive/PHASE7.0.1.md` approved spec; `docs/archive/PHASE7.2.md`, `PHASE7.3.md` outstanding acceptance. Earlier reports are historical, not current status. `ROADMAP.md` controls current execution priorities and measured targets.

## Windows verification

From repository root, after backing up private state and using a separate branch/worktree, run:

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
npm run knowledge:release -- status
npm run weapon:coverage -- "D:\Games\Steam\steamapps\common\Fallout76\Data\itemsmod.ini" --as-of 2026-12-12T18:00:00Z
```

If the inventory file has changed, keep the old original cohort for acceptance and report the new one separately. Re-run the fixed-time aggregate legacy check with the original export: `node evaluate.mjs FILE --as-of 2026-12-12T06:18:00Z`. Do not commit private files, raw snapshots or curve archives. Review existing checklist signatures after any scoring change.

## Copy-paste prompt for next development chat (supersedes historical prompt)

> Continue Vault Analyst from Phase 7.3.8, moving into supported 7.3.9 work while finishing outstanding 7.3.6–8 gates. Read ROADMAP.md, HANDOFF.md, docs/archive/PHASE7.3-REMAINING.md and PHASE7.3.8.md. Reuse actual native base/effect evaluators, existing seven ESM snapshots and curve ZIP, and fixed original 61-weapon cohort. Prioritize first reviewed legal theoretical grade and exact owned configuration evaluation. Gameplay optional; preserve source/patch/legality/benchmark gates, unknowns, protections, overrides and history. SCRAP disabled, SELL/SCRIP shadow-only. No broad worklist, new pending claims without resolution, or Phase 7.4. Run comprehensive tests and report definitive/provisional/reference coverage separately. Deliver complete ZIP, patch and report.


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

### 2026-12-14 — Phase 7.3 expanded candidate checkpoint

See [docs/archive/PHASE7.3-EXPANDED-CHECKPOINT.md](docs/archive/PHASE7.3-EXPANDED-CHECKPOINT.md) for implementation, evidence, reproducible commands, results and master checklist. `npm run weapon:expanded -- CACHE --acceptance ORIGINAL_EXPORT` evaluates the pinned cohort; `--general SUPPORTED_EXPORT` is the new candidate-only arbitrary supported-schema mode. Standalone `CACHE` produces reference comparisons. 105 scoped 10mm pairs per hypothesis; six pistol sensitivities; 398 Linux tests pass; old report unchanged. 2/61 scoped owned candidates, 0/61 definitive grades; independent calibration and complete legality/timing outstanding. Current increment Windows rerun pending. No production activation, no disposal changes, no Phase 7.4.

### Phase 7.3 — Ballistic checkpoint (2026-12-14)

See [docs/archive/PHASE7.3-BALLISTIC-CHECKPOINT.md](docs/archive/PHASE7.3-BALLISTIC-CHECKPOINT.md) for implementation, exact assumptions, coverage, tests, and Windows commands. Six additional ballistic primary-channel references and 3.1 observed-schema import support; 8 new scoped complete-roll rows plus 2 previous pistol rows, 0/61 definitive. 408/408 tests pass locally. Windows validation pending; no production grading promotion or Phase 7.4.

## Phase 7.3 — mechanical certification checkpoint

See [docs/archive/PHASE7.3-CERTIFICATION-CHECKPOINT.md](docs/archive/PHASE7.3-CERTIFICATION-CHECKPOINT.md). Targeted 10mm attachment audit (70 roots, 111 requested created-object IDs), five exact missing native dependencies, and independent factorial stacking review (6,104 calculations). 434 Linux tests pass; prior unified and legacy reports unchanged. Actual COBJ acquisition and reviewed role benchmark pending; original coverage 35/61 scoped, 0/61 definitive (target 55/61). Future weapon optimizer unchanged. No Phase 7.4 or disposal policy change.
