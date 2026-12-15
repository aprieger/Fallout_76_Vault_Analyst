# Vault Analyst — Phase 7.3.4 development report

**Status:** partial mechanical vertical slice delivered, reference-only. No reviewed grade or production scoring activation. Phase 7.3.4 remains active; 7.4 not started. App 0.6.0; active release 7.2-knowledge.1 unchanged. Date 2026-12-12.

## Baseline and acceptance

The user-supplied consolidated ZIP is the working authority. Embedded Git HEAD is `ab0ea5a891641333d2e846f9cb97d07d0c787f99`. All 210 tracked file contents matched the uploaded Git index blob hashes before development. No remote mutation or claim of remote HEAD verification. Original inventory SHA-256 `2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24` matched HANDOFF; the 61-row cohort is unchanged. The selected local snapshots are the seven complete native record sets from the handoff, 36,440 selected records; 98,718 curve points. Their exact canonical hashes and curve archive hash were validated against `evidence/handoff/acquisition.json` using existing `acquire.load` and `normalize_curves` functions. Not independently authenticated publisher assets.

One narrow acceptance outcome: derive standard and Quad magazine capacity from real records, reconcile it against the exact original cohort, execute a numeric reference comparison via shared TypeScript math, and retain an unknown grade until all publication dependencies are met. This outcome is achieved for capacity and conditional model arithmetic; current-patch independently reviewed runtime evaluation and grading are **not** achieved.

## What was implemented

- `tools/game-data/reference_10mm.py`: only fixed level-45 10mm/Quad reference, not a general decoder. Reads existing seven snapshots and curve ZIP, validates handoff hashes, exact record/field lengths, identity, default template, nested OMODs, property types and values, attachment/target keywords, developer example, linked ENCH/MGEF/PERK, and exact CVT0 point. Refuses changed/unsupported layouts. No game writes, network, third-party execution, asset extraction, or new dependency.
- `weapon-reference.ts` and `weapon-reference.mjs`: opt-in real-data reference comparison with `mechanics.ts` arithmetic, existing `candidateCycleDps`, `unknownGrade`, importer/configuration resolution and pinned release validation/status. The reviewed `applyModifiers` path retains all evidence/condition/stacking checks; its numeric operation switch is factored into a shared pure arithmetic function. Production evaluator and knowledge publication gates remain unchanged. No fake approved claims, benchmarks, grading profiles or confidence.
- `phase7-reference.test.mjs`, `tools/game-data/test_reference_10mm.py`: real derived result regression and synthetic structural/negative tests. Generated dist rebuilt, existing tests preserved. Existing CI picks up Python tests by discovery and Node tests via package script.
- `tools/game-data/source-lock.json`: actual inspected xEdit revision and blob, license/reuse limitations. No upstream code copied or executed.

### Source/schema evidence

Pinned xEdit FO76 schema:
https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas
Git commit `063dd7521543617a84bfb998fe2664d6ed3aa59a`, blob `bb9291f21342197a56045a8586374fb5278fb8ce`, fetched via GitHub connector at that exact ref. MPL-2.0 source header; only factual layout/enum references used in independently written code. Relevant 1-based sections: 4239–4452 entry-point IDs; 6562–6570 EFIT; 6978 APPR; 7070–7186 weapon properties; 7196–7239 property layout; 7241–7259 OBTS; 8577–8600 ENCH; 9667–9795 PERK entry structure; 12501–12699 MGEF; 15902–15960 OMOD; 17169–17405 WEAP DNAM/RGW3/CVT0. These schema references are not an independent xEdit decoded export. The native snapshot omitted per-record form versions, so modern version-dependent offsets are restricted to the observed lengths, corroborated by references, and still require independent decoding. No assertion of generic field coverage.

| Source | Cross-check (facts only, accessed 2026-12-12) | Limitation |
|---|---|---|
| [Nukes & Dragons 10mm](https://nukesdragons.com/fallout-76/db/weapons/10-mm) | Standard level 45 damage 77, 12 rounds, fire rate 43/10 sec, AP 15, standard mods | Page does not establish exact patch or independent live testing |
| [Fallout Wiki 10mm](https://fallout.fandom.com/wiki/10mm_pistol_(Fallout_76)) | FormID, damage 77, capacity 12, AP 15, delay 0.23 s, reload ~1.97 s | Historical/community corroboration, possibly shared underlying ESM lineage |
| [Fallout Wiki legendary effects](https://fallout.fandom.com/wiki/Fallout_76_legendary_weapon_effects) | Quad capacity increase 300% | Not exact current runtime proof |

Independent arithmetic was checked in the Node test by evaluating `D/(delay+reload/N)` instead of the shared `D*N/(N/r+reload)` formula. The original export is an independent observed-card channel, not a controlled test; the external databases are separate published references, not certified independent experimental lineages. No external code or copyrighted tables republished.

## Actual mechanical trace

WEAP `00004822` (`10mm`), OMOD `004F6AB1` (`mod_Legendary_Weapon1_Guns_AmmoCapacity4x`). `reference-evidence.json` records per-record payload hashes, source/snapshot/archive/curve hashes and all resolved IDs. Data offsets are zero-based within subrecords.

| Record / field | Offset / size | Decoded result |
|---|---|---|
| WEAP DNAM, 170 bytes | 64 / u16 | Capacity 12 |
| DNAM | 66 / u16 | Ammo consumed per shot 1 |
| DNAM | 36 / f32 | Attack delay 0.2300000042 seconds |
| DNAM | 81 / u16 | Raw base damage field 18, not assumed final level damage |
| DNAM | 126 / f32 | AP 15 |
| RGW3, 53 bytes | 20 / f32 | Reload animation 1.966676712 seconds |
| RGW3 | 40 / f32 | Damage bonus multiplier 1 |
| RGW3 | 52 / u8 | 1 projectile |
| CVT0 | 0 / FormID | CURV 0080F206 -> exact x=45, y=77 |
| Quad DATA, 131 bytes | 35 / 24-byte property | Value type float=1, function=1 (MUL+ADD), property 12 (AmmoCapacity), first value 3.0, second 0, curve null |
| Quad DATA | 16 / FormID | Legendary 1 attach point 001E32C8 |
| Quad MNAM | 0 / FormID | Ranged crafting keyword 005FF5F5 also on WEAP |

Default OBTS includes seven mods: receiver 001F660E, grip 0005E8A1, barrel 0005E633, magazine 0005EAE6, ironsights 0005E9BD, null muzzle 0004F21D, appearance 0037D0C1. Included parent mods 005AE916 and 0027ABFD, plus Quad's 004519F4, were traversed; only keyword properties and Quad parent value adjustment are present in those traversed records. A developer example `004392CC` explicitly includes Quad on this family; it is **not** the same exact seven-mod template (different barrel), so supports static family compatibility, not a controlled legal player configuration certification. No published compatibility rule changed.

Quad also adds enchantment `0072F407` -> magic effect `0072F408` -> perk `0072F409`. ENCH EFIT magnitude 20 is recorded but not interpreted as combat damage or capacity. Modern MGEF DATA perk pointer at offset 140 resolves to the expected named PERK. PERK entry 125 is ammo-health multiplier adjustment, function 2 Add Value, EPFD float 3.0; no explicit CTDA/CITC/CNDC/CIS1/CIS2/ENAM condition records in this chain. That absence does not prove unconditional runtime activation or explain ammo-health interactions. **Do not apply the second 3.0 parameter to magazine capacity.** The base capacity plus 300% prediction is 12 * (1+3) = 48. No full modifier-stack or server behavior certification.

### Archive and version resolution

The supplied extracted Startup metadata is available locally: `startup/buildinfo.txt/buildinfo.txt` reports `code_version=1.7.28.16`, `data_version=1.7.28.17`, build `1.7.28.17-RelPC-apricot-koala-PC`, TES version 294.0. This distinction is now recorded with SHA-256, not assumed that executable version equals data/publication version. The ESM snapshots remain labelled observed client 1.7.28.16.

`startup/archive-lists.txt/archive-lists.txt` lists both `SeventySix - 00UpdateMain.ba2` and `SeventySix - 01UpdateMain.ba2` in `sResourceArchive2List`. Relevant path `misc/curvetables/json/player/damage/damage_universal_tier22.json`. Neither update archive's file listing or contents nor effective load precedence was supplied; listing membership is not proof of precedence or override presence. Startup path matches CURV JASF; exact point 77 only, no interpolation. Actual archive override status explicitly unverified. Metadata hashes and candidates are in `reference-evidence.json`; optional metadata read if already extracted. Raw assets/archives not distributed.

## Reference calculation and validation

| Quantity | Standard | Quad |
|---|---:|---:|
| Capacity | 12 | 48 |
| Nominal damage per attack (startup point) | 77 | 77 |
| Assumed attacks/s = 1 / attack delay | 4.347826 | 4.347826 |
| AP field | 15 | 15 |
| Nominal damage/AP | 5.1333 | 5.1333 |
| Nominal damage/magazine | 924 | 3696 |
| Nominal AP/magazine | 180 | 720 |
| Nominal firing duration seconds | 2.7600 | 11.0400 |
| Nominal cycle duration seconds | 4.7267 | 13.0067 |
| Candidate cycle damage/sec | 195.4862 | 284.1617 |
| Reloads during 48 shots from full | 3 | 0 |

Capacity +36, +300%. Candidate cycle improvement +45.36155%. The shared cycle model assumes delay is interattack interval, reload animation equals actual reload time, N/r timing, no startup, neutral target, no misses/resistance/critical/conditional effects/character modifiers or AP limitation. Quad is isolated; not an actual owned roll. Raw base damage field 18 and curve point 77 are **not** added/multiplied without verified damage composition. No target damage, live DPS or grade is claimed.

Original cohort cross-check (anonymous canonical groups): two level-45 pistols, 12 vs 48 observed capacity (2/2 match), AP 15 (2/2), raw fire rate 43.4782600403 (2/2 within tolerance after external shots-per-10s conversion), both displayed damage 75.0749969482 (0/2 match startup 77; approximately 2.5% lower). Both are different two-star legendary rolls, with unobserved installed mods and character adjustment context. Neither is an unmodified neutral control. No bonus reapplied to displayed damage. No in-game tests were possible in this environment.

## Coverage and safety

| Metric | Before | After |
|---|---:|---:|
| Definitive configuration grades, original cohort | 0/61 | 0/61 |
| Provisional configuration score ranges | 0/61 | 0/61 |
| Reference-only mechanical comparisons | 0 | 1 (2 configurations) |
| Definitive reference grades | 0 | 0 |
| Base / supported build grades | 0 / 0 | 0 / 0 (122 build assessments) |
| Weapon matches / effect matches | 61/61 / 150/150 | same |
| Verified weapon compatibility | 0/150 | 0/150 |
| Fourth-star represented / supported | 2/2 / 0/2 | same |
| Approved usable claims / models / benchmarks | 0 / 0 / 0 | same |
| Weapon REVIEW / production scrap | 61 / 0 | same |
| Full gear REVIEW / PROTECTED / SCRAP | 245 / 1 / 0 | same |

Exact fixed-time `weapon-coverage.json` before/after byte-identical. Legacy full aggregate report byte-identical to `reports/phase7.3/legacy-evaluation.json`. Production scoring remains false; release `7.2-knowledge.1` remains selected. All original 61 lack installed-mod, intrinsic, adjustment-state and approved model/criterion/benchmark closure. None is added to grade coverage. No SELL/SCRIP activation, no disposal actions, no user controls, overrides, workflow state or historical evaluation changes. No Phase 7.4 development.

## Verification and reproduction

Linux Node 22.16.0, global TypeScript 5.8.3; `npm ci --offline --no-audit --no-fund` failed ENOTCACHED for locked 5.9.3. Lockfile unchanged. Native Windows/browser acceptance not performed. Baseline build and Node 290/290 passed; final build and semantic validation, Node 295/295 (5 new) and Python 24/24 (4 new) passed. Actual decoder and TypeScript CLI executed against the seven supplied snapshots/curve ZIP and the original fixed inventory. Logs/results in `reports/phase7.3.4/`. Python structural tests are synthetic, not extra real weapons; independent arithmetic tests do not establish server behavior. No new held-out calibration or Windows performance certification.

Windows, from repository root after extracting into a separate directory or applying patch in a clean worktree:
```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
npm run weapon:reference -- "C:\path\to\knowledge-cache" "C:\path\to\itemsmod.ini"
npm run weapon:coverage -- "C:\path\to\itemsmod.ini" --as-of 2026-12-12T18:00:00Z
```
The reference CLI accepts the existing cache with the seven `*-1.7.28.16.json` files and `curves-1.7.28.16.zip`; the two already-extracted Startup metadata files are optional. Inventory is optional and only anonymous grouped observations are returned. It produces JSON to stdout, does not change the cache or export. For the exact local decoder failure run `py -3 tools/game-data/reference_10mm.py "C:\path\to\knowledge-cache"`. No additional acquisition required. Retain original private cache and inventory outside the clean source archive; do not commit them.

## Smallest next action

**First check one exact curve path in the two listed UpdateMain archives using existing B.A.E. or the installed read-only archive tool.** Record absence or extract only that JSON from each archive that contains it; include archive names/hashes, the two file hashes and the actual load order. Also export the narrow seven-record xEdit decode (weapon, Quad, CURV, target keyword, ENCH, MGEF, PERK, with record form versions; default OMODs as needed) to independently cross-check the versioned offsets. Do not repeat bulk extraction.

Then use a level-45 standard receiver/grip/short barrel/magazine/iron sights/no muzzle 10mm in a matched control/Quad-only pair (or first capture a nonlegendary then add only Quad if in-game permitted). Confirm same character, no relevant perk/mutation/buff/critical/sneak changes, same target/distance, no secondary stars, same game/build and condition; record displayed values and five repeated magazine firing/reload timings and controlled noncritical hit damage. A small video or table and export are sufficient. The goal is reconcile the 77 vs 75.075 discrepancy, timing convention and linked perk behavior. Only after reviewed data/compatibility and scenario/criterion closure with legal externally reviewed benchmark anchors may the existing publication path produce a real reference grade. For an original-cohort grade, exact installed mods and full effect closure are additionally required. Do not invent anchors, use inventory extremes as anchors, or promote the reference-only result.

### Deliverable and scope decisions

Chosen 10mm/Quad for tractability based on the actual cohort, not high-frequency expansion. Kept the reference opt-in and isolated to avoid unsupported production grades. Source archive contains all original tracked files, new source, rebuilt dist, docs and aggregate reports; excluded `.git`, installed dependencies, untracked private previews, raw caches/assets and user state. Git patch is incremental from the uploaded tracked tree and does not modify those private files. No GitHub branch/PR or merge performed. Phase 7.3.4 is **partial**, not completed, because runtime, independent decoded export, archive precedence and reviewed scoring evidence remain blocked.
