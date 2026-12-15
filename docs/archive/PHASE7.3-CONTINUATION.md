# Phase 7.3 — Certification continuation (2026-12-15)

**Status: implemented and tested scoped mechanical increment; Phase 7.3 remains open.** Baseline is the supplied Certification ZIP, not an older GitHub revision. No remote edits, publication, Phase 7.4, GUI change, or disposal change. Historical documents/reports remain intact; this page supersedes their earlier progress and Windows-status statements. Snapshot 1.7.28.16, not a claim about the current live client.

## Evidence and implementation

- Verified all 21 manifest files (exact SHA256), the original 3.02 export `2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24`, and newer 3.1 export `6f3d7755b78c81b4eb97dadc5cc695419b041b59f1d206a5d71659cd0762938f`. Native master `d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed`; curve archive `e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606`. Original 61 rows, 27 identities, 44 effects, 150 occurrences, 2 fourth stars preserved. No new bulk acquisition requested. The original native handoff manifest is retained as `data/native-evidence-handoff-sha256.json` (not a change to the production knowledge release).
- `reference_acquired_10mm.py` reuses `reference_legality.py` and `reference_expanded.py` to validate the actual 62 COBJ records, 61 created identities, all 61 active/factory recipe-root links and all five new dependency payloads. Each root records raw learning method, route, condition, workshop, child-slot additions/removals, and mechanical trace. Recipe linkage is not player access or full configuration legality; both remain null. Native candidate population has 58/61 locally decodable direct-shot roots vs 45 previously. Recon 001F662D, reflex 001F6650, reflex circle 00524441 retain conditional/script blockers. Projectile-node and scope-display slots have no WEAP OMOD roots in the scanned data; same for dot/casing slots. Some very short barrels remove muzzle; no legal co-occurrence inferred. Untargeted roots remain unclassified. Bash-only grip operands excluded only in declared no-bash DPS scope. Local changed-layout decoding does not authorize optimizing those layouts.
- Two AMMO records have identical DATA/DNAM including zero ammunition damage field and default projectile ID 0001F277; two newly acquired override PROJ records have no linked explosion. The default projectile record itself is absent. Prime and Scorched conditional AVIF 00058D36 is present. Native Scorched Killer base damage operation is -20% (0xbe4ccccd), not -30%; Prime automatic attachment has a separate -30% base modifier. Prime receiver shared damage operand +35%, rate -10%, Scorched actor value +65; Scorched Killer conditional +50. Historical official 2025 combat release notes corroborate Prime damage/cadence interpretation (https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full); do not substitute historical values for pinned operands or infer independent approval. Exact operation offsets, types and raw values are in `10mm-acquired-native.json`. Conditional actor-value activation and runtime stage remain hypotheses.
- `weapon-expanded.ts`: new opt-in `evaluateAcquired10mm` admits 003C3457, 00470A07, 00470A08 for ideal direct hit, factory-fixed other slots. Prime rate multiplier applied after automatic speed SET or inverse manual delay, not certified runtime mechanics; non-Scorched target conditional inactive. Separate Scorched-target sensitivities use additive versus final multiply stage, coupled with other hypothesis choices; not independent factorial or physical bounds. Legacy factorial scenarios independently vary capacity, reload, and Last Shot stage. No manual Rapid modeling, no full attachment Cartesian proof, no benchmark. New trace completeness guard detects missing operation offsets. `weapon-certification.mjs` and `weapon-unified.mjs` use `--continuation`; old invocation retains historical output. New CLI re-decodes native pins and requires exact parsed fixture equality. `reference_unified.py` shares existing cache load.
- `reference_crippling.py`, `weapon-ballistic.ts`, `weapon-specialized-engine.mjs`: the shared PERK 001E6849 has entries 35,115,130, each with two Medic keyword 001F109B conditions (560,682). The Crippling OMOD adds limb keyword 001E6D6C, curve 004E7248 has 50 points of magnitude across its domain, linked AVIF 001EF5D9 is not acquired. Traced factory and admitted candidate OMODs for Railway, Tesla and AGL do not add Medic; other retained effect IDs checked. In explicitly fixed target-health, no limb feedback/Tormentor/perks/buffs/healing scope the shared Medic entries do not activate and separate limb damage is not credited to target-health DPS. Not an assertion that Crippling is generally zero, and no approval. No other weapon families admitted by this exception. Unknown effects still abstain. Native proof fixture `crippling-native.json`. Three newly scoped rolls:
  - Railway Rifle: Two Shot/Crippling/Perception, 557.64 direct-channel DPS under both listed scenarios. Aggregate perfect hits, no pellet allocation/mitigation proof.
  - Auto Grenade Launcher: Furious/Crippling/Durability, 332.73 and 452.51 modeled DPS, fixed stacks and explosion curve only; not a dynamic encounter average.
  - Tesla Rifle: Instigating/Crippling/Agility, 248.09 and 165.39 modeled single-target DPS, different fixed target-health contexts; chains excluded.

## Numerical results (observed model alternatives, not bounds)

| Case | Prior best range | Updated best range | Common winning receiver:magazine |
|---|---|---|---|
| Standard | 336.17–341.60 | 336.17–341.60 | 0052443F:0005EA58 |
| Quad | 465.78–481.70 | 465.78–481.70 | none |
| Executioner's/Vital inactive | 336.17–341.60 | 336.17–341.60 | 0052443F:0005EA58 |
| Executioner's/Vital active | 470.64–478.24 | 470.64–478.24 | 0052443F:0005EA58 |
| Quad/Last Shot | 467.72–483.37 | 467.72–483.37 | none |
| Rapid | 334.48–359.30 | 341.18–364.99 | 00470A07:0005EA58 |
| Swift | 354.55–359.80 | 354.55–359.80 | 0052443F:0005EA58 |
| Anti-Armor (zero DR) | 336.17–341.60 | 336.17–341.60 | 0052443F:0005EA58 |

64 factorial cases, 7,336 calculations (+1,232), 917 robustness records (+154), six common winners; Quad and Quad/Last Shot unresolved. Seven cases now have 126 candidate pairs each, Rapid 35. Scorched sensitivities: standard 450.88–516.75, Quad 595.10–709.96, active Executioner's/Vital 563.61–708.14. These are sampled hypotheses, not proven intervals. All candidates remain grade null, productionEligible false. No grading criterion, benchmark, production release, holdout or review status fabricated.

## Independent review packet / first-grade blockers

The concrete review subjects below are proposed, not approved claims. Native fixture plus integrated numerical report are the review material. Review and version them through the existing knowledge system; don't mark them approved based on this report.

| Review subject | Evidence and exact remaining condition |
|---|---|
| 10mm complete ordinary population | 61 recipe-linked roots; audit child/parent dependencies incl removed muzzle, untargeted roots, appearance CTDA, and three unresolved scopes. Prove legal combinations or a reviewed invariant bound. No proof that receiver/magazine-only search is a global optimum. |
| Native direct timing | Verify 9.1 auto rate and manual/automatic speed composition, animation and reload conventions; exact Prime rate stage, integer capacity rounding, separate capacity/reload interactions. Retain Quad competing winners until resolved. |
| Direct damage and projectile | Review property 28 vs 106 stages, Last Shot base vs adjusted, and AVIF activation; default projectile 0001F277 is absent. Verify whether it changes direct ideal-hit mechanics; only request targeted dependency if material. Suppressor/Scorched override records acquired. |
| Crippling | Review shared perk keyword gating and separate limb/health behavior for fixed direct-health context. AVIF 001EF5D9 not acquired. No general limb feedback, Tormentor or crippled-target mechanics inferred. |
| Benchmark | Predeclare role and scenario (e.g. ballistic automatic pistol, ideal direct hits, zero resistance, fixed non-Scorched target, no player buffs/criticals/VATS; semi-auto separate unless comparability justified). Use sustained DPS only, 100%. Select externally defined legal calibration configurations before evaluating, retain independent holdout. Candidate 10mm calculations are review inputs, not upper/lower anchors. No independent benchmark or threshold calibration available. No arbitrary anchor, owned-best normalization or pseudo-holdout. |
| Grade bridge | Existing production `weapon-evaluation.ts` requires `matchesNativeDefault` and exact installed owned reference, complete config fingerprint. Existing `knowledge-claims.ts` restricts reviewed production reference legality to factory defaults. Extend to explicitly reviewed legal optimized populations before assigning optimized-potential grades; do not bypass gates or require ordinary installed information for future potential. This increment deliberately leaves production bridge unchanged. |

55/61 remains the gate. No real definitive grade delivered because complete legal optimization and independently approved mechanics/benchmark are missing. No reviewed holdout: 85% exact and 95% within one grade unmeasured. Do not proceed to Phase 7.4. Existing grade threshold proposals unchanged, not calibrated. This increment was focused on available 10mm evidence and three Crippling rows rather than inventing approvals. Seven original reference families still lack scoped numerical reference calculations: Gauss Rifle, Laser Gun, Ultracite Laser Gun, Combat Shotgun, Drill, All Rise, Bunker Buster. Of the 23 remaining rows, effects overlap: Two Shot 6, Explosive 5, Crippling 5, Rapid 3; these counts are occurrence context, not all causal blockers. Continue projectile allocation/explosion and specialized timing, then expand reviewed legal optimization. Anti-Armor resistance and Furious accumulation, Last Shot/Quad and Polished activation remain outstanding for full certification. No runtime observation universally required; request only precise missing evidence when genuinely necessary.

## Validation and acceptance checklist

- [x] All evidence pins and both inventory hashes validated; original cohort preserved.
- [x] Existing 62 recipes and all five new dependencies integrated; local traces extended.
- [x] 38/61 original and 39/62 general scoped rows; 20/27 original numerical reference types; 24 including additional pistols; both fourth-star scoped calculations retained.
- [x] 379 Node + 63 Python = 442 tests passed, including 8 added; no failures. Initial new completeness test found a missing-operand check, fixed and rerun. Full build/semantic validation passed with available TypeScript 5.8.3, Node 22 on Linux. Locked npm ci offline failed ENOTCACHED (5.9.3), lockfile unchanged. Prior Certification Windows locked validation passed, not current increment.
- [x] All three legacy Certification/unified original/general output objects match supplied prior Windows results; no change to legacy defaults.
- [x] New representative acceptance CLI wall time 3.24 s Linux including re-decoding and hash verification; Windows performance unverified.
- [x] Production recommendation engine, state/history, protections, release and disposal settings unchanged; tests pass. SCRAP off, SELL/SCRIP shadow-only.
- [ ] Current Windows locked build/test and representative performance.
- [ ] Complete legal optimization, exact mechanics review, benchmark approval, first definitive grade, 55/61, independent holdout (85% exact, 95% within one).
- [ ] Phase 7.3 completion/release acceptance; no Phase 7.4.

## Windows validation (PowerShell)

Extract the source ZIP into a separate clean directory; copy the supplied native handoff `knowledge-cache` to its root (do not merge unknown evidence files). Keep private exports outside Git. Set these paths to the original and newer supplied files, not the live export in place of original. No extraction command is required.

```powershell
$cache = Join-Path (Get-Location) 'knowledge-cache'
$original = 'C:\private\itemsmod(7).ini'
$inventory = 'C:\private\itemsmod(2)(3).ini'
Get-FileHash $original,$inventory -Algorithm SHA256
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
node weapon-certification.mjs $cache --continuation > certification-integrated.json
node weapon-unified.mjs $cache --acceptance $original --continuation > unified-continuation-acceptance.json
node weapon-unified.mjs $cache --general $inventory --continuation > unified-continuation-general.json
(Measure-Command { node weapon-unified.mjs $cache --acceptance $original --continuation | Out-Null }).TotalSeconds
```

Expected 442 tests, 7,336 factorial calculations, 38/61 and 39/62 scoped; no definitive grades. Compare parsed JSON objects (PowerShell redirection may add BOM). Prior CLI without `--continuation` remains valid and deterministic. No local private state should be overwritten. Do not add cache, INIs or output reports with private details to Git. Source archive includes compiled output and derived evidence only. Incremental patch is against the exact supplied source ZIP contents; review before applying. Full output and logs shipped separately.
