# Phase 7.3 — Weapon evaluation engineering preview

> **Current checkpoint — MVP coverage expansion (December 2026).** User confirmed the prior MVP UI works on Windows. Informational grades: **53/61 original (21/27 identities, 40 distinct effects in graded rolls), 54/62 newer**, up from 44/61 and 45/62. Weapon Lab standard baseline support: **29/123 catalog identities, 61 exact weapon/level pairs**, up from 25 identities / 25 pairs. 70 traced pairs are not all executable. Real legal optima and certified grades remain zero; installed stats unknown. Historical certification outputs unchanged. No production activation or remote changes.


> **Prior checkpoint — informational weapon MVP (December 15, 2026; user-authorized strategy change).** The Weapons inventory page and new Weapon Lab now display provisional optimized-potential roll grades, modeled DPS ranges, candidate ordinary modifications, scenario selection and explicit confidence/limitations. Full certification is no longer a prerequisite for informational grades. Original cohort **44/61** estimated (17/27 identities, 37 effects represented); newer cohort **45/62** estimated. 0 certified optima and definitive grades; installed performance remains unknown. Native discovery remains 1,612 WEAP / 13,274 OMOD records; global obtainable denominator is not established. Previous 38/61 and 39/62 historical scoped results remain unchanged. The latest source is authoritative; earlier certification-first instructions and zero-provisional-grade statements below are historical. No production or disposal activation.

## Current MVP gate (supersedes certification-first sequencing)

- [x] Informational roll grades and modeled DPS in existing inventory interface.
- [x] Inventory-independent Weapon Lab and stable same-weapon DPS benchmark.
- [x] Preserve complete roll, exact identity/level, installed separation, explicit unavailable results and disposal safeguards.
- [x] Linux locked build and real inventory HTTP workflow, historical numerical parity.
- [ ] Windows build and user UI smoke; optional real-browser smoke (host Chromium policy blocks navigation here).
- [ ] Expand reusable model coverage toward 55/61 informational estimates, then broaden catalog/levels. Material unknowns remain unknown; use explicit theoretical assumptions for supported scopes.
- [ ] Long-term separate certification: 55/61 definitive optimized grades, 85% exact / 95% within-one independent holdout, <5s actual certified evaluation. Not required for informational MVP. No production release or automated disposal.

See [HANDOFF.md](HANDOFF.md) for the exact methodology and results.


> **Prior Phase 7.3 — native optimizer integration (December 15, 2026):** Real native graphs now execute through the shared ordinary-mod optimizer without an inventory file. 10mm: 61 recipe-linked roots, 1,693,440 combinations represented by 1,386 arithmetic groups, 1,354,752 fully modeled for standard and Quad/Last Shot under declared hypotheses; Handmade L45: 58 roots, 493,920 combinations, 86,240 fully modeled. No reviewed legal optimum or definitive grade. Reviewed raw DPS optimum is now separate from benchmark availability. See HANDOFF.md and [independent calibration protocol](docs/WEAPON-CALIBRATION.md). Linux locked build and 465 tests pass; historical continuation JSON unchanged. Original cohort 38/61 scoped, 0/61 certified, 0/61 graded; newer cohort 39/62 scoped. No production activation or safety changes.

> **Prior Universal checkpoint — December 15, 2026:** [Universal weapon registry and reviewed optimized-potential bridge](docs/PHASE7.3-UNIVERSAL.md). Full pinned WEAP (1,612) and OMOD (13,274) discovery independent of inventory; dynamic exact-level reference and modifier queries; reusable ordinary-slot search and reviewed locked-roll optimization bridge. 456 tests pass (388 Node + 68 Python), exact historical Windows JSON parity; 38/61 original scoped, 39/62 general scoped, 0 definitive grades. Actual legal graph integration, obtainable catalog classification, real benchmark/holdout and Windows smoke validation remain open. No production activation or disposal changes.


> **Historical checkpoint — December 15, 2026:** Phase 7.3 continuation (38/61 original and 39/62 general scoped rolls; 0 definitive grades) passed Windows validation: 379 Node + 63 Python tests, clean locked install and build, 2.317-second acceptance run. Repository maintenance has now separated source, evidence, test fixtures and historical docs; the cleaned build passes the same 442 tests on Linux with TypeScript 5.9.3, and all three continuation outputs exactly match the supplied Windows JSON. See [repository cleanup](docs/REPOSITORY-CLEANUP.md) and [continuation report](docs/archive/PHASE7.3-CONTINUATION.md). The cleaned layout still needs a Windows smoke run. No change to grading, release, safety, or phase scope. Earlier checkpoint statements below are historical.

**Status: partial implementation; not production scoring approval.**

## Baseline and scope

Authoritative GitHub main commit: `83a289293eed7bc4e04831ed15f7b9741c11ddb2`; tree `43c2dfa76314b4df49439a2160f9b120f6774029`. The supplied archive was reconstructed into a local Git baseline with this exact tree. Baseline build and 214 tests passed. Work is local; no GitHub push or merge. Phase 7.4 was not started.

Implementation sequence: verify baseline; investigate Phase 7.2 blockers; extend exact mechanical scope; implement candidate cycle calculations and synthetic reviewed-reference evaluation; implement contextual analysis and legal counterfactuals; run actual inventory coverage and regressions; package. The approved Phase 7.0.1, 7.1 and 7.2 contracts remain authoritative. No recommendation policy changes.

## Implementation

| Module | Responsibility |
|---|---|
| weapon-models.ts | Pure candidate steady-cycle calculations for magazine ranged, heavy startup, single-shot explosive, conventional melee, continuous melee and specialized continuous damage. Explicit units, interval bounds, signed differences and role checks. |
| weapon-evaluation.ts | Synthetic reviewed-reference evaluator; exact configuration, scenario and benchmark scope, current reviewed claims, dependency closure, compatibility, effect coverage, mechanical modifiers and existing score normalization. Production adapter supplies explicit unknowns only. |
| weapon-analysis.ts | Separate base reference, configuration, build and scenario assessments, individual effect contributions and legal single-slot upgrade projections. |
| mechanics.ts / knowledge-claims.ts | Multiple effect-specific claim subscopes for the same exact weapon reference; forbid borrowing claims across rolls; explicit weapon metric/unit validation. |
| evaluation.ts / snapshot-evaluation.ts | Additive weapon intelligence integration and evaluator version 7.3-weapon-preview; existing legacy recommendations retained. |
| weapon-coverage.mjs | Aggregate-only actual weapon matching, supported grade and evidence gap report. |
| phase7-weapons.test.mjs / test-fixtures/phase7-weapons.mjs | 56 new isolated synthetic and regression tests. |

### Design decisions and limitations

The cycle models use explicitly provided timing and damage inputs, not imported display damage. Candidate magazine timing uses N/r plus overhead; steady average is not finite encounter DPS, and startup/reload/timing semantics require actual review. Generic role mappings and criterion weights are proposals, not calibrated facts. Specialized weapons require their own validated mechanical inputs; no complete real charge, projectile, burst, AP, utility or damage-over-time mechanics are claimed. Base potential is one designated legal reference, not a proven maximum. Counterfactuals require reviewed legal exact references; removing a lower slot while retaining later slots is not treated as legal. Marginal effects preserve signed intervals and are not assigned invented fit grades. Upgrade resources, access and trade binding remain unknown; no general mod registry is implemented.

The reviewed-reference evaluation path explicitly accepts synthetic evidence only. No production path activates that scorer. Existing protections and disabled actions are preserved. Existing optimization signatures include intelligence; open confirmations may need explicit revalidation after upgrading. History and overrides are retained. No persistent-state migration is required or implemented.

## Knowledge gate and research

December 1 Bethesda World Pets notes identify client version 1.7.28.12. December 10 follow-up deployment is documented; SteamDB identifies PC Steam distribution build 27263464 (December 1 build 27045264). A Steam build ID is not a Bethesda client version, and it does not certify mechanical parameters. Exact post-follow-up client version, scope and source review remain unresolved. Research URLs and lineage notes are in `data/weapon-research.json`. The new `data/weapon-methodology-proposal.json` records proposed role weights from the approved technical specification; metric mappings, criticality and specialized weights are not approved. Both datasets are explicitly unpublished staging records, outside production release pins. The active 7.2-knowledge.1 manifest and its 17 pinned data files are unchanged. No current approved mechanical claims, models or benchmark anchors exist; 20 pending claims remain. The structural knowledge schema adds supported weapon units/properties, without promoting evidence.

## Actual inventory and acceptance

Private supplied export was processed locally and verified unchanged. Only aggregate reports and canonical research keys are distributed.

| Gate | Result |
|---|---|
| Matching | 1095 records, quantity 1679; 246/246 gear and 541/541 effect occurrences matched |
| Weapon identity | 61/61 rows, 27 distinct canonical weapons |
| Weapon effects | 150/150 matched occurrences, 44 distinct effects |
| Weapon compatibility | 150 unknown, no fabricated legality |
| Four-star weapon occurrences | 2/2 identified and individually represented as unknown; no supported mechanical assessment |
| Definitive configuration grades | 0/61; required 55/61; FAIL |
| Build contexts | 122 assessments, all unknown |
| Weapon gaps | 635 research keys, 324 critical; 2 related pending claims. Overlapping questions, not unique mechanics. |
| Full inventory gaps | 2358 keys, 1213 critical |
| Recommendations | 245 REVIEW, 1 PROTECTED; no KEEP, TRADE or SCRAP_CANDIDATE |
| Legacy CLI evaluation | Byte-identical baseline and updated aggregate output at 2026-12-12T06:18:00Z |
| Safety | Production scrap disabled; SELL and SCRIP shadow/non-actionable |
| Tests | 270/270 passed, 214 existing + 56 new; no failures or skips |
| Optimization workflow | 9/9 checks passed |
| Community | 6/6 synthetic checks passed |
| Build and semantic/structural validation | Passed |

No actual calibration agreement, real vertical slice, verified production formulas or benchmarks, independent held-out review, or native Windows performance acceptance is claimed. Grade coverage is not inferred from matching coverage. See reports/phase7.3 for full aggregate coverage, gap keys, baseline and final logs, and machine-readable regression results.

## Windows verification

Use a separate working directory or branch and back up private state. From repository root in PowerShell with Node 22:

```powershell
npm ci
npm run build
npm test
npm run test:weapons
npm run weapon:coverage -- "C:\private\itemsmod.ini"
npm run weapon:coverage -- "C:\private\itemsmod.ini" --gaps
npm run knowledge:release -- status
```

Local verification used Linux Node 22.16.0, npm 10.9.2 and globally available TypeScript 5.8.3. Locked 5.9.3 install failed with offline ENOTCACHED and online EAI_AGAIN. The lockfile remains unchanged; Windows locked build/test and performance acceptance remain outstanding. Keep private exports outside the repository and do not commit local state. Review open checklist signatures after upgrade and use existing explicit revalidation procedures.

## Remaining Phase 7.3 work

Confirm exact live client version; review source evidence and permissions; approve real scenario/criterion plans; obtain controlled weapon tests and legal reference configurations; verify formulas and effect compatibility; calibrate external benchmarks against independently reviewed held-out fixtures; establish actual supported grades and measure the 55/61 gate. Maintain explicit unknowns and disabled production actions until separately authorized. This preview is not a complete Phase 7.3 release or authorization to start Phase 7.4.
