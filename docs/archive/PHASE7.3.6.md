# Phase 7.3.6 — ESM-first theoretical evaluation

**Status:** partial implementation; first definitive grade still blocked. Baseline: supplied Phase 7.3.5 repository ZIP, reconstructed local Git tree; remote not verified or changed. App version 0.6.0. See PHASE7.3-REMAINING.md for remaining milestones.

## Delivered

- Adopted user-approved ESM-first methodology: gameplay validation optional, not a grading prerequisite. Preserve empirical observations separately and do not equate theoretical throughput with combat DPS.
- Targeted FO76 decoder `tools/game-data/reference_pistols.py` resolves six native ballistic pistol templates at maximum eligible EILV level, CVT0 exact point, default OBTS and recursive OMOD chains, relevant properties, projectile count, AP modifiers and Quad target/attach-point matches. Reject unsupported chains. Reuses existing snapshots, curve normalizer, arithmetic and cycle model. xEdit FO76 definition pinned to commit `063dd7521543617a84bfb998fe2664d6ed3aa59a` (EILV line 6927, APPR line 6978); https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas. ESM source SHA-256 `d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed`; full hashes and offsets in reference-result.json. No new data acquisition.
- `native-default-references.ts` pins exact native root mods; knowledge validator recognizes only matching reviewed native configurations and permitted source evidence. Added scoped magazine capacity multiplier property. `weapon-evaluation.ts` shares existing synthetic mechanical/scoring path with an isolated real reviewed reference evaluator; synthetic isolation preserved. Real plans must match an approved scenario's exact canonical plan binding (`reference-plan-v1:`); this design reuses existing scenario assumptions rather than expanding the schema. Independent review remains required. Production inventory adapter and action policy unchanged.
- Complete inactive candidate release `7.3.6-esm-first-candidate.1` under `data/release-candidates/7.3.6-esm-first/`: 21 new pending claims (six each damage/capacity/projectiles, two unmodified AP, one Quad multiplier), 41 total pending, no approved claims or benchmarks/models. Pending native source reuse review and provisional methodology; direct snapshot facts can use one native lineage in this proposed method, not a relaxation of existing approved methods. Exact approved scopes require new IDs; no draft-scope promotion. Existing release `7.2-knowledge.1` untouched. Isolated publish/rollback exercised; no user state or live publication changed.

## Actual numerical outputs

| Reference | Level | Nominal damage | Capacity standard → Quad | Unrounded AP | Nominal damage/mag standard → Quad |
|---|---:|---:|---:|---:|---:|
| 10mm Pistol | 45 | 77 | 12 → 48 | 15 | 924 → 3696 |
| Pipe Pistol | 50 | 66 | 12 → 48 | 11.70 | 792 → 3168 |
| .44 Pistol | 45 | 161 | 6 → 24 | 18 | 966 → 3864 |
| Western Revolver | 50 | 194 | 6 → 24 | 22 | 1164 → 4656 |
| Pipe Revolver | 50 | 171 | 6 → 24 | 14.40 | 1026 → 4104 |
| Single Action Revolver | 50 | 218 | 6 → 24 | 28.80 | 1308 → 5232 |

All are native default template references, not resolved owned configurations. Quad uses isolated +300% capacity; static attachment/target match is necessary but not sufficient for legal compatibility. No second capacity application of linked ammo-health perk. AP uses one supported direct MUL+ADD factor with zero additive term where applicable; runtime rounding not asserted. Damage is nominal single-projectile curve value, not mitigated enemy damage. Only 10mm has theoretical cycle result 195.486 → 284.162 (+45.36%); remaining five lack supported timing interpretation. Four candidate endpoint pairs across six standards: damage 66–218, capacity 6–12, damage/mag 792–1308, damage/AP 5.1333–11.875. Real endpoints, not calibrated benchmark anchors; selected max-level templates span levels 45–50 and are not exhaustive role peers.

## User evidence

`evidence/phase7.3.6/user-validation.json` preserves redacted aggregate facts and hashes. Fresh standard 10mm and both named original rolls display 77, versus original named rolls 75.075. Cause remains unknown. Standard screenshot has exact default mods, 12 capacity, 15 AP and displayed rate 43. Fresh export 3.1 (1062 rows) is not accepted by pinned 3.02 importer; targeted observation only, no new cohort or importer change. VATS accuracy and exported display accuracy kept separate. Prior video timing is historical optional corroboration, not remeasured or used to fit model. User verified curve absent in both UpdateMain archives, present in Startup; entire runtime precedence not established. Local code 1.7.28.16/data 1.7.28.17 historical observations do not establish publisher-approved current patch; new cache has no buildInfo metadata and does not reverify that pair.

## Coverage and verification

| Metric | Before | After |
|---|---:|---:|
| Original definitive configuration grades | 0/61 | 0/61 |
| Provisional ranges | 0/61 | 0/61 |
| Reference capacity comparisons | 1 | 6 |
| Reference DPS comparisons | 1 | 1 |
| Reviewed reference grades | 0 | 0 |
| Verified compatibility | 0/150 | 0/150 |
| Weapon/effect matching | 61/61; 150/150 | unchanged |
| Fourth-star supported | 0/2 | 0/2 |
| Approved current claims/models/benchmarks | 0/0/0 | 0/0/0 |

Linux Node 22.16.0/global TypeScript 5.8.3: build/semantic validation passed, 301 Node + 26 Python tests passed (327 total, 0 failures). Locked compiler not used locally. User supplied Windows 7.3.5 locked install/build and 296/296 tests pass; 7.3.6 native acceptance outstanding. Real CLI rerun reproducible; fixed-time original weapon coverage and legacy aggregate byte-identical to baseline. Candidate validation and isolated publish/rollback passed; active manifest and legacy datasets unchanged. No remote changes, state migration, recommendations or disposal activation. Logs and actual numerical results in `reports/phase7.3.6/`.

## Remaining blocker and next action

First grade not delivered: need reviewed exact configuration legality, supported full role criterion plan, approved benchmark anchors and independent schema/operation/source review plus publisher current-patch gate. Candidate facts and numerical endpoint values cannot substitute for those approvals. Existing owned exports lack full installed mods; never infer defaults for original items. Proceed with existing ESM sources and candidate reference evidence, no more mandatory gameplay tests or bulk extraction. No Phase 7.4. Remaining milestones recorded separately. Preserve protection, overrides, historical state, SCRAP disabled and SELL/SCRIP shadow-only.

## Windows reproduction

Run `npm ci`, `npm run build`, `npm test`, `py -3 -m unittest discover -s tools/game-data -v`. Run `npm run weapon:reference -- .\knowledge-cache ORIGINAL_EXPORT_PATH` using original 3.02 inventory; omit inventory argument for reference-only. Validate candidate as described in README. Keep raw snapshots, curves, screenshots, exports and private state outside Git.
