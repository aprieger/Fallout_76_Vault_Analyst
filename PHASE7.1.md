# Vault Analyst — Phase 7.1 evaluation foundation

Implementation report | 2026-12-11 | local development snapshot, package 0.6.0 | target release 0.7.0

## Status and baseline

Foundation implemented as an additive, deliberately unrated layer. Tested locally against the supplied ZIP, whose embedded commit is `d53db284b8bacee0ccbefae2f86f46ff3a6a457a` (same as audited GitHub main). No branch or PR created: GitHub rejected branch creation with HTTP 403. This archive does not certify Phase 7 production readiness. The Phase 7.0.1 specification remains the authority; the package version stays 0.6.0 until release approval.

## Implementation plan and outcome

1. Audit Phase 6 architecture and establish the baseline: done; 147 tests passed.
2. Add shared data contracts, finite-value and reference validators: done for the foundation interfaces and scoring/mechanical model inputs. Full external V2 result/state schema validation deferred with persistence.
3. Resolve typed export observations without changing import/matching: done for identity, level, variant, effect slots, selected numeric card observations and explicit automatic/charge display labels. Missing mods, intrinsic mechanics, rate/range/accuracy scales and adjustment state remain unknown.
4. Add declarative mechanical infrastructure and explicit compatibility exceptions: done for supported stages, operations and stacking policies; no production formulas populated. Custom verified stacking is rejected until implemented.
5. Add score normalization, interval engine, S–D thresholds, coverage and per-dimension confidence: done for synthetic/approved caller inputs; no production benchmarks or scoring profiles activated.
6. Add optional intelligence and resolved configuration to legacy results: done. Legacy assessment, preference fit and recommendations preserved.
7. Establish pure snapshot evaluation and versioned run fingerprints: done as a core API; CLI reuses batch evaluation. Service persistence, pass-two comparisons and migration deferred.
8. Run build, regression tests and private aggregate comparison: done locally; Windows and locked dependencies remain outstanding.

## Architecture and changes

| File | Purpose |
|---|---|
| `intelligence-types.ts` | Claim, observation, configuration, grade/value/action and other V2 contracts. |
| `foundation-validation.ts` | Finite numbers, safe JSON keys, bounded JSON depth/array size, stable ID helpers. |
| `configuration.ts` | Separate typed observations from normalized Item; explicit missing knowledge and null fingerprint for incomplete configuration. |
| `mechanics.ts` | Bounded condition grammar, three-valued truth, claim/dependency/unit/reference validation, explicit stage ordering and modifier processing. |
| `scoring.ts` | Scoped monotonic benchmarks, candidate grade boundaries, weighted intervals, coverage and dimension-local confidence. |
| `intelligence.ts` | Conservative unrated V2 adapter; specialized gear conventional combat is not applicable. |
| `snapshot-evaluation.ts` | Pure batch and sorted snapshot evaluation; canonical JSON, injected SHA-256 hashing and run contract. |
| `evaluation.ts` | Optional additive `intelligence` and `resolvedConfiguration` fields. |
| `compatibility.ts` | Optional explicit `supersedesRuleIds` for validated specific-item exceptions; legacy conflict behavior retained when no exception is supplied. |
| `evaluate.mjs` | Uses shared batch evaluator without changing report contract. |
| `release-manifest.mjs`, `data/knowledge-release.json` | Pin exact source dataset bytes by SHA-256, validate production-disable flags, choose ruleset through manifest rather than hardcoded filename. |
| `data/foundation-methodology.json`, `data/foundation-methodology-schema-v1.json` | Versioned disabled-production methodology record, proposed cutoffs, empty mechanical/benchmark/scenario data. Runtime checks are dependency-free; schema is documentary, not an added JSON Schema engine. |
| `.gitattributes` | Keep pinned JSON data LF across Windows/Linux. |
| `generate-data.mjs`, `validate-data.mjs` | Load and validate pinned datasets; generated TS and dist produced by build, not manually edited. |
| `phase7-foundation.test.mjs`, `package.json` | 30 new synthetic tests; included in existing npm test/CI; dedicated `npm run test:foundation`. |

### Key decisions

- The original normalized `Item`, existing match IDs, raw card entries and importer schema remain unchanged. Displayed damage and resistance channel numbers retain raw indices; no interpretation of channel IDs into named damage types. AP cost and capacity are displayed observations, not base stats. Explicit `$Automatic`/`$Charge` labels are treated as observations only; `$SingleFire` does not establish semi-automatic mechanics. No stable per-instance identity or full configuration fingerprint inferred. The legacy evaluator remains authoritative for legacy recommendations.
- Existing knowledge stamps are not promoted to V2 claims. Legacy numerical confidence and preference fit are not projected into V2 grades. A V2 dimension with missing evidence is unknown; a known zero synthetic score is D. All real V2 grade values remain null; conventional combat is not applicable for underarmor, chassis and protective apparel. No synthetic fixture is included in production knowledge data.
- Mechanical model registry defines allowed statistic keys/units and explicit stages. Only approved, current claims with dependency support may be applied to a clean canonical base whose evidence matches the statistic/unit/value. A missing condition is unknown, not false. Conflicting claims and ambiguous same-stage interactions are rejected. Same-stage rules must share an explicit stacking group, operation, policy and cap. Limit semantics are an upper bound on the combined parameter; additional mechanics and complex stacking require verified future methods. Evidence validation verifies structure and provided registry membership, not real-world source authenticity. Lineage is recorded but independent-source sufficiency and full claim publication review are not implemented. No arbitrary code or paths are executed.
- Scoring supports linear higher/lower-is-better metrics within exact context/method/patch, positive weights totaling 100, explicit nonapplicability, known ranges and [0,100] missing noncritical bounds. A critical missing input blocks grading. Approved bounded methods may yield a grade without a point score only when the endpoints agree. The caller's benchmark validation and configuration readiness must come from reviewed data when production wiring is later authorized. Confidence bands are not probabilities. The thresholds are proposed, not calibrated. No automatic averaging across builds, community tiers or dimensions.
- V2 action readiness is informational only. SELL and SCRIP are blocked with `shadow_only` reason codes; no candidate-producing policy is active. SCRAP_CANDIDATE is blocked unconditionally. Existing production `recommend()` guard, controls, state schemas, UI and legacy exact-roll fallback are unchanged. No new administrative feature or destructive action introduced.
- Run creation is pure with caller-provided ID, explicit timestamp and SHA-256 function (Node `createHash` adapter in tests). It stores full context/profile/preference snapshots, pinned revision labels, hashes of semantic input/knowledge/output and results. Input hash includes evaluation time; run ID and trigger do not affect equivalence. Object keys are sorted, item order sorted by ID; other arrays preserve semantic order. Existing optional undefined properties are normalized through JSON serialization for hashing. Hash is of supplied knowledge/rules, not a persisted release-manifest file pointer. No run store, cache, state migration or queue changes here. CLI batch preserves original row order; pure snapshot API sorts IDs. Existing service remains on its original workflow and receives the additive result fields.
- Knowledge manifest verifies bytes before generation. It is a local reproducibility/integrity check, not a signature or publication system. No automatic manifest rewriting. Future dataset changes require intentional review and a new manifest/revision; atomic publication and rollback are 7.2. Existing dataset values and ruleset remain unchanged.

## Verification

Environment: Linux, Node 22.16.0, npm 10.9.2, available TypeScript 5.8.3. `npm ci --offline --no-audit --no-fund` failed ENOTCACHED for locked TypeScript 5.9.3; lockfile unchanged. Build used available global TypeScript. No Windows or browser acceptance was run.

| Check | Result |
|---|---|
| Baseline build and data validation | Passed |
| Baseline npm test | 147/147 |
| Updated build and data validation | Passed |
| Updated npm test | 177/177 (147 existing + 30 new), 0 failed |
| Synthetic full score | 80.25, A |
| Synthetic missing criteria | 66.75–86.75, coverage 0.8, no definitive grade/point |
| Critical missing criterion | Grade blocked |
| Grade boundary, scope/unit, invalid values, deterministic ordering | Passed |
| Three-valued conditions, stale claims, dependency cycles, stacking/caps, clean-base check | Passed |
| Four-star resolution, incomplete configuration, compatibility exception/conflict | Passed |
| Synthetic import to run, protection, action blocking, fingerprints | Passed |
| Private sample legacy CLI parity | Byte-for-byte identical baseline vs updated JSON, pinned time 2026-12-11T00:00:00Z |

Actual private sample used locally for regression only. No raw inventory, character names, item IDs or private workflows shipped. Aggregate: 1,095 normalized records; 246 evaluated equipment; 541 effect occurrences, zero unresolved effects; 245 REVIEW; 1 PROTECTED; 0 KEEP, TRADE or SCRAP_CANDIDATE. Compatibility currently unknown for all 541 at this evaluation context. This does not establish real mechanical grade coverage.

## Acceptance and limitations

The core foundation build and existing regression gate pass in Linux. Deterministic synthetic scores, unknown handling, additive contract, four-slot resolution, versioned input/output hashes and production scrap invariant are implemented and tested. The following remain limitations or deferred gates, not claimed complete:

- Complete V2 persisted result JSON schema validation, compatibility bridge for all future source scopes, independent-source lineage deduplication, general claim schema and full publication validation; no current-patch/source-permission certification. Scope registry and claims are currently limited to the mechanical model API.
- Complete equipment configuration resolution, installed mods, adjustment-state evidence, precise rate/accuracy/range/durability units, category/slot/build-specific benchmark groups and legal reference configurations; no actual game formulas or ratings. No production-grade profile/weight calibration or held-out golden-set agreement claimed. Existing raw fields preserved for later research.
- Full snapshot two-pass inventory analysis, aggregate gap reporting, persistent versioned runs and history, control-aware stale detection, GUI/CLI V2 display parity and migration. Core run API is not yet a persisted service workflow; Phase 6 service and CLI continue their existing behavior.
- Comprehensive release acceptance (including target 60+ reviewed/permissioned golden configurations, real grade coverage, compatibility coverage, Windows install/build/test, performance and browser checks). Current 30 tests are synthetic foundation cases, not a reviewed equipment calibration dataset.
- GitHub write permission and PR unavailable. Local archive is the deliverable, not a merged release. Phase 7.2 may be planned only after review of these foundation limitations and the remaining milestone gate decisions.

## Windows verification and integration

Extract archive into a new directory, not over existing private state. Use PowerShell with Node 22:

```powershell
npm ci
npm run build
npm test
npm run test:foundation
$env:VAULT_DATA_DIR = Join-Path $env:TEMP ('vault-analyst-phase71-' + [guid]::NewGuid())
npm start
```

Open http://127.0.0.1:4176/ and follow existing PHASE6.md manual checklist. Do not expose server publicly. Stop with Ctrl+C. Back up any existing private state before integration; no state migration is needed for these additive changes. To use private aggregate comparison manually, run `npm run evaluate -- "C:\path\to\itemsmod.ini" --as-of 2026-12-11T00:00:00Z` against both versions; keep inventory outside Git. A fresh `npm ci` is required for locked compiler verification. Do not change dependency locks to work around the offline blocker.

The archive contains the rebuilt dist for runtime convenience; source and locked build remain authoritative. Review changes against the exact baseline, commit on a dedicated branch, then run existing Windows/Linux CI. Do not enable production scoring, SELL, SCRIP or scrap as part of this integration.
