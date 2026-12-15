# Phase 6 — local graphical MVP (0.6.0)

Partial Phase 6 release, based on main commit `70ad8f78880737fa6370527976944ed479ec3376` (verified through GitHub). No remote branch or PR created.

## Start on Windows

Use Node.js 22 and PowerShell from the extracted repository root:

```powershell
npm ci
npm run build
npm test
npm start
```

Open http://127.0.0.1:4176/ (use this exact host, not localhost). Stop with Ctrl+C. `npm run dev` restarts the server when watched server code changes. The archive includes compiled core output, so `npm start` can also launch directly using Node without installing dependencies. Build/test tooling requires TypeScript. Existing CLI commands are unchanged.

## User guide

Choose Import inventory; select or drop an Invent-O-Matic-Extractor 3.02 JSON export with .ini or .json extension, up to 25 MiB. Review counts, warnings and the normalized sample, then confirm or cancel. Identical content is deduplicated. Switch snapshots and characters using the header. Dashboard totals are snapshot-wide; recommendation counts follow the character selector. Browse Weapons or Armor, search effects or names, combine category/star/recommendation filters, sort, and inspect an individual record. Recommendations supports selected-record bulk review/protection/override operations with a preview and confirmation; use the item dialog for individual controls and notes. Review checklists are organizational only. Build Advisor creates and activates archetype profiles for future imports; it does not recompute historical evaluations. Community Database browses base catalog, effects and sources. Import History opens, compares or deletes snapshots. Settings changes theme and exports aggregate reports or explicitly private application data.

## Architecture and persistence

`web/server.mjs` serves the static frontend and JSON POST /api on loopback; `web/service.mjs` calls the existing importer, evaluator, optimization and checklist modules. No scoring is duplicated in the UI. The service uses a version-1 JSON store at `private/web/application.private.json` (override directory via VAULT_DATA_DIR); port defaults to 4176 (override PORT). Writes use exclusive lock files and temporary-file replacement. Snapshot identities are content-checksum based; no automatic decision transfer between changed exports. Raw export text is not stored as a separate file; normalized inventory and evaluation results are private. No existing CLI workflow or community store is automatically migrated into the GUI. Back up the entire private directory with server stopped; for recovery retain a copy of existing data before restoring a compatible backup manually with server stopped. No automated restore or migration utility is implemented. Browser theme and selected snapshot are stored in localStorage.

Host/origin checks, bounded requests, HTML escaping and restrictive CSP are local defense-in-depth. No authentication or multiuser authorization. Do not expose this server publicly. A crashed writer can leave a lock file; verify no process is writing before manually removing a stale lock. State validation is limited, not a complete corruption recovery system.

## Scope and limitations

Implemented: preview/confirmation, persistent snapshots, dashboard, paginated presentation of equipment, basic filtering and sorting, detailed imported/evaluated data, bulk and individual controls, review checklists, basic build profiles, catalog browsing, aggregate and private JSON exports, theme and snapshot history. Partial: character scoping, filtering/sorting breadth, comparison, build management and settings. Missing: CSV ingestion/export (no verified exporter CSV sample), comprehensive armor set analysis, historical re-evaluation, manual reconciliation transfer, shared build GUI, community administration and publication GUI, active community projection in GUI, full knowledge governance, comprehensive restore/deletion and migrations, public authentication, formal accessibility testing and full browser acceptance. Existing Phase 5 CLI remains available. No production scrap or in-game actions are enabled. No new mechanics evidence or ratings were added; target version remains the existing 1.7.28.12 and imported game version is unknown.

## Verification and manual acceptance

Baseline 143 Node tests passed; updated suite 147 passed (4 new service tests). Build and semantic validation passed using available TypeScript 5.8.3; locked 5.9.3 installation was blocked by unavailable npm registry/cache. Offline audit output reported zero vulnerabilities, not a fresh online audit. Linux Node 22.16.0; Windows Phase 6 not tested. Chromium was blocked by administrator policy before rendering; optional synthetic `web/browser-check.py` was attempted, not passed. No screenshots or formal accessibility claims. Aggregate regression files in `reports/phase6/` contain no raw inventory. Representative totals: 1095 records, 1679 quantity, 246 matched equipment, 541 matched effects, zero production scrap candidates; 245 REVIEW, 1 PROTECTED. Optimization 9/9, community 6/6 (synthetic only).

Manual acceptance on Windows: open dashboard, import and cancel then confirm, compare aggregate totals with CLI, search weapons and armor, inspect a four-star item, check unknown scores, apply a temporary review/protection/override, create a review checklist and check revalidation, create a build and reimport changed data, compare snapshots, browse catalog, export aggregate report, restart and verify persistence. Use isolated test data (`$env:VAULT_DATA_DIR = Join-Path $env:TEMP 'vault-analyst-phase6-test'`) and do not alter real decisions during tests. Verify dark/light, narrow layout, keyboard navigation and browser console. The GUI is not release-certified until these checks are completed.
