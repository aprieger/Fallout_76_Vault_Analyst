# Phase 5: governed community knowledge — v0.5.0

## Architecture and scope

`community.mjs` is the deterministic validation, moderation, publication, projection and aggregation service. `community-store.mjs` persists a private append-only event log; `community-cli.mjs` is its operator interface. `community-evaluation.mjs` attaches published, scoped evidence to existing evaluation, and `compare-community.mjs` reports aggregate impact. Existing TypeScript evaluation and optimization remain authoritative for hard safety controls. No server, accounts, network synchronization, UI, or game automation is included.

The base is pinned to catalog 0.3.0-seed.1, mechanics 0.3.0-mechanics.1, ratings 0.3.0-ratings.1 and ruleset 0.3.0-provisional.1. Application version and knowledge revisions are independent. No base version is bumped merely because the service is added.

## Local persistence and audit

The log envelope is `{schemaVersion:1,events:[{event,previous,digest}]}`. Each event is `{action,actor,at,data}`; `at` is UTC calendar date YYYY-MM-DD in nondecreasing order, and actor is a local attribution label, **not authentication**. Sequence is array order; `replayThrough` supports exact sequence history, `replayAt` supports end-of-day history. SHA-256 of stable sorted JSON `{event,previous}` links entries. This detects accidental edits/reordering, not deliberate full-chain rewriting or truncation. Source/submission/revision histories are reconstructed from the log; no destructive edit API. State size 16 MiB, event count 10,000, request size 1 MiB, batch 1–100. Exclusive lock and fsync/rename provide local single-writer safety; validated backups refuse overwrites. A crash may leave a lock or temporary file; confirm no writer is running, retain the original, and recover from a validated backup before removing stale locks. Do not treat this as a distributed or hostile-user security boundary. No older community store schema exists; unknown versions fail closed. Future base catalog upgrades require explicit migration/revalidation.

`data/community-schema-v1.json` describes the envelope; runtime validation in `community.mjs` is authoritative for payloads, transitions, cross-record references and hashes. All local data filenames must end in `.private.json`; use ignored `private/` for requests too. No raw inventories are accepted by community operations. Free-text fields must be manually sanitized before publication; do not enter personal identifiers, private notes, credentials or real-money trade data.

## Event reference

| Action | Data | Behavior |
|---|---|---|
| source | source metadata below | create PENDING source |
| source-review | id, status, reason | review eligibility/status |
| submit | submission below | create PENDING contribution |
| moderate | id, status, reason | validated transition; separate reviewer on approval |
| publish | id, previewHash | recompute preview; fail on mismatch or errors |
| restore | id | select prior revision; current revocation/eligibility still enforced |
| patch | gameVersion, reason | mark approved old-version claims and active sources STALE |

Source metadata: `id,title,kind,url,author,publishedAt,reviewedAt,gameVersion,authority,methodology,relevance,reuse,confidence,rationale,independenceKey`; optional `updatedAt,license`. Kinds official, patch, game-data, test, database, guide, opinion, trade, unverified. Authority primary, secondary, community, unknown. Reuse licensed (explicit license required), facts-and-links-only, unresolved, permission-required. Public HTTPS only, no credentials/query/fragment; no scraping or reproduction. Local reviewer must verify evidence and derivative-source family; labels cannot establish independence on their own. Active eligibility requires matching patch, current evidence, confidence >=0.8 and accepted reuse. Sources: PENDING -> ACTIVE/REJECTED; ACTIVE -> STALE/DISPUTED/REVOKED; STALE/DISPUTED -> ACTIVE/REVOKED, subject to eligibility. Revoked/rejected terminal.

Submission: `id,type,target,scope,payload,rationale,sourceIds,gameVersion,contributor,submittedAt,confidence`; optional `supersedes`, and build-only `origin`. Dates YYYY-MM-DD; game version four numeric components; confidence 0–1; canonical references checked; source IDs must exist. Scope keys `category,archetype,platform,star,configuration,subtype,equipmentSlot`. Platform PC/Xbox/PlayStation. Configuration lists effect IDs in increasing star order. Known categories and archetypes enforced. Revision uses a new ID and matching predecessor type/target/scope/contributor; previous approval is superseded only when successor approved. Duplicate payloads from same contributor rejected.

| Submission type | Payload | Publication |
|---|---|---|
| rating | tier S/A/B/C/D/UNKNOWN; methodology | eligible subjective evidence |
| trade | kind, desirability, observedAt; optional medium, quantity | eligible qualitative observations |
| build | name, description, archetypeId, preferences | eligible shareable build |
| alias | alias | collision-checked catalog projection |
| ruleset | parameter, value | stricter confidence/freshness settings only |
| equipment-new | proposal,name,category; optional aliases | staged, not projected |
| parameters | proposal,parameters | staged |
| compatibility | proposal,outcome; optional equipmentId; category/star scope | staged |
| restrictions | proposal,restrictions | staged |
| assessment | proposal,value,dimension,methodology | staged |
| archetype | proposal,name,preferences | staged |
| equipment-correction/effect-identity/mechanics/source-correction/patch | proposal | staged |

Moderation: PENDING -> UNDER_REVIEW/WITHDRAWN; UNDER_REVIEW -> APPROVED/REJECTED/CHANGES_REQUESTED/WITHDRAWN; CHANGES_REQUESTED -> SUPERSEDED/WITHDRAWN; APPROVED -> DISPUTED/STALE/SUPERSEDED/REVOKED; DISPUTED -> UNDER_REVIEW/REVOKED/SUPERSEDED; STALE -> UNDER_REVIEW/SUPERSEDED. Rejected, withdrawn, superseded and revoked are terminal. Approval requires another actor label and eligible sources. Actor identity/roles are not verified. Original rationale, timestamps, before/after status and decision reasons remain in audit history.

## Rating and trade policy

Exact scope matching, current game version, approved records, freshness (90 days maximum), source eligibility, independent source family, URL and contributor deduplication; meaningful consensus requires >=2 independent eligible records, sufficient confidence (>=0.8) and unanimity. Conflicting tiers/methodology or insufficient evidence return unknown; expose distributions, exclusions and reasons. Numeric score is always null. Published-only evidence is used in production evaluation. Trade kinds asking/completed/unaccepted/opinion/vendor/unverified remain distinct; desirability VERY_HIGH/HIGH/MODERATE/LOW/UNKNOWN. Exchange medium caps/barter/in-game-item only; never real-money. Platform and configuration isolation; dates and optional observation period filters. No precise prices or guaranteed sales; no price-outlier statistic because numeric market estimates are intentionally not computed. Trade observations and combat dimensions remain separate.

## Publication and evaluation

Preview lists candidate changes, conflicts, warnings, deferred claims, version and preview hash; semantic validation guards alias collisions/prefix shadowing and conservative threshold changes. Only alias additions and stricter `minConfidence`, `knowledgeMaxAgeDays`, `ratingMaxAgeDays` are projected to base catalog/ruleset. Existing stable IDs are preserved, static base files unchanged, and revision IDs/hashes record projected changes. Full new-item/retirement, mechanics, compatibility, assessment and archetype promotion are deferred; their submissions remain auditable but cannot affect scores. Conflicts across all overlapping scopes are not comprehensively resolved. Explicit restore chooses a past publication but never revives currently revoked/disputed/stale evidence. Patch events conservatively stale old-patch sources and submissions; targeted canonical revalidation remains manual. The evaluator accepts published evidence only, with separate provenance and versions; ratings never raise mechanical confidence or convert to numeric scores. Community disagreement may move an unprotected item to REVIEW. Existing hard protections and production no-scrap gate are unchanged. Optimization checklist evidence fingerprints include community revision/evidence; changes can block prior confirmation, requiring explicit revalidation. No in-game action is performed.

## Build sharing

`build-share` takes `{profile,description,publicName}`; only validated preference fields, archetype, explicit public name and description are emitted. Profile ID, character ID, notes and active status are excluded. `build-export` takes `{id,asOf,output?}` and returns schemaVersion 1 envelope with id, gameVersion, author, sourceIds, build. Optional output must be a new `.private.json` file. `build-import` takes `{envelope,submission}` (submission metadata id, contributor, submittedAt, sourceIds, gameVersion, rationale, confidence); imported builds enter PENDING, not active. `build-compare` takes `{left,right,asOf}`; `adopt` takes `{id,asOf,profiles,newId,activate?,output?}`, returns a new profile list, inactive by default, never overwrites existing profiles. User explicitly decides to save/adopt; no character or inventory data is shared. Only applicable published builds can be browsed/exported/adopted.

## Windows usage

```powershell
npm ci
npm run build
npm test
npm run community -- --help
New-Item -ItemType Directory -Force private | Out-Null
$store = 'private/community.private.json'
npm run community -- $store batch data/community-source-seed.json
npm run community -- $store list
npm run community -- $store audit
npm run community -- $store coverage 2026-12-07
npm run community -- $store preview 2026-12-07
npm run community -- $store backup private/community-backup.private.json
node validate-community.mjs
```

The source seed contains only an official public reference and a source-review event. It intentionally creates no rating. Use actual independently checked evidence for contributions. For a complete **synthetic** publication/dispute scenario see `validate-community.mjs` and `community.test.mjs`; do not import synthetic claims into a production store.

For individual requests save a JSON event using PowerShell `ConvertTo-Json -Depth 20 | Set-Content -Encoding utf8 private/event.private.json`, then run `npm run community -- $store event private/event.private.json`. A publication event uses `{action:'publish',actor:'reviewer',at:'YYYY-MM-DD',data:{id:'revision-1',previewHash:'<exact previewHash from preview>'}}`. Review the preview before submitting; use a fresh date and source set. Restore with `action:'restore'`, `data:{id:'revision-1'}`. For aggregation request use `{type:'rating',target:'weapon:railway-rifle',scope:{category:'weapon',archetype:'full-health-ranged'},asOf:'2026-12-07'}`. Save to ignored request file; run `npm run community -- $store aggregate private/query.private.json`. `filter` supports type/status/target/gameVersion/contributor. See CLI help for other commands.

```powershell
$export = 'C:\private\itemsmod.ini'
npm run evaluate -- $export --community-store $store --platform PC --archetype full-health-ranged --archetype low-health-ranged --as-of 2026-12-07T20:00:00Z
node compare-community.mjs $export $store 2026-12-07T20:00:00Z
```

Optimization requests may specify `evaluation.communityStore` and `evaluation.platform`; see PHASE4.md for existing workflow commands. Community store option is explicit, not default. The aggregate comparison accepts an optional existing private workflow file as fourth argument to count newly blocked checklists; it is read-only.

## Acceptance and limitations

Linux Node 22.16.0 / globally installed TS 5.8.3 build and 143 tests passed; 85 existing + 58 new. Locked TS 5.9.3 installation blocked by registry DNS/cache; Windows CI configured but not executed here. Real inventory unchanged: 1095 records, quantity 1679, 246 matched equipment, 541 matched effects, zero ambiguous/unmatched/missing slots, 541 unknown compatibility checks, no numeric scores, 245 REVIEW/1 PROTECTED/0 scrap, all 9 Phase 4 workflow checks passed. Source-only community seed has one reviewed source and zero contributions/revisions; no increase in verified mechanics or actual rating coverage. See aggregate reports. Synthetic tests prove mechanism, not actual game facts. Full authenticated multiuser/community-facing platform, comprehensive canonical promotion and conflict resolution, reliable cross-snapshot identity, complete verified knowledge and graphical workspace remain incomplete. Phase 6 was not started.
