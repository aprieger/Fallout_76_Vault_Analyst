# Vault Analyst — outcome-driven development roadmap

**Checkpoint: 2026-12-12 | Phase 7.3.5 partial validation delivered | app version 0.6.0 | no production weapon grades yet.**

This is the current execution plan, not a replacement for the approved `PHASE7.0.1.md`, `PHASE7.1.md`, `PHASE7.2.md` and `PHASE7.3.md` contracts. Historical reports are retained; `HANDOFF.md` and `reports/handoff/` supersede their stale status statements. Do not start Phase 7.4 until the weapon gate passes or the user explicitly accepts a documented partial release.

## Goal and scoreboard

Deliver evidence-supported contextual weapon evaluation, including understandable base/configuration/build grades, effect contributions, legal upgrades and explicit unknowns. The primary outcome is **verified definitive configuration grades on the original 61 inventory weapon records**, not code volume, number of claims, matching, synthetic tests or raw records. Keep the original sample fixed; report a new sample separately. No count inflation from reference-only grades, synthetic fixtures, partial metrics or provisional ranges.

| Metric | Verified checkpoint | Target / rule |
|---|---:|---|
| Original sample weapon grades | 0/61 | >=55/61 (90.16%) |
| Provisional configuration ranges | 0/61 | report separately; never count as definitive |
| Reference-only calculations / reviewed reference grades | 1 comparison (2 configs) / 0 | report separately; never count as definitive |
| Approved real mechanical models / benchmarks / usable claims | 0 / 0 / 0 | enough to support complete evaluated contexts |
| Weapon/effect identification | 61/61; 150/150 | preserve 100% |
| Distinct observed weapons / effects | 27 / 44 | prioritize sample dependencies, not whole catalog |
| Verified weapon-effect compatibility | 0/150 | report per occurrence; proposed weapon-only tracking target >=143/150, not a replacement for global >=514/541 |
| Fourth-star weapon contributions | 0/2 supported; 2/2 represented | assess both or explain explicit blockers |
| Base / build grades | 0 / 0 (122 build assessments) | separate from configuration coverage |
| Calibration | not established | >=85% exact and >=95% within-one-grade on independently reviewed determinate holdout; report denominator, abstentions |
| Safety | 61 REVIEW; all SELL/SCRIP/SCRAP blocked | no unsupported scores or disposal, retain controls/history |
| Regression | 296 Node + 25 Python passing | 7.3.4 Windows locked build and 295 tests passed; updated Windows acceptance and <=5s representative evaluation outstanding |

Evidence baseline: `reports/handoff/acquisition.json`, `weapon-coverage.json` and logs in the same directory. Full sample legacy aggregate evaluation is byte-identical to `reports/phase7.3/legacy-evaluation.json` at its original fixed timestamp. Active release remains `7.2-knowledge.1`, patch unconfirmed; locally observed executable/code version 1.7.28.16 and Startup data version 1.7.28.17 are not publication approval. See `reports/phase7.3.4/` for the new actual reference calculation and unchanged cohort coverage.

## Execution milestones — exit criteria, not time estimates

| Milestone | Status | Deliverable and exit gate |
|---|---|---|
| 7.3.1 | Delivered, partial knowledge | Worklist and observed configuration improvements; no real grades. Do not repeat worklist engineering. |
| 7.3.2 | Delivered, research-only | Actual card observations for 42/44 numerical effects, independent narrow calculations. |
| 7.3.3 | Acquisition validated | Seven native snapshots from one live ESM (36,440 selected); startup curves acquired using B.A.E.; Windows initial 14 tests passed, live extraction after hotfix validated. Full external tool audit not completed. |
| **7.3.4 — first mechanical vertical slice** | Partial reference calculation delivered; runtime gate outstanding | Choose one observable conventional ranged reference and a legal single-effect comparison; decode required fields using FO76-specific reviewed schemas; resolve curve/keyword/mod references, document exact units/operations/conditions; reconcile against controlled in-game observations. Output an actual traceable numeric calculation with independently reviewed evidence, or report exact failed dependency and next test. No all-catalog normalization prerequisite. |
| **7.3.5 — validate and calibrate first role** | **ACTIVE — partial validation; grade blocked** | Validate first complete reference model and exact scenario/criterion plan; establish legal, independently supported benchmark anchors, held-out tests and uncertainty. Reuse existing mechanical and scoring functions. Demonstrate a complete real reference score/grade in an isolated reviewed release candidate, without conflating it with an imported item. |
| 7.3.6 — production evaluation vertical slice and expansion | Pending | Resolve at least one original sample configuration with evidence (or explicitly documented newly captured reference separately); wire reviewed real claims through existing publication/evaluation path, keeping synthetic gate intact and invalid/unknown inputs fail-closed. First target 1/61 definitive grade, then 15/61, 31/61, 46/61, 55/61. Add effect contribution and legal upgrade comparisons incrementally. Publish only after required approval. |
| 7.3.7 — weapon acceptance | Pending | >=55/61 definitive sample grades, role/held-out calibration thresholds, fourth-star coverage, actual Windows locked build/test, performance and regression evidence. Report remaining gaps and explicit release blocker; no unsupported confidence or ratings. |
| 7.4 armor / 7.5 decisions / 7.6 integration | Deferred | Retain original Phase 7.0.1 acceptance criteria. No implementation until authorized. |

Milestones 7.3.4–7.3.6 may be delivered together where evidence permits. Do not delay a working real vertical slice merely to satisfy numbering. Each checkpoint should produce a runnable improvement or a concrete evidence-backed blocker, not a new administrative phase.

## Next implementation: narrow vertical slice

**Current checkpoint:** `npm run weapon:reference -- CACHE [INVENTORY]` decodes the actual standard 10mm/Quad records against the pinned FO76 xEdit layout and calculates capacity 12→48 (+300%), with reference-only cycle outputs 195.49→284.16 (+45.36%) under explicit unvalidated runtime assumptions. Two original inventory cards agree on capacity/AP/rate; displayed damage 75.075 differs from startup curve point 77. No grade, verified compatibility publication or provisional range. All 61 configuration grades still unknown. Do not repeat acquisition or generic worklist development.

**Smallest next dependency:** user confirmed the exact curve is present only in Startup among the three inspected archives; no need to repeat that check. Windows baseline build and 295 tests passed. Capture a fresh standard level-45 10mm card/export with exact installed mods and character context, then a matched Quad-only comparison and controlled timing trials. See `PHASE7.3.5.md`. The new OMOD trace found no direct -2.5% default-chain operation; observed-input sensitivity preserves +45.36% relative model gain. Complete runtime precedence, independent xEdit form-version decode, benchmarks and review remain outstanding. Stop expanding diagnostics until this evidence is available.

The earlier ordered slice plan below remains the acceptance contract, not a request to redo completed static interpretation.

1. Select a real reference from the existing sample; a conventional 10mm pistol is an initial candidate (two observed level-45 records, capacities 12 and 48, same displayed damage/rate/AP). This is a useful test of magazine mechanics, not proof of identical mods or a Quad-only difference. Compare against the actual export privately and prefer a fully observable legal configuration; if a controlled neutral/legendary pair is unavailable, choose another observable magazine-fed weapon. High-frequency families include Tesla Rifle, Double-Barrel Shotgun, Gatling Laser, Gatling Plasma, Railway Rifle, Ultracite Gatling Laser, Auto Grenade Launcher and Broadsider (34/61 together). Prioritize tractability for the first slice, then marginal **gradable** coverage.
2. Inspect the existing ESM snapshots and curves before acquiring anything more. Obtain/pin the precise FO76-specific schema source (e.g. xEdit/esm-parser/fo76utils/fo76dm) and check license/reuse and version. Compare native extraction with an audited external tool. Decode only required WEAP DNAM/RGW3 and OMOD operations, link CURV/KYWD/PERK/ENCH/MGEF as needed. Preserve offsets, sizes, units, source hash and raw evidence pointers. Resolve localization only for ambiguous relevant identities. Never infer a field definition from a plausible number alone.
3. Check the relevant startup curves for override candidates in 00UpdateMain/01UpdateMain and actual archive load order; record hashes and override resolution. Explicitly distinguish observed client version, archive provenance, import patch and reviewed publication patch. If necessary use a narrow B.A.E. export or audited archive index tool. Do not develop a general BA2 parser unless a real evaluation blocker cannot be solved using existing tools.
4. Produce an explicit numeric comparison: base level/configuration values, one legendary operation, damage channels where relevant, measured or otherwise verified timing and AP values, stacking/activation and compatibility. Cross-check inventory card only after accounting for mods/perks/condition; never reapply bonuses to adjusted card values. Document disagreements rather than tune to match. For live checks, ask for the smallest specific control/effect measurement set (configuration, character context, target, repetitions, timings and version). No live-memory access or game writes.
5. Extend existing reference contracts and approved claim/scenario/model/benchmark validators only where the vertical slice requires it. Existing `createSyntheticReferenceEvaluator` must remain isolated; `weaponUnknowns` is the current real path. Add narrowly reviewed real production path with exact references, fail-closed source/patch/compatibility/criterion closure and no synthetic evidence. Do not turn on all grading by flipping a flag. Configuration without exact installed mods remains unknown unless a validated method proves invariant bounds under all legal alternatives; provisional range is separate.
6. Re-run fixed-cohort coverage; publish actual before/after numbers. If the original export lacks the information necessary for definitive config grading, explicitly identify affected denominator and obtain a small controlled follow-up export if appropriate; do not silently replace cohort or invent configuration.

## Anti-stagnation rules

- One active deliverable: first real reviewed calculation, then first real grade. Avoid another broad diagnostic/worklist, speculative architecture, UI redesign, database migration, automatic updater or armor implementation unless necessary for the active gate.
- Before changes, record baseline and one testable acceptance outcome. At the end, show actual output, verified grade delta, reference-only output separately, tests, unknowns, and next smallest dependency. Do not mark a gate complete on synthetic success.
- If two consecutive increments deliver no new validated real numeric calculation or supported grade, stop adding infrastructure. Identify the bottleneck, compare a simpler approach (existing extractor, targeted external decoded export, controlled measurements), and ask for only the specific missing evidence if necessary. Do not create extra subphases to disguise blockers.
- Existing tools first; native adapters are justified by concrete missing functionality only. No automatic installation or execution of unpinned third-party code. Static ESM/curve data does not prove server behavior; independent lineage and controlled validation matter.
- Keep all raw game assets, inventory and user state local and ignored. Source lock records unverified revisions explicitly; never redistribute proprietary assets or copy incompatible third-party code. Preserve publication, override, history and safety gates. SCRAP remains disabled; SELL/SCRIP shadow-only. No Phase 7.4 expansion.

## Repeatable checkpoint template

Every future development delivery appends a row to this table and updates the scoreboard with outputs from the actual cohort. Include a link/path to aggregate evidence and test logs. Use explicit `blocked` rather than guessed values; list separately any new reference-only or provisional results. Keep history.

| Checkpoint | Real calculation / grade delta | Definitive grades | Tests | Evidence / next blocker |
|---|---|---:|---|---|
| 7.3 preview | Synthetic only | 0/61 | 270 Node | `reports/phase7.3/`; missing approved knowledge |
| 7.3.1 | Observed mode resolution; no grade | 0/61 | 280 Node | `reports/phase7.3.1/`; mechanics |
| 7.3.2 | Card conditional observations; no grade | 0/61 | 290 Node | `reports/phase7.3.2/`; underlying data |
| 7.3.3 + 7.3.4 handoff | Live static curve linkage; no verified runtime formula or grade | 0/61 | 290 Node + 20 Python | `reports/handoff/`; exact field/mod interpretation and real vertical slice |
| 7.3.4 reference calculation | Native capacity 12→48 (+300%); candidate cycle 195.49→284.16 (+45.36%); 1 reference comparison, 0 grade delta | 0/61 | 295 Node + 24 Python; build pass | `reports/phase7.3.4/`; exact archive override, versioned independent decode, matched runtime measurements and reviewed anchors |

| 7.3.5 validation | 52 pistol roots / 89 linked OMODs traced; observed-input candidate 190.60→277.06; same +45.36%; no grade delta | 0/61 | 296 Node + 25 Python; baseline Windows 295 Node | `reports/phase7.3.5/`; fresh standard card/context, matched timing, independent decode and anchors |
