# Phase 7.3 — Sustained DPS and complete-roll scenario checkpoint

**December 14, 2026 | application 0.6.0 | Phase 7.3 remains open | not a production scoring release.**

## Baseline and deliverables

Used the supplied `Fallout_76_Vault_Analyst(2).zip` as the exact local development baseline, rather than GitHub main. The archive contains the consolidated named-evidence implementation, pinned seven ESM snapshot files, curve archive and all four targeted acquisitions. The separately named historical reports specified in the continuation brief were not present under those exact names; equivalent task history and evidence are in `PHASE7.3-TASKS.md`, `evidence/phase7-tasks/targeted-named-evidence.json` and historical phase reports. No remote branch, push, or PR. No new acquisition or phase number. The original export is the project `itemsmod.ini` (SHA-256 `2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24`), not the newer `itemsmod(2).ini` 3.1 export; its SHA-256 differs. Both were inspected, original cohort verified at 61 weapons, 27 types, 150 effects, 44 distinct, two fourth stars. New export is not substituted and does not change importer support.

## Implementation

- `tools/game-data/reference_sustained.py`: reuses the pinned ESM/curve loader, OMOD decoder, exact default template and targeted record validators. Searches every native OMOD with the exact 10mm target keyword and the receiver or magazine attach point, rather than selecting only two convenient roots. Traces unconditional includes, child-slot equality, finite timing operations and record hashes; stops on unresolved properties/metadata. Records other target-matched slots, but does not enumerate them. 19 receiver roots, 8 magazine roots (including retired/template alternatives); 6 receivers and 2 magazines calculable in the restricted model. 13 receivers and 6 magazines not calculated. Static attachment is not full legal crafting eligibility.
- The native WEAP OBTS entry at field index 55, keyword `006F458C` (`NPE_if_tmp_Loadout10mm`), contains Fast Trigger `00148333` and Reload `0005EAFA` together. This is direct native co-occurrence evidence for those roots, not proof that every combination or other default substitution is craftable. The template also includes different barrel, grip and sight roots. The search retains the factory other-slot configuration, rather than claiming this whole NPE template was calculated.
- `weapon-sustained.ts`: extends the nonproduction reference path, reusing `compareTenMm`, `applyNumericOperation`, `candidateCycleDps`, `linearPosition`, `gradeFor` and the guarded `scoreCriteria`. It returns separate candidate scores/letters and the actual guarded assessment, whose grade and score are null. No benchmark or confidence/review status is invented or published. Existing `weapon:potential`, `weapon:grade`, active release and production policy unchanged.
- Both complete locked two-star rolls now have scoped scenario calculations. The native decoder validates the targeted GLOB snapshot, linked OMOD/ENCH/MGEF/PERK and Vital operation, static target/slot matches and relevant condition codes. These calculations are intentionally limited to the unchanged nominal damage and capacity/timing combinations. No unresolved modifier is interpreted as zero contribution.
- `weapon-sustained.mjs` / `npm run weapon:sustained`: read-only CLI using the same local cache. Optional export must match the original exact SHA-256, canonical cohort and ordered roll identities. Output includes aggregate coverage and canonical reference scenario results, not character/row IDs or raw inventory. New tests cover the physical equation, candidate-only grades, full-roll expected value, guard failures and decoder safety.

## Declared scenario and benchmark

Pinned client/master version 1.7.28.16, master SHA-256 `d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed`. Level 45 nominal unmitigated curve damage 77, capacity 12 or isolated Quad 48, attack interval 0.2300000042 s, reload animation 1.966676712 s. No target armor, damage falloff, misses, AP limitation, startup, other player buffs, VATS, criticals, sneak or early reload. Full magazines; fixed target health for Executioner branches. Neither a measured runtime result nor an encounter-wide or live-patch prediction. The cycle uses N/r, delay MUL+ADD with zero addend, reload animation divided by the native speed multiplier. The timing interpretation remains a theory requiring scoped review.

The proposed **local 10mm reference-ceiling methodology** weights sustained DPS 100%. Lower anchor is physical zero damage; upper is the nominal reload-free DPS at the fastest supported nonlegendary receiver cadence from the pinned search, `77/(0.2300000042 × 0.75) = 446.3768035 DPS`. It is independent of owned inventory, and unlike a min/max of the best/worst candidate sustained values, has an explicit physical interpretation. The score is `100 × clamp(DPS / 446.3768035, 0, 1)` with existing S/A/B/C/D thresholds. It is **only a within-10mm theoretical reference scale**, not a peer-role combat-strength benchmark, not a universally optimal configuration, not independently calibrated, and not eligible for publication. The scope does not establish that the fastest modeled cadence is globally fastest. This is a design choice for review, not a user-approved final benchmark. No provisional full weapon grades or definitive grades are emitted. Guarded `scoreCriteria` still requires complete configuration and reviewed benchmark/criteria; its actual grade remains null. Do not use the candidate letters to rank other weapon types.

## Reproduced numerical results

| Model / condition | Factory DPS | Best tested DPS | Best candidate score | Candidate letter |
|---|---:|---:|---:|---|
| Nonlegendary | 195.4862 | 249.1307 | 55.8117 | C |
| Isolated Quad | 284.1617 | 372.6221 | 83.4770 | A |
| Executioner's + Vital, target HP 100% | 195.4862 | 249.1307 | 55.8117 | C |
| Executioner's + Vital, target HP 25% | 293.2293 | 373.6960 | 83.7176 | A |
| Quad + Last Shot, target HP 100% | 285.6418 | 374.5628 | 83.9118 | A |

Six modeled receiver roots x two magazine roots = twelve configurations per roll/scenario. 24 nonlegendary/isolated-Quad candidates, 36 complete-roll scenario candidates, 60 total candidate calculations. Many are DPS-equivalent; the six distinct supported receiver roots reduce to two attack-delay values. Three receiver roots tie at the best tested result with Reload (Fast Trigger, Fast Trigger-CritDMG, Fast Trigger-HipAccuracy). Do not interpret tied critical/accuracy properties as identical combat utility. No full global optimum. Isolated Quad contribution vs corresponding nonlegendary best candidate is +123.4914 DPS. Last Shot's additional expected DPS over isolated Quad is +1.9407 at best tested configuration (0.5208%); 25% of one extra nominal shot per full 48-shot magazine, not +25% to every shot. Executioner's additional expected DPS at fixed 25% target HP is +124.5653 versus same timing-only nonlegendary best; the 100% target HP branch explicitly does not activate it. Vital's zero critical contribution is only for no-critical scenario, not evidence of zero utility. Never assume full Executioner uptime or grade a representative encounter by the low-health branch. An exact encounter average depends on target health evolution and reload phase; none assumed here.

Native Last Shot probability GLOB `006C20BB` = 25, damage entry point 167 parameter 1, separate roll perk entry point 198 parameter 1. Historical Bethesda July 7 2021 notes corroborate chance and final-round bonus. For this clean scenario with no other damage bonus, doubling nominal damage and adding 100% of nominal base damage are numerically identical. No inference about stacking with damage-changing receivers, other damage bonuses, multi-projectile weapons, VATS, or early reload. Executioner GLOB `006BE8E3` = 0.4000000059604645, inclusive native comparison, damage operand +0.5. Bethesda September 2 2025 combat notes corroborate additive rather than final multiplicative damage. Vital property 90 ADD +0.5, no criticals means inactive. These are scope-limited theoretical interpretations with source corroboration, not independent approval or current-live verification.

Sources checked December 14 2026 (original facts summarized; no copied tables):
- https://fallout.bethesda.net/en-US/news/fallout-76-update-notes-july-7-2021 — historical Last Shot behavior.
- https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full — historical additive Executioner change and ordinary-mod balance notes.
- https://fallout.fandom.com/wiki/Fallout_76_legendary_weapon_effects — secondary descriptive corroboration, not independent approval or exact-patch certification.
- Pinned native OMOD/WEAP/CURV/ENCH/MGEF/PERK/GLOB records; report includes hashes. A direct retrieval of the pinned xEdit schema URL was unavailable in this session, so unsupported field interpretations were not expanded on that basis.

## Acceptance and master checklist

| Task | Status at this checkpoint |
|---|---|
| 1. First theoretical sustained-DPS grade | Candidate letters and full-cycle numeric scenario calculations produced; reviewed legal role grade still blocked. |
| 2. Resolve existing 41 knowledge claims | 21 numeric reproductions, 7 corroborations, 13 unresolved retained; 0 formally approved. Historical armor deferred. New scoped effect calculations are not publication or new pending claim records. |
| 3. Pistol/rifle models | 10mm scoped magazine model expanded; pipe raw reload, bolt and sequential revolver timing, rifles and auto still unresolved. |
| 4. Ordinary-mod grading methodology | Complete by user decision: primary best legal ordinary-mod potential with fixed roll; exact installed optional, separate historical metric. |
| 5. Targeted data acquisition | Complete: all 20 already acquired, 0 outstanding identified typed records. No new request. |
| 6. Legendary mechanics | Scoped Last Shot expected contribution and Executioner/Vital conditions implemented for these two 10mm rolls, other effects/interactions and both Polished contributions still unresolved. |
| 7. All weapon models | 27/27 native damage curve inputs, not 27 complete role models. |
| 8. Legal ordinary optimization | 19+8 root scan, 12 calculable combinations per scenario, co-occurrence proof for two roots. Remaining slots, capacity/automatic/damage stacking, crafting legality not established. |
| 9. Definitive grades | 0/61 definitive optimized, 0/61 provisional full, 0 reviewed reference, 2/61 original rows have scoped locked-roll candidates only. Target >=55/61 unchanged. Exact-installed 0/61 separate. |
| 10. Independent calibration | Proposed within-10mm scale only; role reference population and independent holdout not established. |
| 11. Windows and safety | Local exact locked compiler build and regressions pass; clean npm ci and native Windows <=5s outstanding. |
| 12. Final release | Partial source/patch/report delivered, no Phase 7.4. |

Precise next blockers: native receiver property 106 damage stage and duplicate operands, automatic mode property 25 with associated speed/capacity/timing, magazine property 12 with linked enchantment 65 and capacity/reload stacking, remaining ordinary-slot dependencies and exact crafting eligibility. Resolve from existing records first. A targeted COBJ reverse lookup or other new extraction only when demonstrably indispensable and exact dependency identified. Independent reviewer must review declared 10mm model timing, source reuse/lineage, legality and benchmark population/anchors (including actual cross-weapon peer references); do not manually override review or certify live patch. No mandatory gameplay testing. No Phase 7.4.

## Verification and Windows reproduction

Local Linux Node 22.16.0, Python 3.13.5. `npm ci --offline --no-audit --no-fund` failed ENOTCACHED for TypeScript 5.9.3. The uploaded archive included that exact compiler; restored its files locally, created Linux executable shim, and verified `tsc --version` = 5.9.3. `npm run build` and semantic validation passed with it, not the global fallback. Clean dependency installation was NOT validated; no lock change. Final Node 338/338 and Python 52/52 = 390/390 (4 new Node, 3 new Python relative to named checkpoint). Original `weapon:grade` result byte-identical to checked-in 7.3.9 output. Timed Linux original grading run 2.95s wall time, sustained command 2.63s with concurrent tests; not a Windows performance certification. New output reproduced byte-for-byte. No release, persisted state, protections, overrides or disposal code changed; SCRAP disabled and SELL/SCRIP shadow-only. Tests include existing safety, publication and rollback coverage. Do not count these tests as proof of game mechanics.

PowerShell, after extracting source to a new folder, retaining local cache and exact original export outside Git:

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
$cache = 'D:\path\to\existing\knowledge-cache'
$original = 'D:\path\to\original\itemsmod.ini'
# The original must have the exact SHA-256 documented above.
Get-FileHash $original -Algorithm SHA256
node weapon-sustained.mjs $cache $original
Measure-Command { node weapon-inventory-grading.mjs $cache $original | Out-Null }
Measure-Command { node weapon-sustained.mjs $cache $original | Out-Null }
```

The sustained command requires the already acquired `targeted-1.7.28.16-20261214-091712-072271ce.json` in the cache as well as the seven pinned snapshots and curve archive. Reproduce the full JSON result using `node weapon-sustained.mjs $cache $original` (no npm banner). Source ZIP excludes `.git`, native cache, raw exports, private workflow state, `node_modules`, local caches and local console dump `out.txt`. Source archive uses existing app version and compiled runtime output. Preserve previous local state and cache; do not overwrite or delete them. Git patch is against the supplied ZIP's source contents, not assumed remote HEAD.
