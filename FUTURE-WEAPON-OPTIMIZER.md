# Future development — interactive weapon detail and modification optimizer

**Status:** user-requested roadmap addition, deferred; no implementation in this checkpoint.
**Placement:** proposed Phase 7.6 Integration (weapon detail and interactive optimization), or a dedicated subsequent UX milestone if integration scope warrants it. Preserve the approved Phase 7.0.1 milestone order and Phase 7.3 acceptance gates. This is not authorization to start Phase 7.4 or change the grading methodology.

## User requirements (December 14, 2026)

- Clicking a weapon in the inventory list opens its individual detailed performance view.
- Expose the underlying DPS calculation: damage per attack, attacks per second, magazine/ammunition capacity and consumption, reload time, startup/spin-up/charge time, and other applicable mechanical fields.
- Show how standard (ordinary) and legendary modifications affect these inputs, including positive and negative percentage changes, and their resulting effect on DPS.
- Provide a **Maximize DPS** action that recommends the ordinary modifications to attach to that particular weapon to maximize DPS.
- Eventually offer optimization profiles for sustained DPS, burst DPS, VATS/AP utility and other priorities. The profile changes the optimization objective, not the owned item.
- Do not interrupt the current development plan to implement this interface.

## Proposed interface and behavior

The inventory row opens a detail panel or page, retaining selected character, snapshot, exact equipment identity, level, all existing legendary slots and any verified installed ordinary mods. Show grade/evidence status, weapon configuration, combat context and calculation breakdown. Return to the list without losing filtering or scroll position where practical.

Separate three views: factory nonlegendary reference; current installed configuration (only where known); optimized potential with the existing legendary roll locked. When actual installed mods are absent from the export, show `Unknown installed configuration` and permit an explicitly hypothetical/manual configuration; never substitute factory defaults as observed equipped mods. Distinguish observed card values from engine-calculated fields; never reapply modifiers to a card value that already includes them.

For each supported input show base value, modifier name and slot, operation (additive, multiplicative, set, conditional, cap or other validated operation), activation/context, adjusted value, units and evidence status. Display signed percentage changes when meaningful, absolute changes for zero denominators, and inactive versus unknown separately. Show ordinary and legendary effects in mechanical execution order; use full recalculations for marginal DPS differences rather than adding individual DPS percentages. Keep interacting effects and joint contributions visible without double counting. Preserve separate damage channels, pellet/projectile count, attack/ammunition units, capacity, charge, startup, firing/reload duration, effective range, resistance and critical assumptions where supported.

For a simple supported magazine-cycle model, show expected damage per magazine divided by firing + reload + applicable startup time; display the actual timing convention. Other weapon models (charge, continuous, sequential reload, launchers, melee, damage-over-time) use their own validated equations. Show the chosen scenario, evidence revision and assumptions. A missing critical input yields unknown or an explicitly scoped candidate, not zero or a fabricated exact number.

### Maximize DPS

Default objective: sustained DPS under the existing declared context. Use the same shared, evidence-gated calculation and legal configuration search as grading, preserving the exact owned weapon identity, level, named/intrinsic effects and all legendary slots. Ordinary mods are the only default search variables. No legendary reroll, crafting, game-file write, disposal or state mutation is triggered by the action.

Return the best supported combination by attachment slot (human-readable names and stable IDs), changes relative to the chosen known baseline, calculated metric before/after and signed absolute/percentage difference where meaningful. Explain why each change is selected, trade-offs such as reload or AP penalties, and any crafting/access/plan/material dependencies where evidence exists. Separate theoretical legal potential from currently craftable/owned options; unknown access is not a legal proof or proof of ownership. Show tied alternatives or near-optimal trade-offs where supported.

Search must respect slot, dependent-slot, named-weapon, ammo conversion, mutual-exclusion and applicable crafting restrictions. If coverage, legality, runtime interpretation or search limits prevent a proven optimum, use `Best evaluated candidate` with scope and blockers, not `Maximum` as a certified result. No definitive grade is implied by a candidate recommendation. The user can preview changes and compare configurations without affecting the actual inventory or saved grade.

### Optimization profiles (later extension)

| Profile | Objective | Required context / guard |
|---|---|---|
| Sustained DPS (default) | Damage per second across repeatable full cycles | Firing, reload, startup and ammo consumption where applicable |
| Burst DPS | Damage per second over an explicit finite time window | Starting ammo, startup, charge, reload inclusion and exact horizon |
| VATS/AP utility | Supported damage per AP and/or critical cadence/AP sustainability | AP cost, hit probability, critical behavior, AP regeneration and scenario; no arbitrary composite |
| Custom / hybrid (proposed) | User-selected supported priorities and constraints | Explicit weights or ordered objectives, reviewed normalization for mixed units; unknowns stay unknown |

Profiles are reusable, versioned settings; allow per-weapon overrides and reoptimization without changing the owned roll. Define the metric, units, horizon and constraints before optimization. A profile may trade DPS for AP efficiency, ammo economy or other supported utility; present the resulting trade-off instead of claiming every profile maximizes DPS. Profiles do not silently change the Phase 7.3 sustained-DPS-only grading rubric, existing grades, protections or disposal policy. Any future change to production grading requires separate approval.

## Proposed delivery stages and acceptance tests

1. Detail view using shared evaluator output, with explicit known/unknown configuration, scenario and source provenance. Verify detail numbers equal corresponding backend results for the exact same inputs; no independent UI combat math.
2. Modification breakdown and read-only what-if comparisons. Verify signed modifier effects, correct units, non-additive interactions, inactive effects and missing inputs; compare factory/current/potential separately.
3. Maximize DPS action using the same legal search. Verify exact legendary locks, valid attachment dependencies, deterministic tie handling, best-supported versus proven-optimum status, and independent arithmetic for at least one reviewed real configuration. An unknown baseline must not manufacture an improvement percentage.
4. Profile-driven optimization. Test distinct profile objectives, explicit burst windows, VATS/AP data gaps, unsupported profiles, reproducible results and no mutation of inventory/controls. Profile-specific results remain separate from production grading until independently reviewed and approved.
5. Integration validation: Windows GUI/CLI parity; existing filters, selection, favorites, notes, protections, overrides and snapshots preserved; no data leakage across characters; stale evidence and mismatched patch fail closed. Report UI latency and search completeness separately; do not weaken the existing five-second Phase 7.3 acceptance evaluation gate.

## Dependencies and non-goals

Reuse the existing mechanical, counterfactual, configuration legality and optimization infrastructure; do not create a second unreviewed formula engine in the UI. Prerequisites include exact applicable mechanics, legal ordinary-mod search, independent benchmark/claim review for grades, and explicit uncertainty handling. The scope of present candidate results must not be expanded by presentation. The existing Phase 7.3 target remains >=55/61 definitive optimized-potential grades, and Windows Specialized validation remains pending. SCRAP stays disabled; SELL/SCRIP stay shadow-only. No new mechanics, code, test count or grade coverage is claimed by this documentation addition.
