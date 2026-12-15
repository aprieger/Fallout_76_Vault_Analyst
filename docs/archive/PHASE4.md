# Phase 4 architecture and workflow contract

## Architecture and versioning

`optimization.ts` is a typed, local, deterministic layer over `Item` and `ItemEvaluation`. It consumes rather than edits the evaluator results. The public APIs are `newState`, `queues`, `filterQueues`, `counts`, `bulkControls`, `createChecklist`, `checklistAction`, `refreshChecklists`, `reconcile`, `cleanupReport`. Types: `Control`, `Action`, `EntryStatus`, `Checklist`, `ChecklistEntry`, `Decision`, `State`, `QueueEntry`, `Filter`. `state-store.mjs` provides `validateState`, `safeStatePath`, `loadState`, `withState`. `optimize.mjs` evaluates an export and exposes the CLI; `evaluateExport` and `markdownReport` are reusable. `synthetic-checklist.ts` is an isolated test harness that invokes the existing synthetic policy; do not call it on real exports. `validate-optimization.mjs` reproduces the real regression using temporary state.

Application 0.4.0; local user state schema 1; checklist schema 1; cleanup report schema 1. Catalog 0.3.0-seed.1, mechanics 0.3.0-mechanics.1, evaluation ruleset 0.3.0-provisional.1 unchanged. No previous persisted optimization state exists to migrate. Unsupported schema versions are rejected. Future changes need an explicit migration, preserving old files and history; do not silently rewrite older versions. No new canonical data records or runtime dependencies.

## CLI usage

Node 22, `npm ci`, `npm run build`. Quote paths on Windows. Use a private directory outside Git and an existing parent directory. Every command reimports the exact export and evaluates equipment only (weapon/armor flags and protective apparel, including chassis and underarmor). Other imported records remain in inventory, not gear queues.

```
npm run optimize -- "path/to/itemsmod.ini" "path/to/state.private.json" report
npm run optimize -- "path/to/itemsmod.ini" "path/to/state.private.json" list "path/to/request.private.json"
npm run optimize -- "path/to/itemsmod.ini" "path/to/state.private.json" control "path/to/request.private.json"
npm run optimize -- "path/to/itemsmod.ini" "path/to/state.private.json" create "path/to/request.private.json"
npm run optimize -- "path/to/itemsmod.ini" "path/to/state.private.json" checklist "path/to/request.private.json"
npm run optimize -- "path/to/itemsmod.ini" "path/to/state.private.json" history "path/to/request.private.json"
```

Each request file contains a JSON object. Examples below are independent request contents, not shell code. Replace `<ROW_ID>` with the exact `item.id` from the private list. Reuse the same `evaluation` settings throughout a checklist, otherwise evidence can change. Default is general-purpose archetype, current time, target version from catalog, import patch unknown. `evaluation` accepts `archetypes` (array), alternatively `profiles` (full Phase 3 profiles), `preferences` (Phase 3 user preferences), `gameVersion`, `importGameVersion`, `asOf` (ISO timestamp). Explicit import version is user attribution, not mechanics certification; supported exporter version 3.02 does not supply a game patch field. `asOf` is for historical/reproducible evaluation only; omit for normal current safety checks.

**List private row IDs and evidence** (explicit detailed opt-in):
```json
{"detailed":true,"filter":{"recommendation":"REVIEW","reviewed":false},"sort":"confidence"}
```
Filter fields: `recommendation`, `character`, `location` (`player`/`stash`), `category`, `stars` (number or null), `minConfidence`, `reviewed`, `protected`, `profile` (profile ID), `dimension` (`known` or `unknown`, any matching dimension). Sort by `id`, `name`, `confidence`, `stars`; null name/star sorts last, not zero; tie-break by row ID. Queue entries contain complete references to normalized item and evaluation, separate `automated` and `effective`, user controls, hard and effective protection, checklist IDs. All five queue counts exist even if empty.

**Protect, preview first:**
```json
{"ids":["<ROW_ID>"],"action":{"key":"protected","value":true,"note":"Personal collection"},"preview":true,"detailed":true}
```
Run `control` with that request; remove `preview` or set false to apply. Other keys are `favorite`, `collection`, `tradeHold`, `reviewed`, `disposalIntent` (boolean), and `override` (`KEEP`, `TRADE`, `REVIEW` or null). Set false to clear boolean, null to undo override. Notes are recorded in decision history, not canonical knowledge. Review status is independent of checklist state. The latest note can be retrieved from history. Hard protection always wins; favorite/quest/transfer restrictions cannot be removed by the user. User protection/favorite/collection/trade hold also mask overrides. Disposal intent does not authorize disposal. The current production scrap policy prohibits both override to scrap and a real scrap checklist. Unknown numeric scores remain null; an organizational KEEP or TRADE is not a verified recommendation or trade eligibility.

Bulk control and checklist actions deduplicate IDs, sort deterministically, allow partial success, and report successful/skipped/rejected counts. Invalid actions reject the request. Use `detailed:true` for row-level reasons. Repeating a completed control is skipped; preview returns proposed results without persisting state. User decision IDs are sequential and stable inside one snapshot state. Single local actor; no account IDs.

**Create review checklist** (`create`):
```json
{"name":"My review session","description":"Inspect before deciding","kind":"review"}
```
Optional `character` scopes the checklist. CLI returns its ID, e.g. `checklist-1`. No actual scrap checklist is available in production.

**Add selected rows** (`checklist`):
```json
{"checklistId":"checklist-1","ids":["<ROW_ID>"],"action":"add","detailed":true}
```
Then send the same request with `action` set to `review`, `confirm`, then `complete` as appropriate. `review` records inspection; `confirm` is explicit organizational confirmation only, not completion or authorization to scrap; `complete` is a user-reported milestone. Other actions are `skip`, `remove`, `revalidate`. Protection can be added at any time. A changed item, evaluation evidence, build/collection preferences, flags, catalog/ruleset or controls invalidates the fingerprint. Revalidate explicitly to reset to pending if same revisions, otherwise create a new checklist. Confirm/complete cannot proceed on protected items. Completed/skipped/removed entries keep history; removal is an explicit state, not deletion. Reports compute checklist status (empty/open/requires-review/closed). Historical decisions remain in audit history. Read-only CLI commands refresh the display but don't persist changed status; a mutation performs the same checks before writing. There is no direct game connection, no game actions, no guarantee of a scrap reward. Synthetic-only policy harness exercises eligible scrap transitions in memory, not through CLI.

**Aggregate report** (`report`):
```json
{"format":"markdown","output":"cleanup.private.md"}
```
Default format is JSON. Optional `filter`, `checklistId` and `ids` restrict scope. Explicit `detailed:true` includes individual item, character, evaluation, row/checklist IDs and private names. `output` must use `.private.json` or `.private.md`, must not already exist, and should be outside the repo. Otherwise output is stdout; do not share detailed console logs. `history` also requires `detailed:true`.

## Cleanup report schema 1

Fields: `schemaVersion`, `applicationVersion`, `generatedAt`, `snapshotId` (redacted by default), `catalogRevisions`, `rulesetVersions`, `gameVersions`, `importGameVersions`, `records`, `characterScope` (count by default), `automated`, `effective`, `reviewed`, `protected`, `overrides`, `quantity`, `unknownQuantityRecords`, `weight`, `stashWeight`, `category`, `location`, `knownScores`, `unknownScores`, `exclusionsByReason`, `compatibility`, `checklists`, `warnings`. Weight objects are known subtotals and unknown row counts; never substitute zero for an unknown row. Subtotals use imported weight fields × quantity, with separate stash weight. Not an estimate of guaranteed weight freed. Checklists include kind, derived status, progress by entry status, aggregate blocked reasons; explicit detail adds private IDs/names and entry data (excluding internal fingerprints). Selected reports scope item counts/weights to selected entries; full-scope checklist progress can retain missing/removed historical rows. The Markdown format includes a human-readable summary and the complete JSON. CSV is not implemented. A full report's default redaction does not anonymize broad inventory aggregates; review before sharing.

## Snapshot safety and local privacy

CLI snapshot ID is `evaluation-` + SHA-256 of exact export bytes, row IDs append importer row index. Canonical identity is not owned-instance identity. Same bytes reuse state. Any changed bytes, including row reorder, renames, quantity/location/effect changes, require a new state file; the old file is not overwritten. `reconcile(previous,current)` proposes rows sharing canonical ID and ordered effect IDs for manual review, even if only one possible match; all statuses are manual-review. No decisions transfer automatically, no disappearance is treated as scrapping. Keep separate private files for previous snapshots and use old exports locally when comparing; a full snapshot history/instance database remains outstanding.

State is separate from game knowledge and includes controls, checklist entries, evaluation fingerprints and audit decisions. All are sensitive. State schema validation checks scoped IDs, controls, checklist entry states and history shape; corrupted JSON/unsupported versions fail instead of resetting. `.private.json` naming required, checks against the original export path/inode, exclusive `.lock`, temporary file with restricted mode, fsync and atomic rename. Never overwrite the export or an existing output report. Use a private folder outside the repo, backups under your control, and OS access permissions. Local state is unencrypted, single actor, not tamper-proof or a multiuser service. If a crash leaves a lock, confirm no process is running before deleting that lock. Files are ignored by Git but cannot prevent deliberate force-add. No automatic uploads, no telemetry. State can be deleted locally after backup; no server account or credential handling. Do not store or commit your private export, state, requests, logs or detailed reports.

## Validation

```
npm ci
npm run build
npm test
npm run coverage -- "path/to/itemsmod.ini"
npm run evaluate -- "path/to/itemsmod.ini" --archetype full-health-ranged --archetype low-health-ranged --as-of 2026-12-07T20:00:00Z
node validate-optimization.mjs "path/to/itemsmod.ini"
```

The last script asserts the specific representative inventory baseline and workflow, not arbitrary inventories. Existing 64 tests plus 21 new tests passed locally; see development report for environmental limits and outstanding acceptance. No Phase 5 implementation.
