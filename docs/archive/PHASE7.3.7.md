# Phase 7.3.7 — generalized native base weapon evaluation

**Status: functional partial increment; reference calculations delivered, definitive grading gate not passed.** App remains 0.6.0. No Phase 7.4 work.

## Baseline and implementation

Working authority: supplied consolidated Phase 7.3.6 ZIP, SHA-256 `8b3bc012db7b7c16326e4337caf1781b143af482c60795c12dc9f07f070e89f8`. Local reconstructed source baseline `483f05ee82dbcf327625563e79eaac694c600a9f` (not asserted to be a remote commit). Read ROADMAP, HANDOFF, remaining plan, latest development report and supplied Windows validation log. Windows 7.3.6 locked install/build and 301 Node / 26 Python tests passed; actual six reference calculations passed. The original export SHA-256 remains `2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24`.

Implemented `data/weapon-base-cohort.json`, `tools/game-data/reference_base.py`, `weapon-base-reference.ts` and `weapon-base-reference.mjs`. Shared cache loader retains the existing exact seven snapshot and curve archive hash gates. Native WEAP FormID and EditorID, eligible EILV level, exact CVT0 and DAMA channel curve points, default OBTS roots and recursive OMODs are decoded across the 27 actual equipment IDs. Named All Rise and Bunker Buster match exact native template keyword, custom OMOD and attachment, rather than ordinary-family substitution. Collection children remain alternatives; unsupported properties, conditional/scripted mods, legendary links and unknown stacking block dependent outputs. A trace is not proof of installed selection or crafting legality.

FO76-specific schema reference: [xEdit FO76 pinned definition](https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas), blob `bb9291f21342197a56045a8586374fb5278fb8ce`; common [DAMA layout](https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsCommon.pas) blob `babc72f79b408c8be1909afb4a1c7f5e6c6c0fb5`, lines 9259–9269. FO76 EILV, APPR, OBTS, DNAM, RGW3, OMOD property registry and DAMS layouts checked against those definitions. Snapshots preserve payload hashes and exact field bytes, but not record form-version headers; this decoder therefore accepts only pinned layouts and lengths, not arbitrary versions. No additional raw data acquired. The existing 36,440 records and 98,718 points are reused; this does not claim every possible record interaction has been interpreted.

The TypeScript evaluator reuses `applyNumericOperation` and `candidateCycleDps`. Direct capacity, ammo units, projectile and AP fields support unchanged scalars or one exact direct MUL+ADD operation with zero additive term and no curve. Alternatives, repeated operations and unsupported types abstain. Six ordinary single-projectile ballistic templates have nominal primary damage, damage per native capacity and damage per AP arithmetic. This is not total combat damage, role grade, or runtime DPS. The existing two in-cohort pistol attack models and one 10mm cycle model remain separate. Native energy damage channel sums are arithmetic only; no automatic pellet multiplication, launcher base-field substitution, ammo core depletion interpretation or rate conversion. No new benchmark, mechanical grade or confidence fabricated. Removed obsolete mandatory gameplay wording from the old reference assessment and decoder blocker.

## Measured coverage

| Metric | Before | After | Original rows with a reference |
|---|---:|---:|---:|
| Generalized cohort native identity | Not implemented | 27/27 | 61/61 |
| Generalized native template trace | Not implemented | 27/27 | 61/61 |
| Exact linked damage curve inputs | 2 cohort pistols* | 23/27 | 53/61 |
| Unchanged linked curve inputs in traced templates | 2 cohort pistols* | 22/27 | 52/61 |
| Direct capacity fields | 2 cohort pistols* | 24/27 | 58/61 |
| Direct unrounded AP fields | 2 cohort pistols* | 25/27 | 59/61 |
| Single-projectile ballistic primary arithmetic | 2 cohort pistols* | 6/27 | 11/61 |
| Prior nominal pistol attack model | 2/27 | 2/27 | 3/61 |
| Prior theoretical cycle model | 1/27 | 1/27 | 2/61 |
| Reviewed reference grades | 0 | 0 | Not owned grades |
| Definitive owned configuration grades | 0/61 | 0/61 | Target >=55/61 |
| Provisional owned ranges | 0/61 | 0/61 | Separate |
| Verified weapon-effect compatibility | 0/150 | 0/150 | Separate |
| Fourth-star supported | 0/2 | 0/2 | Separate |

*Phase 7.3.6 supported six external pistol references; only 10mm and .44 overlap the original 27 types. No prior generalized base cohort calculation. Reference availability is not grading coverage. Original export is verified by exact SHA and canonical grouped identities/levels/counts; all 61 installed-mod lists remain unresolved.

## Actual native reference outputs

Exact cohort levels. Curve sum is not necessarily total attack damage; an em dash means unknown/not applicable, not zero. AP and capacity are direct native fields after supported direct operations, excluding indirect effects and runtime rounding. For named items, the underlying family curve is retained only as an input; final named damage is not asserted.

| Weapon | Level | Rows | Linked curve point(s) | Direct capacity units | Unrounded AP field |
|---|---:|---:|---:|---:|---:|
| Light Machine Gun | 50 | 2 | 47 | 100 | 10 |
| Double Barrel Shotgun | 45 | 5 | 265 | 2 | 26 |
| Ultracite Gatling Laser | 45 | 4 | 29 | 500 | 14.4 |
| Gatling Laser | 45 | 5 | 25 | 500 | 8 |
| Auto Grenade Launcher | 50 | 3 | — | 12 | 18 |
| Railway Rifle | 50 | 4 | 171 | 16 | 17 |
| All Rise | 50 | 1 | 271 | — | — |
| Tesla Rifle | 50 | 6 | 121 | 15 | 17 |
| Drill | 50 | 1 | 20 | — | 8 |
| Cryolator | 45 | 1 | 52 | 60 | 10 |
| Plasma Gun | 45 | 1 | 42 + 42 | 18 | 16 |
| Submachine Gun | 45 | 1 | 64 | 50 | 15 |
| Gatling Plasma | 50 | 4 | 28 + 28 | 500 | 14 |
| Bunker Buster | 50 | 1 | — | — | — |
| Gauss Rifle | 45 | 2 | 91 | 15 | 36 |
| Flamer | 50 | 2 | 42 | 100 | 10 |
| Hunting Rifle | 50 | 3 | 285 | 5 | 28 |
| Broadsider | 45 | 3 | — | 1 | 18 |
| Minigun | 45 | 2 | 29 | 500 | 8 |
| Lever Action Rifle | 45 | 2 | 182 | 6 | 26 |
| 10Mm Pistol | 45 | 2 | 77 | 12 | 15 |
| Laser Gun | 45 | 1 | 64 | 20 | 16 |
| 10Mm Submachine Gun | 50 | 1 | 59 | 30 | 12.6 |
| Combat Shotgun | 50 | 1 | 206 | 8 | 18 |
| Missile Launcher | 50 | 1 | — | 1 | 25 |
| Ultracite Laser Gun | 50 | 1 | 87 | 20 | 14 |
| 44 Pistol | 45 | 1 | 161 | 6 | 18 |

Examples of functional primary arithmetic (same theoretical convention, not a cross-role ranking):

| Weapon | Nominal primary damage | Nominal primary damage per capacity | Nominal primary damage/AP |
|---|---:|---:|---:|
| Light Machine Gun | 47 | 4700 | 4.7 |
| Hunting Rifle | 285 | 1425 | 10.1786 |
| Lever Action Rifle | 182 | 1092 | 7 |
| 10Mm Pistol | 77 | 924 | 5.13333 |
| 10Mm Submachine Gun | 59 | 1770 | 4.68254 |
| 44 Pistol | 161 | 966 | 8.94444 |

Gauss Rifle native capacity 15, ammunition units per attack 3, direct AP 36 (unrounded float value 36.0000000894); no five-attack magazine prediction because runtime charge/ammo model is unreviewed. Gatling Plasma CVT0 28 + DAMA 28 is two separate linked channel inputs, not a double application of the display card. Double Barrel and Combat Shotgun have 8 native projectiles; damage curves 265 and 206 respectively, no multiplication by eight. Bunker Buster exact named chain includes a direct +200% capacity parameter, two +25% AP operations and intrinsic/legendary links; full final values remain unknown. All Rise includes a +0.35 damage-bonus parameter and an unresolved property 116 plus legendary alternatives; its 271 is underlying Super Sledge curve input, not All Rise damage. 10mm cycle remains 195.486183 under the prior delay/reload convention, not runtime combat DPS.

## Existing claims: evidence review, not publication

`evidence/phase7.3.7/claim-evidence-review.json` checks all 41 existing candidate IDs. Fresh rerun of the 7.3.6 six-pistol evaluator reproduces all 21 native numeric values (18 damage/capacity/projectile values, two AP values, one Quad multiplier) exactly at their scoped levels. No numeric conflict found in those 21. The 12 December 1 patch facts and eight historical armor facts are not resolved by this base-weapon calculation; item-specific compatibility and post-hotfix applicability are not established. No new pending claims added. Candidate bundle remains byte-identical: 41 pending, zero approved. Active `7.2-knowledge.1` remains 20 pending, zero approved, zero usable models/benchmarks. Do not conflate the active release with the 41-claim inactive candidate.

Local numerical corroboration does not satisfy the existing independent review, exact scope, source reuse or current-patch publication gates. The December 10 update is documented, but exact publisher-confirmed post-update version is not established in the reviewed source record. Do not infer approval from the locally observed 1.7.28.16 snapshot. No review identity or approval event invented. The first reviewed grade remains blocked by exact legal configuration, complete role criteria and calibrated benchmark anchors, plus the source/review/current-patch gate. No gameplay test required to resolve the theoretical grade itself.

## Verification

| Check | Result |
|---|---|
| Baseline Windows (user log, 7.3.6) | Locked npm install/build; 301 Node + 26 Python passed; six references calculated |
| Updated Linux build and pinned semantic validation | Passed |
| Updated Node suite | 310/310 (9 new) |
| Updated Python suite | 31/31 (5 new) |
| Total updated automated tests | 341 passed, 0 failures |
| Live generalized CLI rerun | Byte-identical derived result; all 27 identities and traces |
| Prior six-pistol reference arithmetic | Identical numeric results and candidate endpoint pairs |
| Original fixed-time weapon coverage and legacy evaluation | Byte-for-byte identical to 7.3.6 reports |
| Existing candidate validation | Byte-for-byte identical status |
| Active knowledge and action policy | Unchanged; production scoring false, SCRAP disabled, SELL/SCRIP shadow-only |
| Windows acceptance of new code | Not run here; required before phase acceptance |

Linux Node 22.16.0, global TypeScript 5.8.3. Locked TypeScript 5.9.3 `npm ci --offline --no-audit --no-fund` failed ENOTCACHED; lockfile unchanged. Tests include actual derived reference evidence, independent arithmetic, wrong hashes/identity/levels, named templates, collection alternatives, duplicate/unsupported operations, negative values, false grade promotion, missing curve and invalid CLI/export input. Evidence fixtures are derived facts/record hashes, not raw game assets. No user state opened for writing, no recommendation change or remote GitHub modification.

## Windows reproduction

Apply the incremental Git patch to the exact 7.3.6 source baseline, or extract the source ZIP to a clean directory. Keep your existing private `knowledge-cache/` and original `itemsmod.ini` separately and point the CLI to them; they are not redistributed. No migration is needed.

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
npm run weapon:base -- ".\knowledge-cache" "C:\path\to\original\itemsmod.ini"
npm run weapon:reference -- ".\knowledge-cache" "C:\path\to\original\itemsmod.ini"
npm run weapon:coverage -- "C:\path\to\original\itemsmod.ini" --as-of 2026-12-12T18:00:00Z
```

Use `node weapon-base-reference.mjs` directly to redirect pure JSON. The optional original export must match the original exact SHA; omitting it gives reference-only output. To reproduce the 41-claim evidence check, save fresh pure JSON from `node weapon-reference.mjs CACHE ORIGINAL_EXPORT` using UTF-8 (e.g. PowerShell 7), then `node tools/research/phase7.3.7/reproduce-claim-review.mjs PATH_TO_JSON`. Outputs are read-only and aggregate; do not share private state or raw exports.

## Remaining concrete mechanical limits

- Four launcher configurations lack WEAP-local damage curves; selected snapshots lack AMMO, PROJ and EXPL records. Existing links and remaining ESM cache must be exhausted before asking for any narrow additional record types; do not treat DNAM base fields as full launcher damage.
- Pellet/arc/charge/spin-up/bolt/sequential reload and condition-scaled/energy channel timing remain unmodeled; direct capacity is not necessarily runtime attack count. Named template legendary/intrinsic selections and AP stacking remain unresolved. Existing raw fields are retained, not silently substituted.
- Owned installed mods and adjustment state remain unknown on all 61 rows. Establish exact configurations or prove invariance across all legal options; no substitution of defaults. Legendary mechanics 44 effects/150 occurrences and both fourth-star contributions still outstanding.
- First reviewed theoretical grade remains outstanding. Reuse the existing exact reference evaluator, complete criterion graph and real supported role peers; resolve source and publication review without imposing gameplay measurement. No Phase 7.4.

The Phase 7.3.7 increment is functional but partial: it generalizes native base input calculations, not the complete grading engine. See `PHASE7.3-REMAINING.md` for unchanged final acceptance targets.
