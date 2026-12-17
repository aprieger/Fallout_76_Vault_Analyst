# Mechanical Intelligence — MI-0 / MI-1 foundation increment

**Status:** reviewable source patch, synthetic verification only. MI-0 baseline and MI-1 real-native-data acceptance remain open. Not an active knowledge release, certified evaluation or production grading change.

**Target baseline:** `aprieger/Fallout_76_Vault_Analyst` main `0c4629d8a1406c6099009a962391cd14e8589ae4` (read-only branch lookup reconfirmed). Reported baseline: 411 Node + 68 Python tests, 53/61 original and 54/62 newer informational grades, 29/123 weapon identities and 61 exact executable weapon/level pairs; zero certified legal optima/grades. These are repository-reported, not independently reproduced here. Native snapshot 1.7.28.16, master `d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed`; not verification of current live patch. Existing active release remains 7.2-knowledge.1.

## Changes and boundaries

- `snapshot_context.py`: pinned raw-byte and semantic snapshot verification; exact full/targeted/created-object selection validation; duplicate record reconciliation and many-source provenance; explicit missing/integrity failures; local curve archive parsing. Uses existing `acquire` and `normalize_curves` APIs. No game extraction, networking, automatic download, patch approval or inventory input. All 21 artifacts in the historical manifest must be present for a build. The audit alone can report missing files. Custom manifests are unit-test APIs only, not supported operator inputs.
- `schema/001-knowledge.sql` and `knowledge_index.py`: SQLite schema v1; one immutable source snapshot per database; native record, artifact provenance, typed record edges, exact curve points/bindings, raw OMOD operations, candidate slots, pilot identity and exact levels, unresolved research gaps. The database contains local raw selected record JSON; do not redistribute or commit it. Relationships are *partial typed projections*, not a complete dependency graph, runtime interpretation, obtainability or legality. Conditional/scripted, unsupported or missing data are gaps. No inferred form IDs from arbitrary byte scanning. Reverse traversal uses a visited set and bounded node count; it includes candidate edges, not guaranteed legal attachment edges.
- `compile_pack.py`: rebuilds legacy decoder input from indexed rows; verifies original envelope digests, raw source pins and curve archive content; reuses the native registry and graph builder; requires exact equality to the two frozen native graph fixtures and SQL reconciliation of weapon/level, curve, template, default/candidate mod source hashes/slots. The compiler calls the same pinned graph decoder with a shared loaded context (additive optional parameters in `native_optimizer.py`); the 10mm recipe/dependency adapter still reads its pinned targeted files locally, and legacy manifest checks may hash inputs again. It does not replace the legacy runtime or independently prove decoder accuracy. The pack is content-addressed, preview-only, and contains two pilot graphs; it is not the full MI-2 runtime provider. `validate_pack` checks manifest and dataset hashes, scope/flags and frozen graph equality. SHA-256 provides integrity, not authentication or independent source review.
- `knowledge-index-cli.mjs`: optional no-shell Python wrapper; five new npm commands. Node app, normal `npm run build`, `npm start` and preview still work without Python, DB or raw cache. No package dependency/lockfile change. Packaging now includes `.sql` schema; SQLite/cache/private outputs remain excluded.
- `mi_baseline.py`: captures local locked install, build/tests, standalone preview catalog/roll outputs, optional aggregate inventories, reviewed/native queries, JSON hashes and before/after comparison. Logs remain local. It is an operator tool, not a claim that MI-0 has passed. Use identical inputs and verify the reviewed output actually abstains. A command exit success alone does not certify grade coverage. Compare stable JSON outputs exactly; if any output includes changing metadata, inspect and explain before accepting. No raw player details are printed by the aggregate preview CLI, but keep all logs private.

No modifications to `weapon-mvp.mjs`, arithmetic, scoring thresholds, importer, reviewed evaluator, recommendation policy, GUI, saved state, knowledge releases, or production eligibility. Existing hard scrap prohibition and SELL/SCRIP shadow state are retained. No MI-2, 7.4, or automated tier-list implementation in this increment.

## Windows operator workflow

From a clean checkout at the target commit. Back up `private/` and the existing `knowledge-cache/` locally. Do not put either in Git. Use Node 22, Python 3.10+ (`py -3`), and the repository lockfile. No new third-party installs. The ZIP contains a standalone copy of `mi_baseline.py` for the **before** capture; the patch installs the same script under `tools/game-data/` for future runs.

```powershell
$delivery = 'C:\path\to\extracted-MI-delivery'
$cache = Join-Path (Get-Location) 'knowledge-cache'
$export = 'C:\private\itemsmod.ini' # your original frozen cohort, optional
# Verify exact commit and clean tracked worktree.
git rev-parse HEAD
git status --short
git switch -c feature/mechanical-intelligence-index
py -3 "$delivery\mi_baseline.py" --repo . --output reports/intelligence/mi-before --cache "$cache" --inventory "$export" --install
# Inspect failures; do not mistake missing cache for a passing gate.
git apply --check "$delivery\MI-0-MI-1.patch"
git apply "$delivery\MI-0-MI-1.patch"
py -3 tools/game-data/mi_baseline.py --output reports/intelligence/mi-after --cache "$cache" --inventory "$export" --compare reports/intelligence/mi-before --install
```

Omit `--inventory` if the frozen export isn't available. Add `--newer-inventory "C:\private\newer.ini"` to both runs if you have the separately tracked newer cohort. Do not substitute a different export and call it the original. `reports/intelligence` is ignored. Run `npm ci`, `npm run build`, `npm test`, `py -3 -m unittest discover -s tools/game-data -v` manually if preferred. Inspect actual compiler version (locked 5.9.3 at baseline) and test counts; the existing 68 Python tests plus 15 new tests should be discovered, subject to actual execution. Do not bypass a failed locked install.

```powershell
$audit = npm run --silent knowledge:sync -- --cache "$cache" --audit-only | ConvertFrom-Json
$audit.ready
$audit.missingArtifacts
$audit.invalidArtifacts
# Stop if ready is false; restore the existing exact files, not fresh mixed-patch extracts.
if (-not $audit.ready) { throw 'Pinned cache audit not ready' }
$snapshot = $audit.snapshotId
npm run knowledge:index -- --cache "$cache" --snapshot $snapshot
$db = Join-Path $cache "index\$snapshot\knowledge.sqlite"
npm run knowledge:query -- --db "$db" --summary
npm run knowledge:query -- --db "$db" --query-record OMOD:0005EAE6
$pack = npm run --silent knowledge:pack -- --cache "$cache" --snapshot $snapshot --preview | ConvertFrom-Json
$pack.checks
$packDir = Join-Path $cache "packs\$($pack.packId)"
npm run intelligence:validate -- --pack "$packDir"
$graphs = Get-Content (Join-Path $packDir 'weapon-graphs.json') -Raw | ConvertFrom-Json
$curve = $graphs.graphs.'weapon:10mm-pistol'.reference.channels[0].curvePath
npm run knowledge:query -- --db "$db" --curve "$curve"
$again = npm run --silent knowledge:pack -- --cache "$cache" --snapshot $snapshot --preview | ConvertFrom-Json
if ($again.packId -ne $pack.packId) { throw 'Pack reproducibility failed' }
```

Check `$LASTEXITCODE` after each native command (PowerShell does not necessarily stop on native failure). A second compilation reruns the native graph and SQL checks before reusing the same content-addressed pack. For a physically separate build, use a second isolated copy of the exact pinned cache and repeat the sequence; compare snapshot IDs, pack IDs and graph digests. Do not compare SQLite physical bytes across operating systems. Expected real-data targets (not observed in this session): full populations WEAP 1,612 / OMOD 13,274, seven full types total 36,440, curve tables 4,326 and points 98,718; extra targeted records can increase index totals. Pilot graph roots 61 (10mm) / 58 (Handmade); both existing graph fixtures must match exactly. A matching graph is still a historical hypothesis, not a certified optimum.

Output directories: `knowledge-cache/index/<snapshot-id>/knowledge.sqlite` + `index-report.json`; `knowledge-cache/packs/<pack-id>/manifest.json` + `weapon-graphs.json`. Index publication uses same-volume staged directory and exclusive writer lock, no replacement; failed writes remove staging in ordinary exceptions. Existing index refuses overwrite. For recovery, ensure no writer is active, preserve old output, and move an invalid index aside manually before rebuilding. Abrupt termination may leave a lock/staging directory. Windows filesystem failure/atomicity has not been verified. Index is derived and can be regenerated. Audit JSON reports missing/invalid files even if command completes with code 0; build exits 3 for missing inputs, 4 for integrity/build failures, 2 for invalid arguments/data. CLI report errors can include local filenames; keep logs private. `--query-record` takes uppercase `TYPE:FORMID`; `--curve` takes normalized archive-relative path. Queries use readonly SQLite and check integrity/FKs; pack also checks index-report digest.

## Verification in implementation session

Linux Node 22.16.0, npm 10.9.2, Python 3.13.5. GitHub connector verified source and exact planned commit; direct `git ls-remote` failed DNS, no local full checkout/locked dependencies/native cache available. The new Python tests were executed in an isolated harness using the exact relevant inspected `acquire` and `normalize_curves` helper implementations copied from the pinned source; the small raw-OMOD decoder was injected in synthetic tests. This is **not** the full repo test suite, not real graph parity, and not native Windows verification. New synthetic results: 15/15 passed. Tests cover snapshot/selection validation, duplicate-source reconciliation, mixed master, missing/tampered artifact, historic summary names, index round-trip, missing native link, reverse curve/mod dependency, bounded cycle traversal, failed staging, overwrite rejection, index-record tamper, deterministic pack format and pack tamper. The format test uses explicitly artificial graph objects, not the production compiler's real-cache parity check. Python syntax and Node wrapper syntax checked; see separate delivery log. No repository or user files were overwritten, no branch/push/PR created.

## Acceptance checklist

| Gate | Outcome |
|---|---|
| Remote source pin | Verified read-only |
| Local locked build and historical baseline | **Blocked**: full checkout/locked environment unavailable |
| Historical artifact audit and raw cache index | **Blocked**: raw cache absent |
| Synthetic manifest, DB, query, pack and failure tests | 15/15 passed in isolated helper harness |
| Real 10mm / Handmade reconstruction and graph parity | Implemented checks, **not executed** |
| Full DB and pack reproducibility on real data | **Not executed** |
| Before/after preview and reviewed regression | **Not executed**; existing scoring files deliberately unchanged |
| Windows locked build, test, filesystem and packaging acceptance | **Outstanding** |
| Current patch, legal population, benchmarks, certified grades | Not in scope; unchanged/uncertified |

**Next step:** integrate locally against the pinned source and run both baseline and real-cache acceptance. If the new tool encounters a legitimate native layout/selection not covered here, keep the old runtime active, report only the relevant aggregate error, and refine the decoder/index with a regression fixture. Do not count the implementation as a completed MI-1 gate until both native graph checks, real counts, dependency queries, deterministic compilation, and regression checks pass. Do not start MI-2 or change the active preview until the gate is reviewed.
