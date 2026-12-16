# Vault Analyst — outcome-driven development roadmap

> **Current checkpoint — MVP coverage expansion (December 2026).** User confirmed the prior MVP UI works on Windows. Informational grades: **53/61 original (21/27 identities, 40 distinct effects in graded rolls), 54/62 newer**, up from 44/61 and 45/62. Weapon Lab standard baseline support: **29/123 catalog identities, 61 exact weapon/level pairs**, up from 25 identities / 25 pairs. 70 traced pairs are not all executable. Real legal optima and certified grades remain zero; installed stats unknown. Historical certification outputs unchanged. No production activation or remote changes.


> **Prior checkpoint — informational weapon MVP (December 15, 2026; user-authorized strategy change).** The Weapons inventory page and new Weapon Lab now display provisional optimized-potential roll grades, modeled DPS ranges, candidate ordinary modifications, scenario selection and explicit confidence/limitations. Full certification is no longer a prerequisite for informational grades. Original cohort **44/61** estimated (17/27 identities, 37 effects represented); newer cohort **45/62** estimated. 0 certified optima and definitive grades; installed performance remains unknown. Native discovery remains 1,612 WEAP / 13,274 OMOD records; global obtainable denominator is not established. Previous 38/61 and 39/62 historical scoped results remain unchanged. The latest source is authoritative; earlier certification-first instructions and zero-provisional-grade statements below are historical. No production or disposal activation.

## Current MVP priority

1. Validate the running UI with the user; improve practical filtering, explanations and ordinary-mod recommendations based on use.
2. Expand reusable effects and exact-level reference coverage, prioritizing the 17 unsupported original rows and unowned weapons. Target 55/61 provisional estimates as a working milestone, not certified acceptance.
3. Improve benchmark/profile selection and confidence, including installed evaluation only when exact configuration is available.
4. Keep independent calibration, full legal optimum proof and definitive grading as a distinct long-term track. Preserve safety and original certification metrics.

The clickable weapon detail and sustained DPS subset of the future optimizer are implemented now; other profiles and full upgrade graph remain future work.


> **Prior Phase 7.3 — native optimizer integration (December 15, 2026):** Real native graphs now execute through the shared ordinary-mod optimizer without an inventory file. 10mm: 61 recipe-linked roots, 1,693,440 combinations represented by 1,386 arithmetic groups, 1,354,752 fully modeled for standard and Quad/Last Shot under declared hypotheses; Handmade L45: 58 roots, 493,920 combinations, 86,240 fully modeled. No reviewed legal optimum or definitive grade. Reviewed raw DPS optimum is now separate from benchmark availability. See HANDOFF.md and [independent calibration protocol](docs/WEAPON-CALIBRATION.md). Linux locked build and 465 tests pass; historical continuation JSON unchanged. Original cohort 38/61 scoped, 0/61 certified, 0/61 graded; newer cohort 39/62 scoped. No production activation or safety changes.

> **Prior Universal checkpoint — December 15, 2026:** [Universal weapon registry and reviewed optimized-potential bridge](docs/PHASE7.3-UNIVERSAL.md). Full pinned WEAP (1,612) and OMOD (13,274) discovery independent of inventory; dynamic exact-level reference and modifier queries; reusable ordinary-slot search and reviewed locked-roll optimization bridge. 456 tests pass (388 Node + 68 Python), exact historical Windows JSON parity; 38/61 original scoped, 39/62 general scoped, 0 definitive grades. Actual legal graph integration, obtainable catalog classification, real benchmark/holdout and Windows smoke validation remain open. No production activation or disposal changes.


> **Historical checkpoint — December 15, 2026:** Phase 7.3 continuation (38/61 original and 39/62 general scoped rolls; 0 definitive grades) passed Windows validation: 379 Node + 63 Python tests, clean locked install and build, 2.317-second acceptance run. Repository maintenance has now separated source, evidence, test fixtures and historical docs; the cleaned build passes the same 442 tests on Linux with TypeScript 5.9.3, and all three continuation outputs exactly match the supplied Windows JSON. See [repository cleanup](docs/REPOSITORY-CLEANUP.md) and [continuation report](docs/archive/PHASE7.3-CONTINUATION.md). The cleaned layout still needs a Windows smoke run. No change to grading, release, safety, or phase scope. Earlier checkpoint statements below are historical.

## Future development — interactive weapon detail and profile-based optimization (deferred)

See [FUTURE-WEAPON-OPTIMIZER.md](FUTURE-WEAPON-OPTIMIZER.md) for the user-requested clickable weapon detail view, transparent DPS/modifier breakdown, **Maximize DPS** ordinary-mod recommendation with the existing legendary roll locked, and later sustained/burst/VATS/AP optimization profiles. Proposed placement: Phase 7.6 Integration or a subsequent UX milestone; do not change the approved milestone sequence, current Phase 7.3 work or its >=55/61 definitive-grade gate. No implementation or scoring/policy changes in this documentation update.


## Phase 7.3 — Specialized and unified checkpoint (December 14, 2026)

See [docs/archive/PHASE7.3-SPECIALIZED-CHECKPOINT.md](docs/archive/PHASE7.3-SPECIALIZED-CHECKPOINT.md). Current latest implementation: 16 further original identities traced, 12 with scoped reference candidates, 25 new scoped original complete-roll rows (35/61 combined, 36/62 general 3.1), both Polished rolls scoped. `npm run weapon:unified -- CACHE --acceptance ORIGINAL_EXPORT` reads the native cache once; `--general SUPPORTED_EXPORT` uses the same candidate engines without the original checksum. `npm run weapon:specialized -- CACHE --acceptance ORIGINAL_EXPORT` emits details. 421 Linux tests pass; unified 2.03 s locally; Windows validation pending. No definitive grades or approved claims (0/61, 0/41), target 55/61 unchanged. Existing reports byte-identical. Prioritize legality, exact mechanical review, first definitive model and independent benchmark, not indefinite sensitivity expansion. No Phase 7.4 or disposal change.


## Latest checkpoint — sustained DPS and complete locked-roll scenarios (December 14, 2026)

See [docs/archive/PHASE7.3-SUSTAINED-CHECKPOINT.md](docs/archive/PHASE7.3-SUSTAINED-CHECKPOINT.md) for updated master checklist, full methodology, source corroboration, numbers, blockers and Windows reproduction. User-approved primary metric is optimized legal ordinary-mod potential with existing legendary roll locked, sustained DPS at 100%; installed configuration is optional and separate. `npm run weapon:sustained -- CACHE ORIGINAL_EXPORT` scans 19 receiver and 8 magazine roots, calculates 24 isolated-reference and 36 complete-roll scenario candidates for the 10mm, with proposed local ceiling grades only. Native NPE loadout corroborates Fast Trigger and Reload co-occurrence. Two original rows have scoped locked-roll calculations (Executioner's/Vital and Quad/Last Shot); neither is a definitive or provisional full grade. Current acceptance: **0/61 definitive optimized, 0/61 provisional full, 0 reviewed reference; target >=55/61 unchanged.** 27/27 curve inputs, all 20 targeted records acquired, no outstanding identified FormIDs. Build with bundled locked TS 5.9.3 passed; Node 338/338, Python 52/52. Original grade report byte-identical; Windows clean install/<=5s acceptance still outstanding. No change to active knowledge release, approval, safety or state. No Phase 7.4.

Historical checkpoint descriptions below remain for provenance; the latest checklist above supersedes them where they conflict.

**Checkpoint: 2026-12-14 | Phase 7.3 task-based completion | app version 0.6.0 | no production weapon grades yet.**

Current task contract: [PHASE7.3-TASKS.md](PHASE7.3-TASKS.md). Sustained DPS only MVP; recommended best legal ordinary mods while keeping locked legendary rolls. Factory base and exact installed grades remain distinct. New actual 10mm bounded comparison and typed-target extractor; Windows 7.3.9 baseline passed. Historical exact-configuration gate remains unchanged.

This is the current execution plan, not a replacement for the approved `docs/archive/PHASE7.0.1.md`, `docs/archive/PHASE7.1.md`, `docs/archive/PHASE7.2.md` and `PHASE7.3.md` contracts. Historical reports are retained; `HANDOFF.md` and `reports/handoff/` supersede their stale status statements. Do not start Phase 7.4 until Phase 7.3 acceptance requirements pass.

## Goal and scoreboard

Deliver evidence-supported contextual weapon evaluation, including understandable base/configuration/build grades, effect contributions, legal upgrades and explicit unknowns. The primary outcome is **verified definitive optimized-potential grades on the original 61 inventory weapon records**, not code volume, number of claims, matching, synthetic tests or raw records. Keep the original sample fixed; report a new sample separately. No count inflation from reference-only grades, synthetic fixtures, partial metrics or provisional ranges.

| Metric | Verified checkpoint | Target / rule |
|---|---:|---|
| Original sample definitive optimized-potential grades | 0/61 | >=55/61 (90.16%) |
| Provisional configuration ranges | 0/61 | report separately; never count as definitive |
| Reference-only calculations / reviewed reference grades | 27 cohort base references (23 exact curve-bearing; 6 primary ballistic arithmetic; 1 cycle); 24 descriptive metric bands across six pistol references; 3 owned display-only capacity bands / 0 | report separately; never count as definitive |
| Approved real mechanical models / benchmarks / usable claims | 0 / 0 / 0 | enough to support complete evaluated contexts |
| Weapon/effect identification | 61/61; 150/150 | preserve 100% |
| Distinct observed weapons / effects | 27 / 44 | prioritize sample dependencies, not whole catalog |
| Verified weapon-effect compatibility | 0/150 (150 raw target/slot, 143 stricter static matches; neither legal approval) | report per occurrence; proposed weapon-only tracking target >=143/150, not a replacement for global >=514/541 |
| Fourth-star weapon contributions | 0/2 full contributions; 2/2 native Polished curves linked | assess both or explain explicit blockers |
| Base / build grades | 0 / 0 (122 build assessments) | separate from configuration coverage |
| Calibration | not established | >=85% exact and >=95% within-one-grade on independently reviewed determinate holdout; report denominator, abstentions |
| Safety | 61 REVIEW; all SELL/SCRIP/SCRAP blocked | no unsupported scores or disposal, retain controls/history |
| Regression | 334 Node + 38 Python passing locally | 7.3.9 Windows locked build and 331 Node +36 Python passed; this increment and <=5s representative evaluation outstanding |

Evidence baseline: `evidence/handoff/acquisition.json`, `weapon-coverage.json` and logs in the same directory. Full sample legacy aggregate evaluation is byte-identical to `reports/phase7.3/legacy-evaluation.json` at its original fixed timestamp. Active release remains `7.2-knowledge.1`, patch unconfirmed; locally observed executable/code version 1.7.28.16 and Startup data version 1.7.28.17 are not publication approval. See `evidence/phase7.3.4/` for the new actual reference calculation and unchanged cohort coverage.

## Execution milestones — exit criteria, not time estimates

See **[docs/archive/PHASE7.3-REMAINING.md](docs/archive/PHASE7.3-REMAINING.md)** for the dedicated remaining plan (7.3.6–7.3.10). Earlier 7.3.1–7.3.5 deliveries remain historical and partial; no grade was published. The user approved ESM-first theoretical grading: gameplay measurements are optional corroboration, not a mandatory gate. This does not waive schema, legal configuration, supported formula, benchmark, source review or publication requirements.

## Current implementation and next mechanical work

Phase 7.3.7 now resolves 27/27 original native weapon identities and template traces (61/61 rows), including exact named templates. 23/27 exact-level curve inputs (53 rows), 22/27 unchanged direct curve inputs (52 rows), 24/27 native capacity fields (58 rows), 25/27 direct AP fields (59 rows), six ordinary ballistic primary arithmetic references (11 rows). Prior six pistol comparisons and 10mm timing remain unchanged. No definitive or provisional owned grade; no reviewed reference grade. All 21 native pending numeric values reproduced, no new candidates; inactive candidate remains 41 pending, zero approved. Active release unchanged. See [docs/archive/PHASE7.3.7.md](docs/archive/PHASE7.3.7.md) and `reports/phase7.3.7/`.

Phase 7.3.8 adds native legendary evidence for all 44 types/150 occurrences, with 40 types/142 occurrences carrying isolated numeric evidence, 38 occurrence-level field projections and both Polished fourth-star curves. 150 raw target/slot matches, 143 stricter static matches, zero verified legal compatibility. Existing 41 pending claims unchanged: 21 exact values reproduced plus seven parameter corroborations, 13 unresolved, zero approved. See [docs/archive/PHASE7.3.8.md](docs/archive/PHASE7.3.8.md) and `evidence/phase7.3.8/`.

Phase 7.3.9 adds an exact reviewed-owned configuration bridge and fixed-cohort `weapon:grade` command, 24 descriptive native metric bands, 3 display-only capacity bands and direct native comparisons on 59/61 rows. Full grades remain zero; no candidate claims promoted. Combined native run 3.23s on Linux. See [docs/archive/PHASE7.3.9.md](docs/archive/PHASE7.3.9.md) and `reports/phase7.3.9/`. Complete actual reviewed full role model/benchmark and exact owned configurations or proved invariance before acceptance. No default substitutions or publication bypass, mandatory gameplay or new preparatory phase. Do not start Phase 7.4.

## Anti-stagnation rules

- One active deliverable: first real reviewed calculation, then first real grade. Avoid another broad diagnostic/worklist, speculative architecture, UI redesign, database migration, automatic updater or armor implementation unless necessary for the active gate.
- Before changes, record baseline and one testable acceptance outcome. At the end, show actual output, verified grade delta, reference-only output separately, tests, unknowns, and next smallest dependency. Do not mark a gate complete on synthetic success.
- If two consecutive increments deliver no new validated real numeric calculation or supported grade, stop adding infrastructure. Identify the bottleneck, compare a simpler approach (existing extractor, targeted external decoded export, controlled measurements), and ask for only the specific missing evidence if necessary. Do not create extra subphases to disguise blockers.
- Existing tools first; native adapters are justified by concrete missing functionality only. No automatic installation or execution of unpinned third-party code. Static ESM/curve data does not prove server behavior; independent lineage, schema and formula review matter; gameplay validation is optional for theoretical metrics.
- Keep all raw game assets, inventory and user state local and ignored. Source lock records unverified revisions explicitly; never redistribute proprietary assets or copy incompatible third-party code. Preserve publication, override, history and safety gates. SCRAP remains disabled; SELL/SCRIP shadow-only. No Phase 7.4 expansion.

## Repeatable checkpoint template

Every future development delivery appends a row to this table and updates the scoreboard with outputs from the actual cohort. Include a link/path to aggregate evidence and test logs. Use explicit `blocked` rather than guessed values; list separately any new reference-only or provisional results. Keep history.

| Checkpoint | Real calculation / grade delta | Definitive grades | Tests | Evidence / next blocker |
|---|---|---:|---|---|
| 7.3 preview | Synthetic only | 0/61 | 270 Node | `reports/phase7.3/`; missing approved knowledge |
| 7.3.1 | Observed mode resolution; no grade | 0/61 | 280 Node | `reports/phase7.3.1/`; mechanics |
| 7.3.2 | Card conditional observations; no grade | 0/61 | 290 Node | `reports/phase7.3.2/`; underlying data |
| 7.3.3 + 7.3.4 handoff | Live static curve linkage; no verified runtime formula or grade | 0/61 | 290 Node + 20 Python | `reports/handoff/`; exact field/mod interpretation and real vertical slice |
| 7.3.4 reference calculation | Native capacity 12→48 (+300%); candidate cycle 195.49→284.16 (+45.36%); 1 reference comparison, 0 grade delta | 0/61 | 295 Node + 24 Python; build pass | `evidence/phase7.3.4/`; exact archive override, versioned independent decode, matched runtime measurements and reviewed anchors |

| 7.3.5 validation | 52 pistol roots / 89 linked OMODs traced; observed-input candidate 190.60→277.06; same +45.36%; no grade delta | 0/61 | 296 Node + 25 Python; baseline Windows 295 Node | `evidence/phase7.3.5/`; fresh standard card/context, matched timing, independent decode and anchors |

| 7.3.6 ESM-first | Six default/Quad capacity comparisons, four candidate endpoint pairs, gated real-reference scoring route; no grade delta | 0/61 | 301 Node + 26 Python; build pass | `reports/phase7.3.6/`; review exact role criteria, legality, benchmarks and publication evidence |

| 7.3.7 native bases | 27 exact identities/traces, 23 curve-bearing types, 6 primary ballistic arithmetic references, 21 existing native candidate values reproduced; zero grade delta | 0/61 | 310 Node + 31 Python; build pass | `reports/phase7.3.7/`; complete role models, exact legal/owned configuration and reviewed benchmarks/publication |

| 7.3.8 native legendary mechanics | 44 effects/150 occurrences matched, 142 isolated numeric occurrences, 38 field projections, both fourth-star curves, seven additional candidate parameter checks; no grade delta | 0/61 | 323 Node + 36 Python; build pass | `evidence/phase7.3.8/`; exact legal scope, stacking, criteria/benchmarks and owned mods remain |

| 7.3.9 inventory grading integration | 24 descriptive reference metric bands; 3 display-only capacity bands; 59/61 actual owned rows linked to direct native field comparisons; exact reviewed configuration bridge; no full grade delta | 0/61 | 331 Node + 36 Python; build pass | `reports/phase7.3.9/`; 3.23s Linux combined run; exact configuration and approved full-role benchmarks still required |

| 7.3 task completion | Actual 10mm two receiver × two magazine references for two rolls; best evaluated 249.13 / 372.62 DPS; 10 exact missing target links; no grade delta | 0/61 | 334 Node +38 Python Linux; 7.3.9 Windows 331+36 | `reports/phase7-tasks/`; targeted local extraction, timing/legality/benchmark review |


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
