# Phase 7.3 — Ballistic and exporter compatibility checkpoint

Date: 2026-12-14 (user's Windows project context). Baseline: Expanded checkpoint, validated on Windows with 398/398 tests, expanded 2.1254515 s, legacy 1.6829147 s. This is a read-only primary-channel sensitivity extension; not final acceptance. No GitHub writes, no approved claims, no release activation.

## Implemented

- `tools/game-data/reference_ballistic.py`: uses the existing pinned snapshots, exact default templates and exact-level CVT0 curves. Six new references (Railway Rifle, Submachine Gun, 10mm SMG, LMG, Hunting Rifle, Lever Action Rifle). Retains all exact receiver-target roots in existing default slots, traces included operations, records added/removed child slots instead of treating those roots as legal. Uses the existing expanded choice decoder with an opt-in ballistic scope (same-ammo SET, speed ADD, secondary/bash and equip-slot operations outside primary-channel ideal scenario; no changes to the older decoder's default behavior). No COBJ snapshot available. Other slots remain factory-fixed; 10mm SMG collection alternatives only traced, not selected; SMG null-keyword operation not certified; Railway intrinsic stagger EITM 002404C4 identified, EFIT layout unresolved. No assertion of full damage or crafting legality.
- `weapon-ballistic.ts`: reuses `candidateCycleDps` and `percentFactor`; 250 ordinary nonlegendary candidate evaluations over two hypotheses. Native auto speed ADD for Railway (1-.5), SET for SMG (.8248), native base speed for 10mm SMG and LMG. Historic 9.1 × speed cadence, ideal full magazine cycle; raw native reload duration / reload-speed factor. Bolt and sequential timing remain sensitivity values using rounded .3/s and .5/s respectively. Rapid unsupported on bolt/sequential/manual weapons. No fractional magazine rounding invented; those combinations abstain.
- Conditional damage sensitivity from existing native Bloodied, Juggernaut's, Aristocrat's, Junkie's and Polished curves. Exact points or explicitly linear interpolation within domain only; outside domain abstains. Evaluate the complete roll with fixed scenario values, not inferred character data. High context: health fraction 1, health points 300, target fraction 1, caps 29000, addictions 0, condition ratio 1, Onslaught 0. Low context: health fraction .2, points 60, target .25, caps 29000, addictions 5, condition ratio 2, Onslaught 9. Polished assumes player equipped and worn keyword conditions active (xEdit CTDA 828 GetIsPlayer, 682 WornHasKeyword), constant condition over cycle; no durability-loss model. Native curves: Bloodied 0.2→130%, 1→0%; Juggernaut raw health 0→0%, 1000→100%; caps 29000→50%; addictions 5→50%; Polished 1→0%, 2→60%. Native actor-value units/curve semantics are candidate interpretations.
- Two Shot: exact property 106 +.75 and property 51 +1, primary aggregate applies bonus once and records two projectiles, no per-projectile distribution or damage mitigation certified. Furious: native entry 190 cap 9, entry 189 raw float .01 with actor-value parameter 006C3172; historical publisher 5% per stack used only as explicit fixed-stack scenario (0 or 9), not as a proven runtime mapping. No accumulation/decay/reset model. Crippling withheld because the common perk contains an attack-damage entry as well as limb entries. Anti-Armor, Vital, Lucky, Inertial, Intelligence, Perception, Basher's, Ghost's, Stalker's and Nimble explicitly inactive only in stationary, no kill, no VATS/crit, no sneak, no bash, no player buffs, zero-resistance, perfect-hit primary-channel scenario. Inertial property 116 linkage not fully decoded; no AP-limited attacks. Other effects unsupported, not zero.
- 144 isolated-effect scenarios across six references and two contexts, 5,856 isolated candidate evaluations; 684 additional candidate evaluations on eight exact original rolls; 36 removal counterfactual entries with separate optimization; no legal marginal. 6,790 total arithmetic checks excluding counterfactuals, max independent floating point difference 5.69e-14. No definitive grade, no benchmark promotion.
- `weapon-ballistic.mjs`: separate strict acceptance and general CLI; verifies original SHA plus effect cohort, regenerates evidence from pinned snapshots, compares exact compact sorted JSON to checked-in native evidence fixture. No raw item rows/character names/item IDs emitted. Full output can be large (~5 MB); aggregate coverage report supplied separately.
- `importer.ts`: 3.1 supported alongside 3.02, schema label `iom-3.1-v1`. Actual exports have same row field sets. New observed flag 6 recognized as weapon only for exact/normalized singleton weapon match; ambiguous/unknown flag remains unknown; 3.02 behavior unchanged. Existing flags/protection handling retained. Actual newer export parsed 62 weapon rows, 3 scoped pistol and 8 scoped ballistic results; no substitute for acceptance. No comprehensive 3.1 format specification or Windows UI manual validation; new version acceptance is limited to observed schema and existing row validation.

## Results (primary-channel DPS sensitivities, nonlegendary)

| Weapon | Factory | Best additive | Best compound |
|---|---:|---:|---:|
| Railway Rifle | 280.14 | 318.65 | 318.65 |
| Submachine Gun | 323.40 | 362.93 | 359.27 |
| 10mm SMG | 265.65 | 359.00 | 359.00 |
| Light Machine Gun | 397.31 | 598.17 | 592.48 |
| Hunting Rifle | 71.73 | 100.57 | 100.57 |
| Lever Action Rifle | 79.32 | 107.08 | 107.08 |

The last two rows use unverified bolt/sequential timing. These results are not a cross-weapon rank or global optimum. Hypotheses are composite alternatives, not exhaustive physical bounds. No new peer benchmark is approved; role comparability and independent calibration remain blocked.

Original scoped primary-channel complete-roll rows: 8 (new ballistic scope); previous 2 pistol rows are disjoint, so total 10/61 with scoped calculations of varying certainty; 0 definitive optimized, 0 installed, 0 full provisional, 0 reviewed reference. The two Polished owned rows are LMG and Broadsider: LMG now has a scoped four-star calculation (Junkie's / Inertial / Lucky / Polished); Broadsider still blocked by launcher model. No grade promotion or authorization of disposal. Knowledge review ledger remains 21 reproduced, 7 corroborated, 13 unresolved, 0/41 approved.

## Evidence and corroboration

Native version 1.7.28.16, master SHA d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed, curve archive SHA e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606. Original inventory SHA 2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24. Existing native snapshot validations reused. No new native extraction. xEdit pinned FO76 blob bb9291f21342197a56045a8586374fb5278fb8ce, retrieved again for condition and perk entry names. External evidence is corroboration only, not live patch certification or independent approval.

- https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas
- https://fallout.bethesda.net/en-US/news/fallout-76-ghoul-within-release-notes (2025-03-18, historical Furious behavior)
- https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full (2025-09-02, historical damage and modifier balance)
- https://fallout.fandom.com/wiki/Fallout_76_legendary_weapon_effects (secondary Two Shot)
- https://nukesdragons.com/fallout-76/db/weapons (secondary rounded timing)
- https://nukesdragons.com/fallout-76/db/weapons/railway and https://nukesdragons.com/fallout-76/db/weapons/submachine-gun (secondary scoped data)

## Regression and performance

Linux Node 22.16.0 / pinned TS 5.9.3 compiler reused, semantic build passed; 356/356 Node tests (10 new), 52/52 Python tests, total 408/408. No new clean npm ci on Linux. Actual original Expanded JSON byte-identical to previous Expanded results; legacy grading JSON byte-identical to phase7.3.9. New ballistic JSON byte-identical on repeat. Linux wall times: ballistic acceptance 1.58 s, ballistic general 1.42 s, expanded general 1.44 s, expanded acceptance 1.54 s, legacy 1.31 s. These are single measurements, not a benchmark distribution. Windows pending for this checkpoint.

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
node weapon-ballistic.mjs $cache --acceptance $original | Set-Content -Encoding utf8 ballistic-acceptance.json
if ($LASTEXITCODE -ne 0) { throw 'Ballistic evaluation failed' }
Measure-Command { node weapon-ballistic.mjs $cache --acceptance $original | Out-Null; if ($LASTEXITCODE -ne 0) { throw 'Ballistic evaluation failed' } }
# Optional: set $inventory to a current v3.1 export, not the acceptance fixture
node weapon-expanded.mjs $cache --general $inventory | Set-Content -Encoding utf8 expanded-general.json
node weapon-ballistic.mjs $cache --general $inventory | Set-Content -Encoding utf8 ballistic-general.json
```

## Execution checklist

| Task | State |
|---|---|
| A ordinary modifiers | Partial: same-ammo SET, auto speed ADD, fixed other-slot traces. Runtime stacking, rounding, child dependencies and ammo conversion unresolved. |
| B 10mm optimum | Partial, unchanged; full COBJ legality outstanding. |
| C pistol references | Six sensitivities unchanged; timing unresolved. |
| D benchmark | No new benchmark. Need comparable scenarios and independent review; do not normalize using these mixed sensitivities. |
| E legendary | Five conditional curves, fixed-stack Furious, aggregate Two Shot, scenario-inactive effects; one four-star complete-roll sensitivity. Other activation, mitigation and dynamic effects unresolved. |
| F roles | Six additional ballistic references; energy/core/shotgun/launcher/melee/special cycles remain. |
| G general import | 3.1 observed schema now accepted; local CLI candidate output; no new GUI grading integration. |
| H publication | Outstanding; approved claims 0/41; release and production behavior unchanged apart from accepting observed 3.1 schema. |
| Windows | Expanded passed; new checkpoint validation pending. |
| Final acceptance | 0/61 definitive, 55 required; Phase 7.3 stays open. |

Next: close full crafting legality with targeted COBJ records that create or attach the specific blocked OMODs, if needed; cache lacks COBJ and animation assets, so targeted acquisition may be needed after exact dependency identification. Do not require another broad ESM extraction. Prioritize energy/core and Tesla models (large original coverage), launcher curves, damage channel and resistance interactions, then reviewed comparable benchmarks. Continue independent claim review and do not infer approval from the user's approval to continue implementation. SCRAP disabled; SELL/SCRIP shadow-only. No Phase 7.4.
