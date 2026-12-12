# Phase 7.2 — Knowledge foundation implementation and completion report

**Status:** engineering implementation delivered locally; live-game knowledge acceptance gate remains blocked. Not a production scoring release. Package version remains 0.6.0 (target 0.7.0).

## Baseline and plan

The Phase 7.1 archive reconstructed the exact Git tree `9edc8d82d2bb5c2b844808abdffa49d96ab43710` of main commit `36805c5d62779161952c8a02e243a2b7b60be423`. Baseline build and 177 tests passed. Implementation order: (1) typed claim/source/methodology/scope contracts and semantic validation; (2) patch/freshness/lineage/conflict handling; (3) reviewed benchmark and mechanical model bridge; (4) validated versioned releases with atomic local publication and rollback; (5) aggregate inventory gap report; (6) narrow sourced research packet; (7) synthetic vertical slice and regressions. Phase 7.3+ category evaluators, policy changes and GUI changes are excluded.

## Implementation

| Module | Responsibility |
|---|---|
| `knowledge-claims.ts` | Typed sidecar, finite property registry, reviewed source and scope validation, claim projection, dependency and conflict handling, explicit compatibility exceptions, benchmark/reference/model selection |
| `knowledge-coverage.ts`, `knowledge-gaps.mjs` | Pure inventory-derived gap report and CLI; aggregate by default, explicit private details |
| `release-manifest.mjs`, `knowledge-release.mjs` | Exact byte hash pinning, v1/v2 loading and complete semantic validation |
| `knowledge-store.mjs`, `knowledge-release-cli.mjs` | Immutable local release storage, exclusive writer lock, atomic pointer selection, validated publication and explicit rollback |
| `data/knowledge-schema-v1.json`, `data/knowledge-release-schema-v2.json` | Structural schemas; TypeScript runtime validation remains authoritative for semantic and cross-reference checks |
| `phase7-knowledge.test.mjs`, `test-fixtures/phase7-knowledge.mjs` | Synthetic-only fixtures and tests, included in normal test command |

Release `7.2-knowledge.1` pins 17 datasets. The exact original `7.1-foundation.1` manifest is retained in `data/releases/`. Existing catalog, ratings, assessments and legacy ruleset remain unchanged. New sidecar datasets: `knowledge-sources`, `claims`, `research-candidates`, `mechanics`, `benchmarks`, `scenarios`. No production numeric scores, live compatibility changes, or recommendations are generated from pending knowledge. Legacy stamps are not silently upgraded. No state schema or workflow migration; no admin GUI or new runtime dependencies.

### Review and publication contract

A current approved claim requires a reviewed methodology, supported canonical scope, matching registered unit/value, reviewed evidence with permitted reuse, independent source lineage, exact patch, valid timestamps and applicable dependencies. Contradictory evidence requires explicit reviewed resolution. Historical records and pending candidates remain separately queryable; they cannot become current model inputs. Compatibility exceptions require explicitly reviewed general/specific scope relationships. Model/benchmark selection checks projected current claims, exact context and legal reference configurations. Reference mods/intrinsics are rejected until a verified registry exists. Health count uses the existing count unit; scenario IDs are provisional, not certified player assumptions. No automatic verification of source authenticity or truth, no automatic approval, no automatic network-driven patch update. SHA-256 checks integrity, not authorship/signature. Semantic ID immutability is enforced for scoped claims and other registered review records, not a universal guarantee for arbitrary dataset revisions.

Release publication captures and validates bytes, stages a complete digest-named release, validates staged contents, then updates the active pointer. Prior revisions are retained; rollback selects an existing release, never edits workflow history. The optional private store is used only by the knowledge status/gap tools, not legacy CLI/GUI scoring. A new candidate release requires explicit revised datasets, hashes, predecessor and review decisions; no production hash regeneration shortcut. On Windows directory fsync is skipped; actual NTFS atomic replacement and failure recovery still need native acceptance. A crashed writer can leave a lock/staging directory; inspect for active writers before manual recovery. No automatic retention policy.

## Research and evidence gate

Research cutoff 2026-12-11T17:17:08Z. December 1 World Pets release notes confirm version 1.7.28.12; December 10 follow-up deployment is documented but exact post-update client version and effect impact remain unconfirmed. Active sidecar `gameVersion:null`, `patch.status:unconfirmed`. Six source records and 20 pending claims (12 December, eight historical armor facts), zero approved current claims, zero approved models, zero benchmark anchors; nine provisional scenarios. Pending claims are paraphrased facts and links, not wholesale copyrighted tables. Source review and reuse approval remain outstanding. Mirrors of publisher releases share a lineage, not independent corroboration.

Sources:
- https://bethesda.net/en-US/news/fallout-76-world-pets-release-notes
- https://steamcommunity.com/app/1151340/announcements/
- https://www.reddit.com/r/fo76/comments/1yhkx6k/world_pets_update_december_10/
- https://fallout.bethesda.net/en-US/news/fallout-76-the-backwoods-release-notes
- https://fallout.bethesda.net/en-US/news/fallout-76-the-slasher-release-notes

The first synthetic reviewed vertical slice uses fake catalog/source IDs: clean damage 100 + 20 = 120; synthetic anchors 50–150 normalize to 70/B. The test exercises review projection, mechanical processing, exact-group benchmark selection and score conversion. It is NOT a verified Fallout 76 build or rating. A real vertical slice requires exact live patch confirmation, permission/review of source evidence and a controlled measurement protocol. Start with one observable weapon effect (e.g. frozen-target damage), record exact weapon/level/mods, target and status, perks/health/team and patch, run matched control and effect trials, document repeatability, operation stages and legal reference anchors. Do not assume observed effect ratio establishes full DPS. Review and publish only after independently supported evidence. Then research common armor effects in regular armor and PA separately, common ranged families and all 12 fourth-star occurrences. No claim-count proxy for newly gradeable items.

## Verification

Linux Node 22.16.0/npm 10.9.2, available TypeScript 5.8.3. Locked dependency installation (`npm ci --offline --no-audit --no-fund`) failed because TypeScript 5.9.3 was not cached; available compiler passed. Native Windows and browser testing not performed. Build passed; full suite 214/214, 177 prior tests plus 37 knowledge tests. Structural JSON schemas validated against checked-in data using Python jsonschema (development verification only, no runtime dependency).

At the same explicit evaluation timestamp, original and updated aggregate evaluation CLI reports were byte-for-byte identical. Inventory: 1095 records, 246 matched equipment, 541 matched effect occurrences, 105 distinct effects, 12 four-star occurrences. Recommendations: 245 REVIEW, 1 PROTECTED, 0 KEEP, 0 TRADE, 0 SCRAP_CANDIDATE. No private inventory included. Conventional equipment: 233; definitive configuration grades 0. Aggregate gap keys: 2358 (1213 critical), ten related pending claims. These are research questions, not 2358 unique verified mechanics; repeated context/scope questions are distinct. Newly evaluable items remains null without complete criterion dependency graphs. Full aggregate report supplied separately; summary under `reports/phase7.2/`.

## Windows usage (PowerShell)

From repository root:

```powershell
npm ci
npm run build
npm test
npm run test:knowledge
npm run knowledge:release -- status
npm run knowledge:gaps -- --input "C:\path\itemsmod.ini" --aggregate
```

For explicitly requested private detail (must not already exist; keep out of Git):

```powershell
npm run knowledge:gaps -- --input "C:\path\itemsmod.ini" --private-output "C:\private\research.private.json"
```

Publication/rollback smoke test using isolated storage:

```powershell
$store = Join-Path $env:TEMP ("vault-knowledge-" + [guid]::NewGuid())
npm run knowledge:release -- publish --store "$store" --manifest data/releases/7.1-foundation.1.json
npm run knowledge:release -- publish --store "$store"
npm run knowledge:release -- list --store "$store"
npm run knowledge:release -- status --store "$store"
npm run knowledge:gaps -- --input "C:\path\itemsmod.ini" --aggregate --store "$store"
npm run knowledge:release -- rollback --store "$store" --revision 7.1-foundation.1
npm run knowledge:release -- rollback --store "$store" --revision 7.2-knowledge.1
```

Status defaults to checked-in data; selected store is opt-in for status and gaps. Publisher defaults to `private/knowledge`. Current legacy evaluation deliberately does not read the store. `--as-of` accepts explicit UTC for status/validate/gaps. Validate candidate data without selection using `knowledge:release -- validate --data-dir DIR --manifest FILE`.

## Acceptance and limitations

- Schema, semantic claim validation, release pinning/publication/rollback, aggregate gap reporting, synthetic reviewed slice, unchanged legacy regression: passed locally.
- Current-patch publication and actual reviewed equipment vertical slice: **blocked**; no live data promoted and no grades fabricated. Research packet is not complete coverage.
- Windows native acceptance, locked dependencies and current-source human review: outstanding. Full community projection, score evaluator wiring, category-specific formulas, actual action-policy and GUI integration: later milestones.
- Production scrap remains disabled, SELL/SCRIP shadow-only, recommendation policy unchanged. No remote GitHub change or PR made; local package and patch supplied for manual integration. No private source inventory or private store shipped.

**Do not mark Phase 7.2 knowledge-validation exit gate passed or activate production scoring until the live patch and reviewed real vertical slice are established.**
