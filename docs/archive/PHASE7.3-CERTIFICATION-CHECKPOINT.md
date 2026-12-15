# Phase 7.3 — mechanical certification checkpoint (2026-12-14, Arizona)

## Outcome and gates

This increment moves the first 10mm Pistol optimized-potential model toward review. No definitive grade is promoted. Original acceptance 61 weapons, 35 scoped complete-roll rows, 26 remaining without scoped calculations; 0 definitive optimized, 0 installed, 0 provisional full, 0 reviewed reference; target >=55/61. Current observed 3.1 export 36/62 scoped. 0/41 approved knowledge claims. No release publication, production scoring, SCRAP, SELL/SCRIP mode change, GUI change or Phase 7.4. Future weapon optimizer specification remains unchanged.

Previous Windows Specialized/Unified checkpoint: user log reports 369 Node + 52 Python pass, build/clean install pass and unified 2.1321245 s. Uploaded specialized and unified acceptance JSON compare as exact parsed objects against delivered Linux files, and unified general compares against regenerated Linux output.

## Attachment legality audit

`tools/game-data/reference_legality.py CACHE` reproduces `evidence/phase7-tasks/10mm-legality-audit.json` directly from the original pinned snapshots and curve archive. Examines all OMOD MNAM target-keyword membership, rather than only equality to the single-keyword array, and factory roots. 70 roots total (previously 61); nine multi-target appearance roots newly exposed; 61 non-retired or factory roots, seven factory roots, 111 distinct requested recipe output IDs (direct OMOD and associated loose-mod LNAM). The root population is a trace, not a complete legal configuration population: generic child-slot roots without exact 10mm target membership, unlocked cosmetics and dynamic conditions may need further investigation. The 16 active local trace blockers include 10 changed child-slot layouts, three secondary damage operations, two ammo conversions and one projectile override. The new recursive include trace exposes combat-related operations after an earlier first blocker, plus record hashes, flags and metadata; retains root/slot/loose-mod provenance. No assumption that these includes are all active or installed.

Exact missing native dependencies: AMMO 0001F276 (base), AMMO 004709B2 (Prime), PROJ 003E0B77 (Scorched Killer), PROJ 001F1C3C (Suppressor), AVIF 00058D36 (Prime and Scorched Killer conditional actor-value operands). Prime root 00470A07/00470A08 includes 004709B1 with property 0 MUL+ADD -0.1, property 106 ADD +0.35, and property 94 typed operand 65 to AVIF 00058D36. Scorched Killer root 003C3457 has override projectile and included 006B90D2 property 28 -0.3 and property 94 operand 50 to same AVIF. These values are evidence, not a complete formula. No record IDs guessed; no overlap with prior targeted batches.

### Narrow acquisition on the actual Windows game installation

Existing cache has no COBJ records and no local ESM here. Script uses existing pinned version/hash and scans headers, decoding COBJ records transiently but retaining ONLY records whose CNAM created-object value matches one of the 111 requested output IDs. Separate exact five-record batch via existing extractor. Output files are new/non-overwriting and no raw game master is transmitted. Use from repository root, preserving cache:

```powershell
$game = 'D:\Games\Steam\steamapps\common\Fallout76'
.\tools\game-data\extract-10mm-recipes.ps1 -Game $game -Cache $cache
```

If script execution is restricted, use direct commands (new filenames):

```powershell
py -3 tools/game-data/reference_legality.py $cache --extract "$game\Data\SeventySix.esm" --version 1.7.28.16 --output "$cache\10mm-recipes.json"
if ($LASTEXITCODE -ne 0) { throw 'Recipe scan failed' }
py -3 tools/game-data/acquire.py extract-targeted --esm "$game\Data\SeventySix.esm" --version 1.7.28.16 --expected-sha256 d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed --records AMMO:0001F276 AMMO:004709B2 PROJ:003E0B77 PROJ:001F1C3C AVIF:00058D36 --output "$cache\10mm-dependencies.json"
if ($LASTEXITCODE -ne 0) { throw 'Dependency scan failed' }
```

Return the two narrow JSON files, not the ESM or full cache. A changed master fails before output; do not bypass pin. Recipe review command: `py -3 tools/game-data/reference_legality.py CACHE --review RECIPE_JSON`. Validates matching selection/audit hash, snapshot checksum (via `load`), master, patch, recipe type/identity and reconstructed payload digest; extended subrecords whose encoding is lost in normalized snapshot fail closed rather than guessing. Distinguishes direct OMOD creation from loose-mod creation; retains workbench, learn method, learn-from, condition operands and instantiation filter. Missing recipe links are not illegality, and a recipe match does not imply all co-occurrences are legal, or that the player owns a plan. Actual Windows scan and review of actual COBJ payloads are pending. May expose further linked condition/dependency IDs; do not bulk acquire. A checksum is not authentication; use the pinned native provenance and review actual returned data.

## Factorial review of existing 10mm candidate calculations

`node weapon-certification.mjs CACHE` re-decodes the exact pinned native evidence and compares to the checked-in expanded fixture before using `evaluateExpanded` and the shared `candidateCycleDps`. Eight separate corners from capacity additive/compound, reload additive/compound, Last Shot base/adjusted damage. Reuse same fixed timing and damage assumptions. No production score or proof of physical bounds. Requires exact same admitted pair population in both original hypotheses; rejects duplicate pairs, changed nonfactor stats, mismatched original coupled corners or promoted candidates. 8 roll/scenario cases × 8 hypothesis corners, 6,104 candidate calculations, 6 scenarios have one common winner. 105 admitted pairs per case except Rapid (28). Two original coupled corners are reproduced. All other slots remain factory-fixed. Four factors not inferred: actual runtime stacking, timing, missing roots/slot interactions, effective archive precedence. Results provide worst-regret and common-winner data for future UI, but no global optimum or grade.

| Roll/scenario | Observed best DPS range | Common winner | Lowest maximum regret |
|---|---:|---|---:|
| Standard | 336.17–341.60 | Vigorous + Swift | 0% |
| Quad | 465.78–481.70 | none | 1.803% |
| Executioner's/Vital target 100% | 336.17–341.60 | Vigorous + Swift | 0% |
| Executioner's/Vital target 25% | 470.64–478.24 | Vigorous + Swift | 0% |
| Quad/Last Shot | 467.72–483.37 | none | 1.859% |
| Rapid | 334.48–359.30 | Powerful Automatic (001F6617) + Swift | 0% |
| Swift | 354.55–359.80 | Vigorous + Swift | 0% |
| Anti-Armor (zero resistance) | 336.17–341.60 | Vigorous + Swift | 0% |

Vigorous 0052443F, Swift magazine 0005EA58. Quad/additive-capacity cases choose Quick 0005EAFA or Piercing 0005ECC2 (tie at zero resistance); compound capacity chooses Swift. Swift minimizes maximum regret across these modeled cases, not a certified recommendation. Do not label min/max of sampled assumptions as physical intervals. No other combinations inferred. Independent arithmetic checks all 6,104 pass, max absolute error 5.684341886080802e-14.

## Review and benchmark blockers

Publisher 2025-09-02 CAMP Revamp full combat notes corroborate additive Executioner's, 35% Hardened, automatic capacity/reload changes, Prime +35% and reduced cadence; historical corroboration only. Current World Pets release notes (2026-12-01) do not establish exact 10mm runtime stacking. Secondary Nukes & Dragons 10mm page lists Vigorous, Swift, Quick, Piercing, and scrap-learning routes; exact patch/reuse and source independence unverified. Secondary numeric display fields can differ from native values; do not silently reconcile. xEdit schema pinned at commit 063dd7521543617a84bfb998fe2664d6ed3aa59a corroborates OMOD LNAM, COBJ CNAM/BNAM/GNAM/LRNM and condition field layouts, not runtime. URLs:
- https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full
- https://fallout.bethesda.net/en-US/news/fallout-76-world-pets-release-notes
- https://nukesdragons.com/fallout-76/db/weapons/10-mm
- https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas

First definitive grade requires exact legal configuration population or justified bounds, reviewed timing and stacking model, scoped benchmark independent of owned inventory, and existing claim/release approval. Proposed comparison context remains 100% sustained DPS in a declared target/actor scenario. Define same-role reference weapons externally and predeclare legal population, target and timing; calibrate endpoints and grade thresholds using independent holdout; do not normalize to a single inventory maximum or mixed-role sensitivity values. No approved numerical anchor established in this increment. The six-pistol candidates are not calibrated anchors due to distinct unreviewed timing. No forced grade even if a pair wins all eight cases. Next: inspect returned COBJ and exact five dependencies, resolve attachment co-occurrence and excluded roots; review mechanical claims and role benchmark; achieve first definitive grade before expanding the approval pipeline. No required gameplay observation unless a contradiction cannot be resolved from native and other evidence. Keep user-requested optimizer on future roadmap.

## Validation

Linux Node 22.16.0, locked TypeScript 5.9.3, build and validation passed; 374 Node + 60 Python = 434 tests (13 added). Used existing locked compiler, not fresh npm ci. Unified acceptance 1.95 s and general 1.86 s; acceptance exact bytes vs previous artifact, general exact parsed JSON vs user upload. Legacy acceptance exact bytes vs preserved 7.3.9 report. Factorial review 1.10 s, repeated bytes identical; legality audit repeated bytes identical. Windows for new checkpoint pending. Recipe extraction tested synthetically including mismatched master, direct/loose matches, unrequested output, duplicate CNAM, non-overwrite, payload tamper, and unrelated record filtering; real COBJ scan cannot be tested without local ESM.

Windows regression commands: `npm ci`, `npm run build`, `npm test`, `py -3 -m unittest discover -s tools/game-data -v`; expected 374 Node and 60 Python. `node weapon-certification.mjs $cache | Set-Content -Encoding utf8 certification-results.json`; `node weapon-unified.mjs $cache --acceptance $original | Set-Content -Encoding utf8 unified-acceptance.json`; use `Measure-Command` for representative unified acceptance runtime, check exit code. No grading changes. Archive excludes cache, game data, private exports, dependencies and Git metadata. No GitHub push.
