# Vault Analyst — Phase 7.0.1 Technical Implementation Specification

Version 1.0 | 2026-12-11 | Target v0.7.0 | Design only; implementation not authorized

## 0. Baseline and authority

This specification operationalizes the ten decisions approved in Phase 7.0 and the original `F76 spec.md` (§§4–9, 11–14). The source baseline is the supplied Phase 6 archive, package version 0.6.0, associated in the prior review with merge `d53db284b8bacee0ccbefae2f86f46ff3a6a457a`. The remote HEAD was not rechecked for this specification. Before implementation, verify HEAD and reconcile differences. `PHASE6.md` explicitly describes a partial local MVP, not a release-certified application. Node 22, strict TypeScript, NodeNext ES2022, native browser JS and loopback HTTP are retained. No framework/database migration, game integration, public hosting, or new administration UI is required.

Approved: hybrid grades/scores; separate dimensions; per-dimension confidence; contextual mechanical scoring; inventory-first research; two-pass evaluation; conservative SELL/SCRIP; production scrap disabled; preserve architecture; versioned evaluation runs. All thresholds and data contracts below are proposed technical defaults unless explicitly inherited. No game mechanics or actual gear ratings are certified by this document.

## 1. Existing contracts and file-level plan

| Existing file | Required change | Milestone |
|---|---|---|
| `importer.ts`, `matching.ts` | Keep `Item` identity and raw card entries; derive typed configuration observations separately; never infer stable instance ID from display name or server handle. | 7.1 |
| `knowledge.ts`, `compatibility.ts` | Extend claim-level verification and category/tag/slot compatibility with explicit exceptions and conflict handling. | 7.1–2 |
| `assessments.ts`, `ratings.ts` | Retain exact-roll reviewed assessment fallback and source-specific ratings; add context identifiers; no averaging effect tiers. | 7.1–2 |
| `evaluation.ts` | Retain `createEvaluationEngine`, `evaluateItem`, and legacy `ItemEvaluation` fields; add typed intelligence extension and separate action readiness. | 7.1 |
| `rules.ts`, `data/rulesets/` | Add versioned methodology, benchmark and scenario revisions, evidence thresholds; preserve literal `productionScrapEnabled:false`. | 7.1 |
| `builds.ts`, `data/build-archetypes.json` | Extend profiles with scenario assumptions; preserve existing preference fit as a distinct observation, not mechanical performance. | 7.1–3 |
| `generate-data.mjs`, `validate-data.mjs` | Generate and validate new datasets; select ruleset via validated release manifest instead of hardcoded provisional filename. Never hand-edit generated `catalog.ts`, `gear-data.ts` or `dist/`. | 7.1–2 |
| `community.mjs`, `community-store.mjs`, `community-evaluation.mjs`, `data/community-schema-v1.json` | Reuse reviewed publication/replay; project only approved scoped claims; isolate conflicts to affected dimensions; do not convert qualitative consensus into numeric scores automatically. Version schema if extending submission kinds. | 7.2, 7.6 |
| `recommendations.ts`, `optimization.ts`, `state-store.mjs` | Add action eligibility and shadow actions, enforce protections at engine and queue layers, retain review-only checklist, extend validation/signatures. | 7.5 |
| `evaluate.mjs`, `optimize.mjs`, `coverage.mjs`, `cli.mjs` | Share snapshot evaluator, preserve existing flags and report compatibility; add aggregate knowledge-gap report. | 7.1–6 |
| `web/service.mjs`, `web/server.mjs` | Store v2 application state, selected community revision, run history, stale detection, bounded re-evaluation and validation. Keep POST `/api`, host/origin checks, CSP and loopback binding. | 7.6 |
| `web/app.js`, `web/index.html`, `web/style.css` | Add grades, contextual details, comparisons, set views, filters, revision indicators and re-evaluate control. | 7.6 |
| `package.json`, `README.md`, `PHASE6.md`, `.github/workflows/test.yml` | Add test commands, upgrade instructions and release documentation; retain old commands. | 7.1–6 |

Proposed new root TypeScript modules (names may be consolidated if responsibilities stay separate): `intelligence-types.ts`, `configuration.ts`, `mechanics.ts`, `scoring.ts`, `weapon-evaluation.ts`, `armor-evaluation.ts`, `power-armor-evaluation.ts`, `inventory-analysis.ts`, `crafting.ts`, `snapshot-evaluation.ts`. Root placement matches current tsconfig include `*.ts`. New service-only `web/migration.mjs` and `web/evaluation-store.mjs` may encapsulate persistence. Do not duplicate calculations in frontend or CLI.

## 2. Canonical data and evidence contracts

Use discriminated unions, strict TypeScript and runtime validation of all external JSON. JSON schemas should be versioned alongside data. Null means unknown, never zero; not-applicable is explicit. IDs are immutable and category/slot-aware. Unit values are finite; reject NaN, Infinity, invalid enums and unresolved references. Reject duplicate IDs, unsafe property keys and unknown operators. Do not evaluate arbitrary expressions or external code.

```ts
type Status = 'verified'|'partial'|'provisional'|'conflicting'|'stale'|'unknown'|'not_applicable';
type ConfidenceBand = 'high'|'moderate'|'low'|'unknown';
type Grade = 'S'|'A'|'B'|'C'|'D';
type Unit = 'damage'|'resistance'|'seconds'|'attacks_per_second'|'ap'|'count'|'pct_points'|'ratio'|'weight'|'distance'|'special_points';
interface Claim<T> {
  id: string; subjectId: string; property: string; value: T;
  unit: Unit|null; scopeId: string; gameVersion: string;
  verifiedAt: string|null; status: Status;
  sourceIds: string[]; lineageIds: string[];
  methodologyId: string; rationale: string;
  reviewStatus: 'pending'|'approved'|'rejected';
  dependencyIds: string[];
}
interface ObservedStat {
  key: string; value: number|null; unit: Unit;
  origin: 'canonical_base'|'installed_mod'|'export_display'|'derived';
  adjustmentState: 'unmodified'|'modified'|'character_adjusted'|'unknown';
  evidenceIds: string[]; rawCardIndex: number|null;
}
interface Configuration {
  itemId: string; equipmentId: string|null; level: number|null;
  variantId: string|null; fireMode: 'automatic'|'semi-automatic'|'other'|null;
  installedModIds: string[]|null;
  effects: {slot: 1|2|3|4; effectId: string|null}[];
  intrinsicMechanicIds: string[]|null; stats: ObservedStat[];
  unresolved: string[]; fingerprint: string|null;
}
```

Keep existing `VerificationStamp`, `Source`, `Equipment`, `Legendary`, `CompatibilityRule` and `DimensionAssessment` records. Add claims as a sidecar keyed by existing IDs rather than replacing stable identity. Existing stamps are not automatically upgraded. An approved claim needs a current-patch source, scope, units, rationale and reviewed methodology. Publication must reject dependency cycles, conflicting claims in the same scope without explicit resolution, missing evidence and unsupported scope. Independent sources are deduplicated by lineage. Historical/retired claims remain queryable, not current scoring inputs.

Proposed datasets: `data/mechanics.json`, `data/benchmarks.json`, `data/scenarios.json`, `data/set-rules.json`, `data/crafting-rules.json`, `data/knowledge-release.json` (manifest). Extend existing `equipment.json`, `effects.json`, `compatibility.json`, `synergies.json`, `assessments.json`, `community-ratings.json` only as needed. Each dataset has schemaVersion/revision and a stable content hash in manifest. Manifest also pins catalog, sources, compatibility, archetype, synergy, rating, assessment and ruleset revisions. Publish atomically after full validation; keep previous manifest and data for rollback. Rollback changes active knowledge, not historical evaluations.

## 3. Configuration resolution and mechanical rules

Parse preserved `Item.stats` and `cardEntries` into typed observations. Existing importer accepts Invent-O-Matic-Extractor 3.02 JSON `.ini`/`.json`, max 25 MiB. Keep this contract. Do not introduce CSV without verified fixture. Raw exported `damage`, rate, accuracy, range, durability and AP-related cards must retain observed provenance; do not assume they are base stats. A displayed value already adjusted by mods or perks must never receive those modifiers again. Unknown adjustment state blocks calculations requiring a clean base; use separate observed-stat explanation or verified benchmark fallback. Preserve original labels and issues.

Rules are declarative: finite registered statistic keys and operators; no scripts or arbitrary JSON paths. Conditions use a bounded typed tree of `all`, `any`, `not`, `eq`, `gte`, `lte`, `hasTag`. Leaves can read only registered context keys (health band, VATS, target status/type, weapon mode, durability, caps band, team, mutation/ghoul state, stacks). Missing input yields unknown, not false. Three-valued boolean logic: all=false if any false, true if all true; any=true if any true, false if all false; otherwise unknown; not unknown stays unknown.

```ts
interface ModifierRule {
  id: string; subjectId: string; targetStat: string;
  conditionId: string|null; parameterClaimId: string;
  operation: 'add'|'multiply'|'replace'|'cap_min'|'cap_max';
  stageId: string; stackingGroup: string|null;
  stackingPolicy: 'sum'|'product'|'max'|'exclusive'|'custom_verified';
  limitClaimId: string|null; evidenceIds: string[];
}
```

Stage order is registered per verified formula version, not assumed universal across damage types. Reject ambiguous replacement order and incompatible units. Store conditional uptime, cap, cooldown and stacking claims separately. If interactions are not modeled, do not silently assume additive bonuses. Verified specific-item restrictions take precedence over general category permissions only when the exception is explicitly scoped and documented; unresolved contradictory records return unknown/conflicting. Keep historical descriptions as warning and distinguish import patch from evaluation target patch. Missing import patch permits supported current-patch potential assessment for unambiguous configuration only; blocks destructive eligibility and claims about exact observed historical performance.

## 4. Scoring specification

### 4.1 Benchmarks and normalization

Each benchmark group is identified by category, role, level band, body slot (armor), build/scenario, metric, methodology version and patch. Reference configurations must be legal and independently verified, external to the user's inventory. Store explicit lower/upper anchors with rationale and evidence; freeze in each release. Do not derive anchors from the current user's best item. Use linear normalization initially for metrics where it is validated: higher-is-better `100 * clamp((x-L)/(U-L),0,1)`; lower-is-better `100 * clamp((U-x)/(U-L),0,1)`. Require U>L. Metrics with nonmonotonic utility require a reviewed curve or remain unknown. Do not present normalized score as physical DPS or percent improvement.

For context-specific criterion weights totaling 100, score is sum(weight * normalized metric / 100). Nonapplicable criteria are excluded only by predeclared context rules; renormalize remaining weights once. Missing applicable criteria retain their weight. For known normalized interval [lo,hi], sum weighted endpoints. For missing noncritical criteria use [0,100]; missing critical criteria prevent final grade regardless of interval. Coverage = weight of fully supported applicable criteria / total applicable weight. Provisional noncritical intervals may be shown even when crossing grade boundaries. Only emit a definitive grade when all criteria are supported, or a specifically approved bounded method yields the same grade at both endpoints with no critical blockers. Never display midpoint as measured score. Sort definitive scores before intervals before unknown by default; label interval ordering explicitly. Use unrounded score for grade; display one decimal, with boundary annotation if rounding would obscure grade.

Proposed cutoffs: S >=90, A >=75, B >=60, C >=40, D <40. Null grade when unsupported. Validate thresholds on held-out fixtures; approval of hybrid grading did not certify these thresholds.

### 4.2 Initial weight profiles (proposed, not production evidence)

| Weapon criterion | General ranged | VATS ranged | Free-aim heavy | Melee | Explosive |
|---|---:|---:|---:|---:|---:|
| Sustained damage | 30 | 25 | 35 | 30 | 20 |
| Burst/critical | 20 | 20 | 15 | 20 | 25 |
| Target effectiveness/range | 15 | 15 | 20 | 15 | 15 |
| AP/resource efficiency | 15 | 25 | 10 | 15 | 15 |
| Handling/reliability | 10 | 5 | 10 | 10 | 10 |
| Combat utility/sustain | 10 | 10 | 10 | 10 | 15 |

Regular armor: survivability 30, build bonuses 25, environmental 15, AP/mobility/stealth 15, weight/maintenance 10, utility 5. Power armor: survivability 35, build synergy 20, environmental 15, set mechanical benefits 15, AP/core efficiency 10, maintenance/utility 5. For individual PA pieces the set criterion is assessed against a fixed reference loadout, not owned pieces; actual owned set contribution is separate. Define each metric to avoid double counting the same benefit (e.g. AP efficiency and sustained damage under AP constraints); document residual overlaps and test sensitivity before approval.

Scenarios initially: exploration, events, bosses, raids, Daily Ops, infestations, support, XP and gathering. No universal scenario mix until weights are reviewed; display role-specific grade and context. Default build assumptions are explicit and versioned, never inferred from unknown player SPECIAL/perks. Support full/low health, VATS/free aim, Onslaught, heavy, stealth, automatic/conventional melee, shotgun, explosive, archer, ghoul, support, utility via archetype data. Inapplicable build = not_applicable, not D. Versatility reports count of supported viable contexts and total assessed, not an average across irrelevant roles.

### 4.3 Output contract

```ts
interface GradeAssessment {
  grade: Grade|null; score: number|null;
  scoreRange: {minimum:number; maximum:number}|null;
  status: Status; confidenceBand: ConfidenceBand;
  coverage: number|null; // fraction 0..1, not probability
  contextId: string; methodologyId: string;
  evidenceIds: string[]; sourceIds: string[]; ruleIds: string[];
  reasons: string[]; assumptions: string[]; missingKnowledge: string[];
}
interface IntelligenceV2 {
  schemaVersion: 2;
  basePotential: GradeAssessment;
  configuration: GradeAssessment;
  builds: Record<string,GradeAssessment>;
  scenarios: Record<string,GradeAssessment>;
  effectContributions: {slot:number;effectId:string|null;contextId:string;
    marginalScoreRange:{minimum:number;maximum:number}|null; fit:GradeAssessment; synergyIds:string[]}[];
  trade: ValueAssessment; collectibility: ValueAssessment;
  utility: GradeAssessment; crafting: ValueAssessment;
  setContribution: SetFinding|null; comparison: ComparisonFinding|null;
  upgrades: UpgradeFinding[]; actionEligibility: ActionFinding[];
}
```

`ValueAssessment` = qualitative level (very_high/high/moderate/low/unknown/not_applicable), status, confidenceBand, context/scope, evidence/source/rule IDs, reasons and blockers. `SetFinding` = family, required/owned/missing slot IDs, candidate item IDs, marginal contribution (essential/useful/redundant/unknown), assumptions and evidence. `ComparisonFinding` = role/context, group ID, relation (best_owned/alternative/outperformed/unknown), comparator IDs, known advantages and tradeoffs, evidence. `UpgradeFinding` = replacement effect/mod IDs, legal eligibility, current/projected grade assessments, resource requirements known or null, trade restriction change known or null, reasons. `ActionFinding` = action, status eligible/blocked/unknown/shadow, reason codes and evidence IDs. All these records carry the applicable run ID via parent.

Extend existing `ItemEvaluation` with optional `intelligence` during migration. Maintain existing `DimensionScore` and `confidence` fields for old reports; only project a definitive score supported by the approved method. Do not map qualitative demand to invented numeric ratings. Existing numerical confidence is legacy policy metadata, not a calibrated probability; V2 policy uses evidence bands and coverage, not global confidence. Retain existing preference fit separately, never use it as mechanical build score.

High confidence requires current approved critical and noncritical claims, complete relevant configuration, no material conflict and validated benchmark. Moderate requires verified critical inputs and documented bounded noncritical assumptions. Low = material unresolved assumptions; unknown = insufficient support. Stale/conflicting evidence cannot become definitive current grade. Coverage is independent of confidence. Trade unknown does not lower combat confidence. Exact-roll fallback from `assessments.ts` remains valid only within its original item/level/effect/configuration/ruleset scope and approved methodology; never average incompatible methods. Qualitative assessments without approved normalization remain qualitative.

## 5. Category evaluator contracts

Weapons: resolve base damage channels, rate/charge/spin-up, magazine/reload, projectile mechanics, effective range, hit probability, AP, critical cadence, resource use, condition, intrinsic effects and eligibility. Compute sustained performance over documented encounter windows only with validated formulas. Simple magazine DPS = effective damage per attack * magazine / (firing time + reload time) only for supported weapon types; timing convention and units must be tested. Separate burst, continuous melee, single-shot and damage-over-time models. Never reuse a rifle's formula for automatic melee or launcher without verification.

Regular armor: compare same body slot, level and grade variant. Model effective damage taken per threat scenario rather than summing DR/ER/RR. Verify resistance, mitigation, stacking, environmental thresholds, SPECIAL, AP, stealth, movement, weight reductions and installed mods. No assumptions that identical named effects have identical PA applicability.

Power armor: distinct formulas and benchmarks; account for chassis context, core/AP cost, inherent defenses, hazards, set activation and restrictions. Distinguish helmets and other nonlegendary slots. Do not infer mounted set from stash membership. Underarmor and protective apparel use specialized utility; chassis organizational value only, combat not_applicable.

Effects: all four slots, category/subtype eligibility, activation, caps, resource impacts and intrinsic interactions. Effect fit is marginal performance relative to a defined neutral counterfactual, not averaged source tiers. Recompute full configuration for each counterfactual; illegal counterfactual = unknown. Joint benefit displayed separately and never added again to total. General desirability is scoped reviewed community opinion, distinct from current fit. Base potential uses legal reference configurations under the same context; no unverified attainable maximum. Upgrades compare current to legal target, and flag cost/access/binding unknown rather than assume player ownership.

## 6. Inventory-level analysis and recommendation policy

### 6.1 Two-pass orchestration

`evaluateSnapshot(input)` is a pure shared core operation taking normalized items, pinned knowledge/rules, profile and preference snapshots, and explicit evaluation time. Pass 1 calls the independent item evaluator; pass 2 groups results by character, role, and scope; calculates comparison/set/crafting findings; then computes recommendations. All arrays are deterministically ordered by stable IDs. No I/O, wall clock, random IDs or network in core. The caller assigns run ID/time. No user controls are mutated by scoring. Effective protection and overrides are resolved against current workflow state when serving queues. For inventory recommendations requiring protection-aware optimization, pass immutable relevant control inputs into pass 2 and include them in run input hash; controls changes mark comparison context stale or recompute it. Immediate protection always applies regardless of stale runs.

Group exact configurations only if all relevant identity, level, slots, effects and mods are known; otherwise label potential duplicate. Functional groups compare same role and context, same benchmark revision, applicable level/slot. A dominates B only if every relevant supported metric is no worse and at least one materially better, with no loss of verified useful properties; for bounded scores require worst A >= best B for all criteria. Material margin is ruleset parameter, initial candidate 5 normalized points, not validated. Unknowns block global redundancy. Different strengths => alternative. Retain at least the configured reserve count per role; initial default one backup beyond primary, subject to user preferences. Do not compare across characters as interchangeable unless explicit scope and transferability are known. Quantity stacks are not distinct uniquely identifiable instances.

Set optimizer: group by character, regular/PA, family and variant constraints; build candidate lists per unique required slot. Use deterministic bounded enumeration or branch-and-bound; if limit exceeded return provisional/nonoptimal status, not a claimed optimum. Evaluate actual set activation and stack caps from approved rules. Calculate marginal loss by rerunning without candidate item, including reserved loadouts. Do not mark pieces redundant in all roles based on one loadout. Multi-item disposal planning must recalculate against remaining items after each tentative removal; no independent per-row assumptions. Initial scope single character, owned potential sets only; cross-character transfers and exact chassis assignment deferred.

### 6.2 Policy and precedence

The new policy must distinguish fatal identity/configuration uncertainty, dimension-local uncertainty and action-specific blockers. The existing `recommend()` first returns REVIEW if any review reason exists; replace that broad gate with scoped checks, preserving every existing hard protection and scrap blocker. Use stable reason codes, human-readable text, source/rule IDs and explicit unknowns.

| Priority | Condition | Automated result |
|---|---|---|
| 1 | Imported hard protection, favorite, transfer lock, quest, user protection/favorite/collection/trade hold; verified equipped item or active offer/vendor commitment | PROTECTED (conservative additions; verify equip/vendor semantics before interpreting flags) |
| 2 | Identity ambiguous or material contradiction invalidates the relevant assessment | REVIEW |
| 3 | Supported preservation signal: active/alternate build, desired set or collection, specialized utility, useful upgrade base, valuable crafting option to retain | KEEP; unknown unrelated dimensions do not veto |
| 4 | Explicit transferable eligibility and approved relevant demand, no unresolved preservation concern, player permits trade | TRADE; preserve alternative KEEP opportunity |
| 5 | No positive evidence or critical action information missing | REVIEW |
| 6 | All disposal safety dimensions established low/not applicable and verified action eligibility | SELL/SCRIP shadow finding only; effective recommendation REVIEW until separate activation gate |
| 7 | Any scrap candidate on real inventory | Prohibited, including direct calls, overrides, queues, checklists and exports |

Initial KEEP threshold candidate >=75 on supported grade or explicit verified preservation reason; thresholds require calibration. Low grade never implies low trade/collection/learning value. A desired collection goal may justify preservation without a combat score. Relevant community conflict blocks affected assessment, not unrelated positive evidence; policy can still protect. User override is visible and retains original automation; hard protections and disabled actions supersede unsafe overrides. Existing `disposalIntent` is retained as user metadata, not eligibility. No production route may call synthetic scrap harness. Keep `productionScrapEnabled:false` literal validation and production code guard; reject unsafe rules at load.

SELL requires verified NPC vendor or player-vendor route (separate route enum), availability/restrictions, confirmed low preservation/demand/learning value, known player goal and competing options. `itemValue` and `vendingData.price` are not guaranteed sale proceeds. SCRIP requires current exchange eligibility/yield, known alternatives, no desired legendary learning, no preservation blockers, and explicit player preference. Unknown exchange quota is a warning or blocker per approved action policy; no assumptions. Trade eligibility `isTradable:true` is an observed flag, not sufficient when current restrictions or binding are unresolved. Unknown trade demand must remain unknown. No direct in-game actions.

### 6.3 Crafting and market

Track player-known/desired recipe IDs as tri-state known/unknown/not-known, scoped to verified game rules and applicable character/account ownership; default unknown. Do not interpret exported `isLearnedRecipe` on equipment as learned legendary recipe. Store effect-specific modification, scrap/learning and exchange eligibility as independent verified claims. Do not invent drop chances, costs or exchange yields. Identify learning opportunities as advisory secondary findings only. Proposed upgrade must specify exact replacement and legal resulting roll; report resource and binding consequences, with unknown explicitly flagged.

Trade observations retain platform, date, exact canonical item/roll/configuration scope, listing/offer/completed-exchange kind, barter units, evidence and moderation status. Use existing community governance; distinguish independent completed observations from repeated listings. No quantitative cap quotes in initial release. Require platform for platform-specific demand; never infer it from PC-based exporter or OS. Qualitative demand thresholds and minimum observation count require review before activation; until then use source-specific observations without automated TRADE based on them. Store market revision and separate freshness policy; no automatic publication from scraping.

## 7. Knowledge acquisition and coverage matrix

Actual inventory analysis in this specification: ran the archived compiled `parseInventory` against the local sample using the same equipment predicate as `web/service.mjs`. No raw/private record is copied into this document. Distinct effects across categories overlap and must not be summed.

| Category | Rows | Unique catalog IDs | Unique effect IDs | Effect occurrences | Four-star rows | Grading target |
|---|---:|---:|---:|---:|---:|---|
| Weapon | 61 | 27 | 44 | 150 | 2 | >=55 |
| Regular armor | 105 | 51 | 56 | 244 | 5 | >=95 |
| Power armor | 67 | 27 | 44 | 147 | 5 | >=61 |
| Underarmor | 5 | 4 | 0 | 0 | 0 | utility-only |
| Chassis | 6 | 1 | 0 | 0 | 0 | organization-only |
| Protective apparel | 2 | 2 | 0 | 0 | 0 | utility-only |
| Total | 246 | 112 | 105 (deduplicated) | 541 | 12 | 211 of 233 conventional gear |

Most frequent exact IDs (not strength rankings): `effect:a:1:mutants` 29, `effect:a:1:vanguards` 29, `effect:a:1:overeaters` 23, `effect:r:1:unyielding` 18, `effect:a:1:bolstering` 16, `effect:a:2:hardy` 15, `effect:a:2:agility` 11, `effect:a:2:warming` 11, `effect:a:2:powered` 10, `effect:a:2:hazmat` 10, `effect:a:2:endurance` 10. Prioritize verified mechanics and exceptions for these, all 12 four-star occurrences, and common base configurations. A shared armor effect ID does not imply identical effect fit on regular and PA.

Proposed `npm run knowledge:gaps -- --input <file> --aggregate` command: report missing claims by ID/property/context, affected occurrence count, distinct item count, blocked dimensions/actions, severity and prerequisites. Default output aggregate only, no character names/item instance IDs/raw content. Rank critical safety/identity gaps first, then number of newly evaluable items after resolving dependent claims, then stable ID. Do not equate isolated claim frequency with complete grade coverage. Add a separate explicit private detailed mode, output filename `.private.json`, excluded from Git. Research batches: (1) catalog/patch and source permissions; (2) common armor effects and families; (3) ranged and explosive base/effects; (4) PA and set rules; (5) all four-star interactions and named items; (6) remaining melee and specialized gear; (7) market and crafting eligibility. Work in parallel where prerequisites permit.

Source policy: official Bethesda patch notes for changes; permitted game data and reproducible tests for mechanics; Nukes & Dragons, Nuka Knights, Fallout Wiki, FalloutBuilds and attributed build tests for candidate facts/context; Market76 and other permissioned observations for demand. These are candidate sources identified in Phase 7.0, not newly verified in this specification. Store facts with original rationale and links, no bulk copyrighted reproduction without permission. Automated extraction stages pending claims; human reviewer checks current live patch, source lineage, scope, units, reproducibility and license. Review conflicting claims explicitly. Publish only approved records; retain immutable source/revision manifests. On patch detection, invalidate affected claims and transitive dependencies; when impact unknown mark affected model stale rather than assert validity. The archived catalog target `1.7.28.12` and 90-day freshness rules are inherited baseline, not confirmation of current live patch. Verify live patch before any production knowledge release. Build a small manually verified vertical slice before scaling.

## 8. Persistence, API and migration

### 8.1 State v2 design

Current GUI state file: `VAULT_DATA_DIR/application.private.json` (default `private/web`), `{schemaVersion:1,snapshots,profiles}`. Each snapshot stores inventory, context, evaluations, versions, workflow. Keep normalized inventory and snapshot IDs immutable. Proposed v2 root adds preferences, active knowledge selection and snapshots with `runs`, `activeRunId`, `workflow`. Each run includes ID, schemaVersion, input hash, timestamp, trigger, full context/profile/preference snapshots, knowledge manifest hash/revisions, evaluator version, output hash, evaluations, aggregate results. Run IDs generated by service; content fingerprints canonical JSON (sorted object keys; preserve meaningful array order) SHA-256. Fingerprint excludes run ID and timestamps for content equivalence but includes evaluation as-of date/time where freshness or modeled inputs depend on it. Record exact time in run for reproducibility. Do not dedup across freshness boundaries. Cache only identical semantic inputs; no use of stale cache after publication, profile or relevant workflow changes. Persist old results even if original knowledge bundle no longer available; label reproducibility limitation.

Migration: run only through explicit service migration or documented CLI, under exclusive lock. Validate v1 state and all snapshot/workflow references first; backup byte-for-byte with checksum to private path; construct v2 copy; wrap each old evaluation as `legacy` run without inventing grades, context, evidence or timestamp; preserve original legacy fields and workflow decision/history IDs. Set active run to legacy, mark re-evaluation available. Preserve all overrides, profiles, protected states, checklist entries; do not transfer decisions between snapshots. Validate v2 then write temp, fsync, replace; retain v1 backup. Failed migration leaves original usable. Idempotent v2 migration no-op. Restore via stopped-server documented procedure, not automatic destructive rollback. Test Windows rename failure, lock contention, corrupted data, truncated temp, insufficient space; never replace with partial evaluation. Existing workflow schema v1 may remain if additive changes fit; if signature/run fields require v2, explicitly migrate and validate separately. Preserve completed/skipped/removed history and block stale open confirmations until reviewed.

### 8.2 Local service contracts

Continue `POST /api` action dispatch; no public endpoints. All actions validate snapshot/run scope and IDs; server derives revisions and timestamps, never trusts supplied scores or safety flags. Proposed actions:

| Action | Request fields | Response |
|---|---|---|
| `reevaluate` | id, expectedActiveRunId | new run ID, summary, changed counts or conflict |
| `evaluationRuns` | id | run metadata, active/stale indicator |
| `compareEvaluationRuns` | id, beforeRunId, afterRunId | per-dimension changes/reasons and aggregate deltas |
| `snapshot` (extend) | id, optional runId | legacy-compatible rows + intelligence + run metadata; historical view read-only |
| `equipmentCompare` | id, runId, itemIds, contextId | comparison findings and missing evidence |
| `setAnalysis` | id, runId, character | owned potential loadouts and slot findings |
| `knowledgeCoverage` | optional id/runId | aggregate gaps and affected counts |
| `knowledgeStatus` | none | active manifest, patch, stale revisions, community projection status |
| `preferences` / `preferencesUpdate` | validated preferences; expected revision on write | current preferences and new revision |

Import preview remains bounded and cancellable; preview can evaluate for display, but confirmation must ensure profile/knowledge revisions still match or reevaluate before committing. Confirm identical checksum must return existing snapshot, not overwrite; offer re-evaluation if current inputs differ. Default no profile inference beyond clearly labeled generic scenario; existing fallback archetype may be retained only as explicitly identified default and never represented as user's selected build. Profile edits/toggles and approved knowledge updates mark affected runs stale; user may re-evaluate on demand. Auto evaluation of new imports mandatory. Automatic existing-run reevaluation optional, default off until validated. Never switch active run on failure. Use compare-and-swap revision under lock to avoid lost updates if evaluation occurs outside lock; compute from immutable captured inputs, validate current inputs on commit and return retryable conflict if changed. Preserve current controls at commit and refresh checklist signatures including relevant run/evidence/policy/preference changes. Do not enable mutating actions on historical run view. Existing service uses synchronous JSON IO; first release can remain bounded synchronous, but if latency target fails use an explicitly managed local worker, not background promises or framework rewrite.

Community integration: explicitly configured private community store path/revision (no arbitrary browser-supplied path), use `evaluatorForStore`/`createCommunityEvaluator`, pin published replay revision as of run. If absent, label unpublished; if configured but invalid, surface error, never silently claim current knowledge. Community conflict handling must preserve PROTECTED and localize scope. Do not call community or external network during evaluation.

Privacy: retain loopback host/origin checks, CSP, request limits, safe JSON, no telemetry by default, no raw inventory publication. Validate bounded arrays and file sizes; use explicit private exports and aggregate defaults; exclude private data, backups and fixture exports in Git. Existing app is not authenticated; never bind publicly. Review storage growth; no automatic deletion of historical runs without explicit policy/consent.

## 9. GUI requirements

Existing `web/app.js` views remain. Dashboard shows current run, patch/revision freshness, grade coverage by category, actionable KEEP/TRADE and secondary opportunities, separate unknown counts. Inventory tables add base/configuration/build grades, role, confidence, value and comparison filters; unknown and not-applicable distinct, stable sorting, filter before pagination, preserve current character/snapshot scope. Item detail: imported versus canonical stats, slots 1–4 and evidence, performance breakdown, assumptions and missing claims, source links, set/duplicate/upgrade findings, automated versus effective recommendation, blocked action reasons. Build Advisor shows profile-context scores and owned alternatives; profile change makes old run stale. Recommendations include secondary upgrade/learning/duplicate views; shadow SELL/SCRIP clearly labeled, no actionable destructive queue. Historical run selector read-only; comparison shows grade delta, reason, changed knowledge and context, not implied changed gear. Knowledge coverage is an indicator/report, not a new admin workflow. Accessible text labels, keyboard navigation, safe HTML escaping and no color-only meaning. Keep dark/light theme. Manual in-game confirmation only.

## 10. Worked acceptance examples (synthetic inputs; not game ratings)

1. General ranged normalized metrics [85,90,75,80,65,70], weights [30,20,15,15,10,10] => 80.25, A. If trade unknown and verified combat meets approved KEEP policy, KEEP; no disposal. If last two criteria unknown, supported contribution 66.75 and possible range [66.75,86.75], B–A; no point score. If critical mechanic missing => unrated even if bounds narrow.
2. VATS role A [88,91] vs B [71,64]; free-aim score A 66 vs B 83. A preferred for VATS, B for free aim, both alternatives globally; neither redundant. Values are synthetic.
3. Set fixture six distinct required slots, five present with two duplicate left arms. Completeness 5/6; remove sole torso -> 4/6, essential for desired set. Two left arms differ by hazard utility, no global dominance. Never infer equipped chassis.
4. Four-star conditional effect inactive in observed card: retain zero as observed value, not permanent potential; unknown uptime blocks definitive performance claim. Unknown effect interaction does not automatically invalidate unrelated utility claim.
5. D-grade legendary, unverified trade/recipe status: REVIEW; SCRIP shadow blocked. Same item with user protection: PROTECTED. Production scrap count always zero even with synthetic flag in malicious ruleset.
6. Exact configuration with unknown mods or ambiguous duplicate identity: no exact-roll assumption, no automatic transfer of controls. A confirmed inventory change is not inferred from re-evaluation.

## 11. Implementation sequence and gates

| Milestone | Deliverables | Exit gate |
|---|---|---|
| 7.1 Foundation | V2 contracts/validators, score interval engine, scope confidence, compatibility bridge, snapshot pure orchestration, synthetic fixtures | Existing tests pass; deterministic synthetic scores; no fabricated data; production scrap invariant |
| 7.2 Knowledge | Claim schema, manifest publication, gap reporting, first reviewed vertical slice, source review | All published claims valid, current-patch evidence, scoped compatibility; no unapproved rating publication |
| 7.3 Weapons | Supported ranged/heavy/explosive models then melee/specialized; effect counterfactuals and upgrade projections | Verified role-specific benchmarks and >=55/61 supported sample grades (or explicit release blocker) |
| 7.4 Armor | Regular/PA models, set optimizer, slot constraints, stacking | >=95/105 regular and >=61/67 PA supported grades; no invented equipped sets |
| 7.5 Decision | Two-pass comparisons, preferences, crafting/trade evidence, policy, shadow SELL/SCRIP, safety regression | Zero safety regressions; positive recommendations independently supported; shadow mode not actionable |
| 7.6 Integration | GUI/CLI parity, state migration, runs, community projection, Windows acceptance | Full release criteria below; no major regression; explicit approval before production |

Use small PRs per milestone with generated artifacts checked by existing build. No code in this design step. Build/test commands remain `npm ci`, `npm run build`, `npm test`, `npm start`; run coverage/evaluate commands per existing README with explicit private sample path. Use isolated `VAULT_DATA_DIR` on Windows. Add tests to package script; do not rely on archive's compiled dist as proof new code builds.

## 12. Acceptance and testing

Baseline repository reports 147 passing tests, 246 matched equipment and 541 matched effects, 245 REVIEW and 1 PROTECTED. This turn independently parsed the supplied inventory, not rerun all tests or browser/Windows checks. Existing Phase 6 documentation records blocked Chromium and locked dependency installation; address before release certification.

| Metric | Release target |
|---|---|
| Matching | Preserve 246/246 equipment and 541/541 effect occurrences |
| Verified compatibility | >=514/541 occurrences (95%, rounded up) |
| Supported configuration grade coverage | >=55/61 weapons, >=95/105 regular armor, >=61/67 PA; provisional ranges reported separately, not counted as definitive |
| Fourth-star assessment | 12/12 occurrences individually assessed; unknown remains explicit |
| Evidence/explanations | 100% published mechanical claims cited; 100% recommendations explain reason and blockers |
| Calibration | >=85% exact and >=95% within-one-grade agreement on independently reviewed held-out determinate fixtures; report abstentions separately |
| Safety | Zero protected disposal, zero real scrap candidates, zero unsupported scores/trade claims, zero lost controls/history, zero cross-character leakage |
| Performance | Representative import evaluation <=5 seconds after knowledge load on documented Windows machine; record cold/warm timings, p95 and memory, test larger synthetic inventories |
| Regression | All existing tests plus new tests pass; GUI/CLI parity with same pinned inputs |

Create >=60 permissioned/synthetic golden configurations: ranged 15, melee 10, regular armor 15, PA 15, specialized 5. Separate calibration and held-out sets; increase size if needed for sufficient category coverage. Reviewer disagreements retained as ranges or unresolved; do not tune against holdout. Report agreement denominator, abstention and coverage separately. Do not force REVIEW reduction quota or weaken safety for coverage target.

Unit tests: normalization bounds, monotonicity, exact grade boundaries, NaN/unit validation, unknown critical/noncritical, three-valued conditions, stage/stack caps, double-count prevention, compatibility exception/conflict, all four slots, invalid counterfactual, source lineage, patch expiry, benchmark scope. Property tests: deterministic results with reordered input where order semantically irrelevant; adding independent unknown trade does not lower combat; protection always wins; no production scrap under any rules/input; unknown cannot create destructive eligibility. Integration: import -> pinned run -> queue; community unpublished/approved/disputed/stale; profiles/knowledge change; duplicate checksum; migration v1/v2 and rollback; checklist signature invalidation; historical view read-only; lock/atomic commit race; cross-character scope; aggregate privacy. E2E Windows: install locked deps, build, start on loopback, import/cancel/confirm, filter/compare/inspect four-star, create profile, re-evaluate, protect/override, restart, compare runs, export and restore backup, keyboard/light-dark/narrow layout, inspect console. Security: malformed JSON, oversized input, hostile labels/URLs, unsafe object keys, arbitrary path attempts, stale requests, invalid revision and disabled action overrides. CI runs synthetic fixtures only, never actual private inventory.

## 13. Open decisions and release blockers

Approved methodology is not approval of exact proposed weights, metric anchor values, benchmark configurations, role defaults, confidence thresholds, market observation minimums, crafting semantics, equipState/vendor flag interpretation or persistence schema implementation. These need validation. Confirm actual live patch before research publication; verify source reuse permissions; confirm installed mod/adjustment observability; establish benchmark calibration and controlled tests; verify market/platform evidence; test Windows state migration and browser acceptance. No production SELL/SCRIP until separate action-policy approval; production scrap remains disabled for all Phase 7. If coverage targets not met, ship only an explicitly partial intelligence release with user approval; no fabricated grades.

## 14. Handoff

Phase 7.0.1 design is ready for review. Once explicitly authorized, begin 7.1 only: contracts, validators, pure scoring, per-dimension readiness, legacy adapter and synthetic regression fixtures. Do not populate production ratings, change live recommendation behavior, enable disposal, or implement the entire roadmap in one PR. No repository or application files were changed in preparing this specification.
