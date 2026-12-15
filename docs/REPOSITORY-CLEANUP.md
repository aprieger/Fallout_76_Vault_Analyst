# Phase 7.3 repository maintenance — 2026-12-15

## Status

Structural cleanup only, based on the supplied full working-tree backup (including its uncommitted continuation changes). The active release, source pins, scoring models, legal/approval gates, original acceptance population and safety policy are unchanged. Phase 7.3 remains open: 38/61 original rows have scoped calculations, 39/62 newer rows have scoped calculations, and 0/61 definitive optimized or installed grades. Goal remains 55/61; no Phase 7.4, production claim approval, or actionable SCRAP, SELL/SCRIP change.

## Migration on Windows

Extract the source ZIP into a **fresh directory**, not on top of the old project. The archive contains neither the `.git` history nor any local application state, exports or raw game assets. Keep the full original backup. Copy the existing `private/` directory into the new project if you want to carry your local state forward; alternatively keep private data in its existing external location. The source build requires Node 22 and Python 3.10+ for native research. In PowerShell from the new root:

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
npm start
```

The app runs locally at http://127.0.0.1:4176/. For continued native research, use the original complete cache by absolute path, or create the smaller cache below. Do not delete the original. Replace the placeholder paths with your actual local locations.

```powershell
py -3 tools/prepare-minimal-cache.py 'C:\backup\Fallout_76_Vault_Analyst\knowledge-cache' '.\knowledge-cache'
$cache = Join-Path (Get-Location) 'knowledge-cache'
$original = '.\private\itemsmod.ini'
$inventory = '.\private\itemsmod(2).ini'
New-Item -ItemType Directory -Force reports | Out-Null
node weapon-certification.mjs $cache --continuation > reports/certification-integrated.json
node weapon-unified.mjs $cache --acceptance $original --continuation > reports/unified-continuation-acceptance.json
node weapon-unified.mjs $cache --general $inventory --continuation > reports/unified-continuation-general.json
```

The minimal-cache script verifies the SHA256 of all 21 pinned files before creating the destination and copies those files plus available startup build/archive/hash metadata. Tested with the supplied full cache: 24 files, 33,351,775 bytes. All three continuation commands and the older inventory grading command ran successfully using only this cache. The minimal cache does not contain extracted textures, meshes, music, loose curves or unrelated assets; it is sufficient for the tested snapshot workflows, not a replacement for future acquisition or the full research archive. No raw cache files are included in the source ZIP.

If you want to retain Git history, use a separate clone or make a copy of your backed-up Git working tree; reconcile source changes including deletions (see path map). Review `git status` before staging, and ensure the new `src/`, `tests/`, `evidence/`, `test-fixtures/`, and `docs/` files are included. Do not blindly overlay the ZIP, reset your repository, or rewrite history. No remote action was performed. Previously committed reports remain in Git history until a separately authorized history rewrite.

## Changes and file policy

- TypeScript sources are in `src/`. Generator now writes `src/catalog.ts` and `src/gear-data.ts`; `tsconfig.json` maintains flat `dist/` output. Existing root JS CLI names and compiled import paths are unchanged. Root Node tests moved to `tests/`, with relative paths rebased; the web and Python suites remain colocated. Optional browser smoke creates its report directory before writing screenshots.
- Permanent native reference data, provenance and small claim reviews are under `evidence/`; regression-only input/output fixtures under `test-fixtures/`. The moved JSON bytes are unchanged. All 49 preexisting tracked data files and the new native handoff manifest are preserved byte-for-byte, including historical paths inside immutable candidate releases. Evidence and fixture JSON use the LF Git attribute to prevent checkout-induced hash changes. Historical paths in immutable data may be resolved using the path map.
- Historical documentation moved to `docs/archive/`. Active contract, task list, roadmap, handoff, source verification, future optimizer and README stay at root, with a consolidated changelog. The duplicate certification report is represented once. Historical output references refer to the backed-up checkpoint; no requirement to preserve every generated file in the live repository.
- Generated JSON reports, logs, root report outputs, compiled JS, generated TypeScript, dependencies, raw assets, local config/state, and `.git` are not shipped. `reports/` is now disposable. Keep private exports out of Git. The source package allowlist excludes local-only directories and private filename patterns; source files under allowed directories should still be reviewed for accidental private content.
- `python tools/package-source.py NEW.zip` generates a new source-only ZIP without overwriting an existing ZIP. It does not require Git or a build. All historical output bytes remain in your original backup; the new ZIP includes only durable evidence and fixtures, not every historical report.

See [file map](archive/cleanup-file-map.json) for path changes, removed non-private output filenames, and checksums of byte-preserved relocated files. Historical docs are retained for reference, not treated as current instructions. The active `data/` release bytes have not been repinned.

## Regression validation

- The user-supplied pre-cleanup Windows run passed clean locked npm install, build and all 442 tests, and measured 2.317 seconds for unified continuation acceptance. These are baseline results, not a new Windows execution.
- Cleaned layout: Linux Node 22.16.0, TypeScript 5.9.3 from the supplied locked installed dependency, clean regenerated build and semantic validation; 379/379 Node tests and 63/63 Python tests.
- Complete parsed JSON equality for certification-integrated, unified-continuation-acceptance, unified-continuation-general versus the supplied Windows outputs. Exact legacy inventory-grading JSON equality versus the pre-cleanup report. No newly approved grades or safety changes. All 21 native cache hashes validated; all relocated evidence/fixture bytes and all canonical data files preserved.
- Both relocated claim-review tools run; numerical review results match retained historical reports, but the reference-result input digest differs because the available fixture has different bytes from the original historical input. No fabricated equality of those hash fields.
- Windows clean install and smoke testing of the *new layout* remain to be run locally. The optional browser Playwright test is not part of the automated suite and was not executed. No change to application behavior intended beyond filesystem organization and creating the optional screenshot output directory.
