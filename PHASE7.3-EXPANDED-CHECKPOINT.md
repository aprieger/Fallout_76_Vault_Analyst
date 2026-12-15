# Phase 7.3 — expanded sustained-DPS implementation checkpoint

Date: 2026-12-14. Baseline: Sustained source ZIP. Status: implemented candidate-only extension; Phase 7.3 open. No production release or remote repository changes.

## Implementation

- `tools/game-data/reference_expanded.py` decodes pinned native receiver/magazine trees and records other slots, hashes, raw operands, conditional/unsupported choices and linked enchantment evidence. Existing cache only, no new ESM extraction.
- `weapon-expanded.ts` uses the shared cycle calculation with explicit scenarios, expanded root combinations, two alternative stacking hypotheses, exact rolls and separately optimized counterfactuals. No reviewed scorer or disposal integration.
- `weapon-expanded.mjs` adds standalone, strict `--acceptance` and unrestricted supported-schema `--general` modes. The general mode is a local candidate preview, not a replacement for production evaluation. The existing importer supports the original v3.02 format; v3.1 remains unsupported.
- The six native reference weapons have quantitative factory and best-evaluated receiver/magazine comparisons. Other slots remain fixed, and the five non-10mm comparisons are timing sensitivities rather than verified DPS.
- 10mm: 15/19 receiver roots and 7/8 magazine roots produce 105 combinations per hypothesis for the standard roll, versus 12 before. Four automatic receiver roots produce 28 automatic combinations. Across six standard references and seven 10mm roll scenarios, 1,680 evaluations across both hypotheses, excluding counterfactuals and repeated cohort output. Ten effect-removal counterfactuals use separate optimization; legal marginal remains null.

## Evidence and explicit decisions

Pinned native patch 1.7.28.16, master SHA `d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed`. Original export SHA `2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24`. The xEdit FO76 definition was retrieved via exact GitHub blob `bb9291f21342197a56045a8586374fb5278fb8ce`, commit `063dd7521543617a84bfb998fe2664d6ed3aa59a`. It names property 106 DamageBonusMult, 25 IsAutomatic, 12 AmmoCapacity, 28 AttackDamage, 0 Speed, 4 AttackDelaySec, 76 ReloadSpeed. It distinguishes the two raw operands and SET/MUL+ADD/ADD functions, but does not prove runtime evaluation semantics. The duplicate ADD float is applied once in the candidate and both raw operands retained; Bethesda historical +35% Hardened notes and secondary receiver descriptions corroborate nominal bonuses, not a full runtime model.

Sources:
- https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas
- https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full (2025-09-02; historical balance notes)
- https://nukesdragons.com/fallout-76/db/weapons/10-mm (secondary, unpinned)
- https://github.com/SergeyVorobiev/F76Damage (historical auto cadence hypothesis, no code copied)
- https://nukesdragons.com/fallout-76/db/weapons (rounded secondary weapon timing)

Scenario: perfect physical hits, no resistance, no criticals, no VATS, no sneak, no bash, no buffs, no early reload, non-Scorched, fixed target HP. Automatic cadence modeled as 9.1 times native speed (historical hypothesis). Semi-auto uses native attack delay; Pipe Pistol uses raw 10-second reload, Pipe Revolver 3.3/s with raw 10-second reload, .44/Western/Single Action .6/s rounded rate and raw reload. Sequential and bolt timing not validated; do not rank the pistols on this basis. The candidate assumes no extra ordinary-round capacity from linked ammo-health enchantment; native linkage alone cannot establish interaction. Other slots fixed, target/slot evidence does not prove crafting legality. The two composite hypotheses combine additive vs compound capacity/reload percentages and base vs adjusted Last Shot damage. They are neither exhaustive independent factorial sensitivity tests nor physical bounds; differences cannot be attributed to any one mechanism. No independent approval or live-patch certification.

## Numerical results (DPS)

| Reference | Factory | Best additive hypothesis | Best compound hypothesis |
|---|---:|---:|---:|
| 10mm |195.49|341.60|336.17|
| Quad 10mm |284.16|465.78|478.97|
| Executioner's/Vital, 100% target HP |195.49|341.60|336.17|
| Executioner's/Vital, 25% target HP |293.23|478.24|470.64|
| Quad/Last Shot |285.64|467.72|480.63|
| Rapid 10mm (automatic only) |unknown|340.90|352.95|
| Swift 10mm |206.70|359.80|354.55|
| Anti-Armor 10mm (zero resistance) |195.49|341.60|336.17|
| Pipe Pistol (sensitivity) |65.78|122.80|119.01|
| .44 (sensitivity) |72.45|97.81|97.81|
| Western (sensitivity) |87.30|117.85|117.85|
| Pipe Revolver (sensitivity) |86.82|117.20|117.20|
| Single Action (sensitivity) |100.62|135.83|135.83|

Nonlegendary 10mm best under additive hypothesis: Vigorous receiver 0052443F, Swift magazine 0005EA58. It is a best evaluated pair, not a full legal optimum. All actual grades remain null. The descriptive peer normalization uses zero to highest evaluated standard reference (341.603 DPS), independent of owned rows, but mixed timing prevents calibration. It emits positions only, not grades or approved metric bands. The previous 10mm ceiling remains in the previous unchanged CLI only.

## Coverage and acceptance

Original cohort: 61 weapons / 27 identities, 150 effect occurrences / 44 identities, two fourth stars. Two original weapons have complete-roll scoped candidate scenarios, 59 unsupported by this expanded preview. 0 definitive optimized, 0 definitive installed, 0 provisional full, 0 reviewed reference grades. Target remains >=55/61. Existing 41 claims: 21 reproduced, 7 corroborated, 13 unresolved, 0 approved; this checkpoint does not change the formal review ledger. No full legal search, no independent review, no new production assessment. SCRAP disabled; SELL/SCRIP shadow-only.

## Validation

Locked TypeScript 5.9.3, Linux build passed, 346/346 Node tests (8 added), 52/52 Python tests, 398 total. Legacy inventory report byte-identical to phase7.3.9 baseline; 1.77 s Linux. Expanded original cohort preview 1.37 s Linux; exact repeat bytes identical. Previous checkpoint Windows: 390/390 and 1.6658952 s; this increment still requires native Windows validation. Existing local locked compiler reused; clean npm ci not rerun here. Tests cover independent arithmetic, auto timing, raw operand tamper, alternative stacking, exact scope, zero-resistance inactivity, counterfactual, privacy and CLI validation. No runtime gameplay verification claimed.

Windows PowerShell (from repository root, with existing cache and original export paths):

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
node weapon-expanded.mjs $cache --acceptance $original | Set-Content -Encoding utf8 expanded-acceptance.json
if ($LASTEXITCODE -ne 0) { throw 'Expanded evaluation failed' }
Measure-Command { node weapon-expanded.mjs $cache --acceptance $original | Out-Null; if ($LASTEXITCODE -ne 0) { throw 'Expanded evaluation failed' } }
Measure-Command { node weapon-inventory-grading.mjs $cache $original | Out-Null; if ($LASTEXITCODE -ne 0) { throw 'Legacy evaluation failed' } }
# Optional: any supported v3.02 export; not the historical acceptance cohort
node weapon-expanded.mjs $cache --general $original
```

## Master execution checklist

| Task | Status and next work |
|---|---|
| A Ordinary modifiers | Partial: decode known 106/25/12 plus timing and damage operations; resolve runtime order, ammo-health stacking and auto animation timing. |
| B 10mm optimization | Partial: 105 pairs/hypothesis; resolve COBJ/attachment restrictions, prime, other blocked receivers/mags and all impactful other slots. |
| C Six pistol references | Partial: six quantitative sensitivities, no new fully verified timing model. Resolve raw pipe reload and bolt/sequential reload. |
| D Cross-weapon calibration | Partial: descriptive peer population only; comparable scenarios and independent reviewed anchors needed. |
| E Effects | Partial: scoped Quad/Rapid/Swift/Executioner/Last Shot/Vital/AA candidates; AA resistance, crit cadence, remaining effects and both Polished rolls unresolved. |
| F Remaining roles | Not implemented this increment; prioritize ordinary magazine-fed native auto/rifle/heavy references, then special cycles. |
| G General inventory | Partial: local supported-schema candidate CLI with distinct strict acceptance mode; no UI/production integration and no 3.1 importer. |
| H Review/publication | Outstanding: evidence improved, no approval inferred; preserve release. |
| Windows regression | Previous checkpoint passed; this increment pending. |
| Final acceptance | 0/61 definitive, target 55; stay in Phase 7.3. |

Next: pursue independent mechanical evidence for automatic cadence, actual reload cycle and ordinary/legendary capacity stacking; validate attachment restrictions from existing snapshots or targeted missing dependencies only. Expand unrelated weapons in parallel when their specific data supports the calculation, not waiting for all pistol blockers. Do not substitute sensitivity values or descriptive normalization for reviewed grades.
