# Phase 7.3.8 — Native legendary mechanics, functional partial increment

**Status:** delivered reference-only calculations; complete legendary legality, stacking and owned grading remain open. App 0.6.0. No Phase 7.4. Baseline is the supplied Phase 7.3.7 ZIP (SHA-256 `276343526b1de7308541944ed75cb584206e7526b9d0449dcf273e0e60e9bd53`), reconstructed local Git tree `e8890162f12268f345b8e611c6a46ad0ab8995b1`, not a verified remote commit.

## Implementation

- `data/weapon-effect-cohort.json`: pinned 44 canonical effects and native OMOD identities, slot and grouped counts for the original 61 weapons/150 occurrences. Optional original export validation checks SHA-256 and exact grouped matching; no per-instance IDs or private names exported.
- `tools/game-data/reference_effects.py`: reuses existing seven snapshot loaders, pinned native source/curve hashes, base-template traces and exact curve linking. Recursively follows OMOD includes, ENCH/MGEF, PERK and CURV records; reads supported EFIT, CTDA, perk entry point parameters and native weapon operations. Missing records, unsupported layouts/operations and unknown context remain explicit. No fresh extraction or raw asset distribution.
- `weapon-effect-reference.ts`: uses existing TypeScript numeric operations for isolated native field projections, native actor-value magnitude responses and supported conditional perk calculations. Checks target/slot and default-template trace; named intrinsic restrictions, unresolved template keyword operations and unsupported stacking block stronger conclusions. No reapplication to observed inventory-card values. No production adapter, scoring weights or benchmark changes; no full damage model inferred from isolated parameters.
- `weapon-effect-reference.mjs`: local CLI with bounded execution and optional pinned cohort verification. `phase7-effect-reference.test.mjs` and `tools/game-data/test_reference_effects.py` cover supported and fail-closed behavior. Derived evidence and aggregate results in `reports/phase7.3.8/`.

## Actual native results

| Metric | Result |
|---|---:|
| Original weapon cohort | 61, unchanged |
| Native legendary effect identities | 44/44 types, 150/150 occurrences |
| Raw WEAP target keyword and legendary slot matches | 150/150 |
| Stricter default-template static matches | 143/150 |
| Isolated numeric evidence (union) | 40/44 types, 142/150 occurrences |
| Direct parameter evidence | 8 types, 44 occurrences |
| Actor-value parameter evidence | 17 types, 48 occurrences |
| Linked exact curve responses | 7 types, 25 occurrences |
| Constant enchantment responses | 4 types, 7 occurrences |
| Numeric perk parameters | 7 types, 37 occurrences |
| Actor-value dependent perk responses | 2 types, 7 occurrences |
| Occurrences with isolated field projections | 38 |
| Fourth-star curve coverage | 2/2, both Polished |
| Verified legal compatibility | 0/150 |
| Definitive/provisional owned grades | 0/61, 0/61 |
| Reviewed reference grades | 0 |

Evidence classes overlap; do not sum. The seven stricter static abstentions are three effects on All Rise, three on Bunker Buster and one on Submachine Gun (named constraints or unresolved keyword operation). Neither raw target/slot nor stricter static matches prove crafting legality, so the proposed >=143/150 legal compatibility target has NOT passed. Four trace-only effects are Ferals (1), Vampires (2), Ghosts (4), Glowing (1); selected snapshots do not establish their linked spell payload behavior.

### Examples, native scope only

| Effect | Observed native parameter / derived isolated result |
|---|---|
| Quad | Capacity ×4: 10mm 12→48, double barrel 2→8, flamer 100→400. Separate ammo-health perk +3 is not another capacity multiplier. |
| Rapid | Speed ×1.25, FullPowerSeconds ×0.75; not a general DPS or charge animation model. |
| Swift | ReloadSpeed ×1.150000006; not a measured reload duration. |
| VATS Optimized | AP field ×0.650000006; actual runtime rounding not asserted. |
| Vital / Lucky | Critical damage multiplier +0.5 / critical charge bonus +15 native units. |
| Two Shot | Shotgun projectile field 8→9, damage-bonus multiplier 1→1.75 independently; no total damage formula. |
| Anti-Armor | Entry point 37 function 14: at supplied native AV=50, resistance multiplier ~0.5; no equipped AV or stacking inferred. |
| Furious | Native +9 stack-limit parameter and AV-dependent operation; no runtime stack count assumed. |
| Bloodied | Exact curve knots x=0.2→130, x=1→0; no extrapolation or final damage-stage assertion. |
| Polished | 27-point curve; exact native x=1→0, 1.5→30, 2→60; both original fourth-star occurrences linked. Explicit AV and conditions required; owned durability/stacking unknown. |
| Hitman's / Steady | Native magnitude 25 when supplied condition true, 0 when false, null when unknown. |

Instigating native comparison type 96 is >= the stored float32 threshold 0.6000000238418579, whereas the export wording says above 60%. Preserve both; no rewriting observed evidence or claiming the exact runtime boundary at decimal 0.6. Executioner's threshold is linked GLOB `006BE8E3`, unavailable in the selected cache; conditional calculation abstains. No interpolation or extrapolation. Native AV magnitudes, raw curves, damage bonus fields and runtime damage are distinct. No stacking proof or combined owned weapon DPS invented.

## Existing claims and publication

Reproduced the 21 existing native pistol numeric values and corroborated seven additional candidate parameters (Bloodied, Rapid, Icemens, Cryologists, Pyro-Technicians, Poisoners, Hazmat radiation). Bloodied is a sampled curve knot; Rapid a native full-power time field; the five other effects are raw actor-value parameters with numerical correspondence, not verified AV units/activation or damage-stage semantics. Five compatibility and eight historical armor claims remain unestablished. This is 28 numerical/parameter checks, **not 28 approved claims**. `claim-review.json` and reproduction script document each existing claim. No new pending claims; candidate 41 pending, 0 approved. Active `7.2-knowledge.1` unchanged (20 pending, 0 approved), no approved benchmarks or models. Current-patch confirmation, precise scope, independent review, source/reuse and legal reference gates not waived. Gameplay validation optional; no new gameplay or bulk acquisition required.

Schema interpretation: xEdit FO76 definitions pinned commit `063dd7521543617a84bfb998fe2664d6ed3aa59a`, FO76 blob `bb9291f21342197a56045a8586374fb5278fb8ce` (EFIT 6562, CTDA 6647, perk structure 9667, MGEF 12501, entry points 4239), common blob `babc72f79b408c8be1909afb4a1c7f5e6c6c0fb5` (condition comparisons 3970–4000). Original source and archive hashes recorded in evidence. This is a local schema/parameter review, not independent confirmation of runtime behavior or source permission for publication.

## Verification

Linux Node 22.16.0/global TS 5.8.3: build and semantic validation passed; 323 Node + 36 Python tests passed (359 total, 18 new). Locked TS5.9.3 offline install failed ENOTCACHED; package lock unchanged. Prior native Windows acceptance was 7.3.6, not this increment. Fixed-time original weapon coverage, legacy evaluation, active release status and candidate validation byte-identical to 7.3.7; base and pistol reference outputs also unchanged. No state migration, override/protection changes, disposal activation, remote push or live game modification. SCRAP disabled; SELL/SCRIP shadow-only. Windows locked install/build/test and final <=5s representative acceptance remain outstanding.

## Windows reproduction

Retain original private `knowledge-cache` and original 3.02 export outside distributed source archive. Run from repository root:

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
npm run weapon:effects -- ".\knowledge-cache" "C:\private\itemsmod.ini"
```

Omit inventory argument for reference-only output. Reproduce evidence/claim review using direct Python decoder and fresh reference CLI JSON (redirect as UTF-8 without BOM; PowerShell 7 recommended):

```powershell
py -3 -S tools/game-data/reference_effects.py .\knowledge-cache | Set-Content -Encoding utf8NoBOM effect-evidence.private.json
node weapon-reference.mjs .\knowledge-cache | Set-Content -Encoding utf8NoBOM pistol-reference.private.json
node tools/research/phase7.3.8/reproduce-claim-review.mjs pistol-reference.private.json effect-evidence.private.json
```

## Next functional step

Phase 7.3.8 is partial, not accepted. Finish exact legal reference configuration and full contextual criterion/benchmark bundle for first reviewed grade, then wire real inventory grading in 7.3.9 only within supported scopes. Resolve installed mods or prove invariance over all legal configurations, model intrinsic restrictions, typed damage/conditional stacking and specialized role timing as evidence supports. Keep exact original 61 rows, distinguish reference/provisional/definitive coverage; ≥55/61 remains the target. No new prep phase, broad worklist or Phase 7.4. See updated ROADMAP, HANDOFF and remaining plan.
