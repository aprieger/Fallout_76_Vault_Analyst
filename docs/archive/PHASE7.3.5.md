# Phase 7.3.5 — validation increment (partial; grade gate blocked)

## Baseline and acceptance
Authority: supplied Phase 7.3.4 ZIP and its ROADMAP/HANDOFF, original private cohort and seven pinned native snapshots plus Startup curve ZIP from the consolidated upload. Local baseline commit reconstructed from the ZIP; no remote merge or push. Acceptance for this increment: reproduce the damage discrepancy from real data, trace the relevant modification chains, calculate a separate observed-input sensitivity using existing cycle math, and retain all grading/publication safeguards. The full 7.3.5 reviewed reference grade gate remains blocked.

## New evidence and actual calculation
User on 2026-12-12 inspected `misc/curvetables/json/player/damage/damage_universal_tier22.json`: present in `SeventySix - Startup.ba2`, absent in both `SeventySix - 00UpdateMain.ba2` and `SeventySix - 01UpdateMain.ba2`. This is user-attested, not a new archive parser result. Archive binary hashes and complete load order are unknown; no inference about other archives. `evidence/phase7.3.5/user-validation.json` binds the observation to the previously acquired source and curve hashes; it preserves the original decoder's unverified runtime precedence status. The same record captures the user's Windows log hash and successful npm ci, build, 295/295 Node tests (4.523 s), reference and coverage commands for **7.3.4**, not the new revision. No raw terminal log or private paths redistributed.

The existing decoder now follows 52 pistol-named OMOD roots (`mod_10mm_` case-insensitive prefix) and their recursive includes (89 unique records). This is a narrow name-based search, not a complete legal mod registry. Five direct damage-related operations found; no such operation in the default chain. FO76 xEdit schema pinned as in 7.3.4: property 28 AttackDamage; property 106 DamageBonusMult; function 1 MUL+ADD; function 2 ADD. Both raw value2 and curve links retained; no new runtime composition assumed. All five have null curve links.

| FormID | Property | Function | Value1 (rounded) |
|---|---|---|---:|
| 0027AC24 | DamageBonusMult | ADD | 0.35 |
| 0027AC25 | DamageBonusMult | ADD | 0.25 |
| 004709B1 | DamageBonusMult | ADD | 0.35 |
| 006B90D2 | AttackDamage | MUL+ADD | -0.20 |
| 0080FC13 | AttackDamage | MUL+ADD | -0.30 |

None directly encodes 0.975 or -0.025 in Value1. This does not rule out combinations, other fields, legendary/perk/actor state, or runtime effects. Exploratory scan of EPFD/EFIT first magnitude positions found no matching literal; it is not a complete perk/magic-effect decoder and is not used as negative evidence. Both original cards show 100/100 current/max health, same durability, AP and rate; secondary effects differ and installed mods remain unknown. No cause established. Fallout Wiki damage overview (https://fallout.fandom.com/wiki/Damage_%28Fallout_76%29) describes curve and modification contributions but does not validate this discrepancy or exact current patch.

The TypeScript sensitivity function consumes the existing aggregate cross-check only when exactly two rows, one per group, share positive damage and match capacity/AP/rate. It reuses `candidateCycleDps`; it never overwrites base damage, applies a second modifier, or publishes a claim. It returns null on insufficient/mismatched observations. Actual common display damage 75.07499694824219 / curve 77 = 0.9749999603667816, or -2.5000039633%. Under the same unvalidated timing model:

| Input | Standard | Quad | Relative change |
|---|---:|---:|---:|
| Startup curve 77 | 195.4861833 | 284.1617444 | +45.3615491% |
| Observed 75.07499695 | 190.5990210 | 277.0576895 | +45.3615491% |

Algebraic cross-check: D/(delay+reload/capacity). The common damage scalar cancels in the ratio; absolute cycle estimates change. This is sensitivity of one existing comparison, not a second independent reference configuration, measured DPS, or a grade. Neither timing convention nor ammo-health perk runtime semantics has been validated. No anchors or confidence fabricated. Code/data version distinction remains 1.7.28.16/1.7.28.17.

## Regression and coverage
Linux Node 22.16.0, global TypeScript 5.8.3; build and semantic validation passed. 296/296 Node, 25/25 Python (one additional test each). Original cohort coverage and fixed-time legacy evaluation byte-identical to 7.3.4. Windows locked compiler/build and 295 Node tests passed for baseline per user's log; updated revision and Windows Python/browser not yet run. No new dependencies, state migrations, knowledge publication, recommendation changes or Phase 7.4 work.

| Metric | Before | After |
|---|---:|---:|
| Definitive owned configuration grades | 0/61 | 0/61 |
| Provisional ranges | 0/61 | 0/61 |
| Reference comparisons / reviewed grades | 1 / 0 | 1 / 0 |
| Observed-input sensitivity calculations | 0 | 1 |
| Matched weapons/effects | 61/150 | 61/150 |
| Verified compatibility | 0/150 | 0/150 |
| Supported fourth-star contributions | 0/2 | 0/2 |
| Production scrap candidates | 0 | 0 |

## Smallest next evidence
Stop expanding static diagnostics. Capture one freshly crafted level-45 nonlegendary 10mm pistol with standard receiver, short barrel, standard grip, standard magazine, iron sights, no muzzle/paint, and no character damage perks/buffs if feasible. Record the visible installed mods, character perks/mutations/health, current client version, damage/AP/capacity and fresh export. This discriminates a persistent base-vs-curve discrepancy from the old character/export configuration. If feasible add Quad only to an otherwise identical second pistol, retain the same context, then capture five reload and firing-cycle trials as specified in PHASE7.3.4. Do not modify existing valued inventory merely to test. Independent xEdit decode with form version remains necessary; legal external benchmark anchors, full reviewed scoring plan and approval still required. Do not claim first grade until evidence permits. No more acquisition or diagnostic phase in lieu of this observation.
