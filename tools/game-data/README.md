# Local game knowledge acquisition (experimental, 7.3.3)

Requires Python 3.10+ (standard library only). This is a read-only static file scanner, not an approved FO76 mechanical decoder. It does not connect to the game, launch third-party tools, or update active knowledge. Use only with files you are entitled to inspect. Keep game data local; do not publish raw records or extracted copyrighted content. All outputs are research-only and new files; no overwrite. Stop on format errors. Raw fields may contain unreleased material; no need to share them.

## Current checkpoint

Live extraction succeeded for all seven initial record types on observed client 1.7.28.16 after the retained-record limit fix. See [HANDOFF.md](../../HANDOFF.md), [ROADMAP.md](../../ROADMAP.md) and [CURVES.md](CURVES.md). Existing snapshots should be reused. B.A.E. was used manually for Startup.ba2 curves; update overrides remain unverified. The instructions below are for reproducing acquisition when needed, not a requirement to repeat it now.

## First Windows run
From repository root, close the game and ensure Steam is not updating. Use your installed executable version, not a guessed patch. In PowerShell:

```powershell
$game = 'D:\Games\Steam\steamapps\common\Fallout76'
$version = (Get-Item "$game\Fallout76.exe").VersionInfo.ProductVersion
New-Item -ItemType Directory -Force knowledge-cache | Out-Null
py -3 tools/game-data/acquire.py extract --esm "$game\Data\SeventySix.esm" --version $version --types WEAP --output "knowledge-cache\weap-$version.json"
py -3 tools/game-data/acquire.py summary "knowledge-cache\weap-$version.json" --output "knowledge-cache\weap-summary-$version.json"
```

Share the **summary JSON only** initially. Do not upload the ESM or full extraction. If it fails, send the error (redact personal paths). Use new output names if rerunning. If Python launcher is unavailable, use an installed Python 3.10+ executable. The version is user-supplied provenance, not a publisher-approved patch assertion. ESM content hash is checked before and after reading. Executable hash is not captured; no localization BA2 is read yet. A successful scan proves structural parsing only, not mechanical interpretation.

After WEAP succeeds, repeat with `--types OMOD` and different output names, then KYWD, MGEF, PERK, CURV, PROJ, AMMO, EXPL, ENCH, COBJ as relevant. CURV records alone may not contain external curve files; BA2 extraction is not implemented. The scanner handles 24-byte headers, nested groups, zlib compression and extended subrecords; structural compatibility is demonstrated for the seven selected record types on the supplied live snapshot; other versions/types and mechanical interpretation remain unverified. Large selected payloads are rejected rather than silently truncated. Snapshot counts include all scanned records; selected records include flags, FormIDs, editor IDs, ordered subrecords and payload hashes. No guessed field offsets, units or game-specific formulas are applied.

## Local inspection and change tracking

```powershell
py -3 tools/game-data/acquire.py index knowledge-cache\weap-1.7.28.16.json --output knowledge-cache\weap-index.json
py -3 tools/game-data/acquire.py diff OLD.json NEW.json --output knowledge-cache\changes.json
```

Diff requires same source schema and selection. `select SNAPSHOT --form-ids FORMID ... --output NEW.json` creates a narrow local evidence subset (not a complete snapshot). `map SNAPSHOT --output NEW.json` proposes exact display-name catalog matches for imported external records; native ESM records have no resolved localized display names, so they remain unmapped. No name guessing or alias inference. Duplicate name matches remain pending.

## External adapters

fo76dm documents `snapshot`, `list`, `show`, and `export --format csv --type WEAP -o weapons.csv`. Do not install/run unreviewed versions. Its default cache location is outside the game directory, derived from ESM path. Audit exact commit, license and dependencies first; use a separate checkout and venv. Its field decoder may not be correct for this patch. `import-csv` requires explicitly supplied headers, source identifier and revision. For example, for a CSV whose **actual** columns are ID, EDID, NAME:

```powershell
py -3 tools/game-data/acquire.py import-csv --csv knowledge-cache\weapons.csv --type WEAP --version 1.7.28.16 --source-id fo76dm --source-revision YOUR_REVIEWED_COMMIT --id-column ID --editor-column EDID --name-column NAME --output knowledge-cache\external-weap.json
py -3 tools/game-data/acquire.py map knowledge-cache\external-weap.json --output knowledge-cache\mapping.json
```

Header names above are an example, not a verified fo76dm schema. No third-party executable or data is bundled. Source revisions are provenance assertions, not authenticated attestations. CSV numeric values remain strings until unit-specific validation. Compare results with native record identities and independent controlled measurements before promotion. Existing knowledge release publication is unchanged. A checksum detects accidental modification but does not authenticate a snapshot.

## Tests
`py -3 -m unittest discover -s tools/game-data -v` and the existing `npm run build`, `npm test`. Automated tests use synthetic fixtures; the supplied real snapshots and archive were also validated locally during handoff. No proprietary data is included in fixtures.

## Exact targeted acquisition

Use `extract-targeted --esm PATH --version FOUR_PART_VERSION --records TYPE:FORMID ... --output NEW.json`; optional `--expected-sha256` rejects a different master. Only exact typed matches retained, missing listed in source metadata. Use `extract-targets.ps1` for the ten known Phase 7.3 dependencies; see [task contract](../../PHASE7.3-TASKS.md). Keep a different master hash separate. No whole cache needed.

### Third targeted batch: explosion payload curves

Use `reference_targets.py CACHE FIRST_JSON --followup SECOND_JSON --explosions THIRD_JSON` to validate the three exact returned snapshots and resolve explosion payload curve inputs against the pinned archive. The output is research-only: no implicit combination of static/curve damage, no grade or DPS, and no assumption that a named template uses its base ammunition projectile. Bunker Buster has an explicit alternate projectile reference. The next extraction is limited to `AVIF:00097341 AVIF:00919EE2 PROJ:0006FEB0` using the existing `extract-targeted` CLI. Preserve raw snapshots privately; never commit them.

## 10mm legality evidence — targeted recipe output search

See [certification checkpoint](../../docs/archive/PHASE7.3-CERTIFICATION-CHECKPOINT.md) for the pinned version/hash, Windows script `extract-10mm-recipes.ps1`, exact output selection and separate five-record dependency request. No bulk COBJ export. `reference_legality.py CACHE --review RECIPE_JSON` produces unreviewed recipe linkage evidence only. Recipe linkage is not full attachment legality, player recipe ownership or permission to score.
