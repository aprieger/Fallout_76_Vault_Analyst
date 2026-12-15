# Phase 7.3 — Specialized channels and unified candidate checkpoint

**Status: partial; no production promotion.** Ballistic checkpoint validated on Windows: 356 Node + 52 Python, 2.685 s acceptance. This increment was developed from that exact source archive. Current Linux build uses locked TypeScript 5.9.3 extracted from the supplied repository; Windows verification is pending. No GitHub push or additional native acquisition.

## Implemented

- `tools/game-data/reference_specialized.py` reuses existing pinned native snapshots, the original exact effect cohort, and three already acquired targeted AMMO/PROJ/EXPL batches. It traces 16 original weapon identities, 366 ordinary modification roots (169 without a local trace blocker), exact factory OMODs, conditional effects, two core-health perk links and the flamer's burn enchantment. All inputs have exact record or curve hashes; the serialized fixture is independently hash-pinned. `DAMS` is decoded as damage-type condition scaling using the pinned xEdit schema and exact linked condition-curve points, not added to outgoing damage. No change to previous snapshot pins.
- `weapon-specialized-engine.mjs` evaluates the same shared `candidateCycleDps` arithmetic. Independent CVT0 and DAMA channels use separate property 28 and typed property 77 operations; no DNAM fallback added. Shotgun curve is treated as aggregate and never multiplied by eight. Explosion curve alone is modeled; impact damage, radius falloff and runtime scaling are explicitly outside the scope. The flamer burn channel is traced but excluded. No gauss charge approximation or zero reload assumption for laser guns.
- Core-fed references use explicit full or half charge and 0/1 second startup sensitivities; these are independent reference scenarios, not actual in-game measurement. Native direct capacity and linked entry 125 are alternative representations, not two modifiers. Gatling Plasma ammo magazine +50% and Quad +300% are applied once under the two stacking hypotheses. The actual condition/charge behavior and Power User interactions remain unknown. Tesla automatic uses the native SET delay, applies typed damage adjustment only once, and labels fractional capacity flooring as a hypothesis. The heavy automatic cadence is inherited historical 9.1*speed, not live verified.
- Static root search retains exact factory child layout and all supported roots in relevant slots (receiver/capacitor, barrel, muzzle, magazine, feeder); deduplicates identical mechanical signatures within slots, retains native root population, prefers factory representative, searches Cartesian products of supported signatures. Other slots fixed. Distinct roots with same scoped operations are not proven interchangeable or craftable. Changed child slots, unavailable ammo/projectile conversions, unresolved enchantments, rank property 10 and unknown operations remain blocked. No certified global optimum.
- Additional legendary inputs: native Mutant's and Gourmand's curves (fixed declared mutation count or raw Gourmand actor value; non-ghoul scenario), Instigating native perk entry 167 +0.5 with type 96 target-health predicate (fixed high/low target health, not encounter average), existing Bloodied/Juggernaut's/Aristocrat's/Junkie's/Polished curves, fixed Furious stack and Last Shot hypotheses. Inactive effects tracked for no-ADS, no incoming damage, no healing, no VATS/criticals, no SPECIAL-derived buffs, no encumbrance and fixed condition. Two Shot allowed only aggregate single-projectile nonlauncher hypothesis, not shotgun or launcher payload; Explosive and Crippling remain unresolved. 124 effect-removal scenario comparisons independently re-optimize supported ordinary choices, legal marginal null.
- `weapon-unified.mjs` reads the pinned cache once via `reference_unified.py`, reuses the prior Expanded and Ballistic engines and new specialized engine. Verifies exact fixture equality for all three evidence scopes, aggregates grouped inventories only after matching identity/level/roll/count populations, rejects overlapping scoped results and nested grading promotions. Compact report retains best candidate per scenario/hypothesis, no cross-scope ranking or benchmark. No raw item IDs, private names, inventory paths or character data emitted. Detailed results remain available via separate existing commands.

## Numerical scope and coverage

All numbers are scoped sensitivities only. Factory / best evaluated DPS under additive percent scenario 1 (full cores, zero startup, high target/player health, 29k caps, zero mutations/addictions, fixed condition 100%):

| Reference | Factory | Best evaluated | Limitation |
|---|---:|---:|---|
| Tesla Rifle | 155.13 | 165.39 | Single-target direct energy, no arcs, SET delay and rounding hypothesis |
| Gatling Laser | 386.53 | 386.53 | Core shots and charge, spin-up; burning channel excluded |
| Ultracite Gatling Laser | 448.37 | 448.37 | Same scoped assumptions, independent native damage |
| Gatling Plasma | 453.23 | 563.94 | Physical and energy channels separate; core charge/health |
| Double-Barrel Shotgun | 137.07 | 180.68 | Aggregate eight-pellet curve; no per-pellet damage or resist |
| Auto Grenade Launcher | 266.18 | 332.73 | Explosion curve only; raw repeatable single-fire delay sensitivity |
| Broadsider | 155.19 | 364.77 | Explosion curve only; barrel/magazine interaction hypothesis |
| Missile Launcher | 177.07 | 390.60 | Explosion curve only; triple tube sensitivity |
| Minigun | 470.18 | 532.00 | Spin-up and historical cadence |
| Cryolator | 343.11 | 343.11 | Direct typed channel, no freeze/alternate projectile model |
| Flamer | 283.36 | 310.09 | Direct typed channel, native burn effect not included |
| Plasma Gun | 195.60 | 195.60 | Two direct channels; alternate barrel/condition models unresolved |
| Combat Shotgun | — | — | Factory rank property 10 unresolved |
| Laser Gun | — | — | Native reload animation field zero; no zero-time assumption |
| Ultracite Laser Gun | — | — | Same unresolved reload issue |
| Gauss Rifle | — | — | Charge, ammo consumption 3, intrinsic explosion unresolved |

Original acceptance: 61 weapons, 27 distinct types. 28 reference identities traced across unified engines includes four additional non-owned pistol references and excludes three named/melee references from these specialized models. 24/28 references have numerical candidates (20/27 original types); 15 original types have at least one complete-roll sensitivity. The 35/61 scoped rows are disjoint: pistol 2, ballistic 8, specialized 25. Original remaining without scoped complete-roll: 26. General supplied 3.1 export: 62 rows, 36 scoped, same 26 remaining. Both original Polished rolls now have complete-roll sensitivity; Broadsider Aristocrat's / VATS Enhanced / Intelligence / Polished is 547.16 versus 766.02 in declared scenarios (explosion-only, not total attack damage). Prior LMG unchanged. No definite/provisional full/reference-reviewed grade or approved claim: 0/61 and 0/41; target 55/61 unchanged.

## Reproduction / Windows validation

Retain the pinned local `knowledge-cache` and original 3.02 export. New Python decoder reads the existing three targeted files by exact previous names. No new extraction is needed to reproduce this increment.

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
node weapon-specialized.mjs $cache --acceptance $original | Set-Content -Encoding utf8 specialized-acceptance.json
if ($LASTEXITCODE -ne 0) { throw 'Specialized acceptance failed' }
node weapon-unified.mjs $cache --acceptance $original | Set-Content -Encoding utf8 unified-acceptance.json
if ($LASTEXITCODE -ne 0) { throw 'Unified acceptance failed' }
Measure-Command {
    node weapon-unified.mjs $cache --acceptance $original | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Unified acceptance failed' }
}
node weapon-unified.mjs $cache --general $inventory | Set-Content -Encoding utf8 unified-general.json
if ($LASTEXITCODE -ne 0) { throw 'Unified general failed' }
```

369 Node + 52 Python = 421 tests passed on Linux. 530 new specialized candidate records, 834 independently recomputed DPS records (including repeated factory/best records), maximum absolute floating discrepancy 1.14e-13, no channel sum discrepancies. Repeated specialized and unified reports are byte-identical. Ballistic and Expanded output byte-identical to prior acceptance artifacts; legacy grading byte-identical to 7.3.9 report. Linux standalone specialized 1.71 s, unified acceptance 2.03 s, unified general 2.10 s. Windows requirement <=5 s not yet established for this increment. Existing production dataset and compiled TypeScript runtime unchanged; new JS engines are explicit CLI-only candidate preview. No npm network install was required locally; bundled locked compiler used.

## Next work and blockers

- Do not confuse breadth of numerical coverage with acceptance progress. Prioritize a first reviewable exact legal optimized-potential model and an independently calibrated sustained-DPS role benchmark now, rather than extending sensitivity hypotheses indefinitely. Need exact attachment legality (including COBJ, linked loose mods via OMOD LNAM, condition/dependent records, child slot selection and alternate ammo/projectiles); the existing cache lacks COBJ. Start with 10mm receiver 0052443F / magazine 0005EA58 and their LNAM 00524438 / 0030AB8C, plus all potentially superior legal alternatives, then repeat for broader scopes. Direct recipe match alone is not global crafting legality. Request narrowly filtered evidence only after determining required record linkage, not a full ESM dump.
- Resolve 26 remaining original complete-roll gaps, including Crippling, Explosive, shotgun and launcher Two Shot interactions, charged Gauss Rifle, laser reload timing, Combat Shotgun rank, Drill, All Rise, Bunker Buster exact named conversion. Core health/charge/Power User and spin-up, auto rate, ordinary capacity/reload stacking, condition scaling runtime and mitigation remain unresolved. Review existing evidence of known effects, do not count inactive effects as general combat contributions.
- No new knowledge approval, benchmark publication, production integration, installed grade, or disposal change. Keep SCRAP disabled; SELL/SCRIP shadow-only. Phase 7.4 remains gated. Preserve all historical acceptance snapshots. General 3.1 format support remains based on actual supplied export rather than universal exporter specification.
