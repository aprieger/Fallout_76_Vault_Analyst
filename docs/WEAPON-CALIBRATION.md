# Phase 7.3 independent calibration and held-out validation protocol

> Long-term certification protocol. The user-authorized informational MVP uses its own explicitly provisional, same-weapon theoretical baseline and does not require independent calibration before display. This protocol and its thresholds remain for definitive grading only. No independent labels have been measured.

Status: design predeclared, **not measured or approved**. Snapshot 1.7.28.16, master d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed. The original 61 rows and newer 62 rows are regression/acceptance populations, never calibration anchors. Development 10mm and its alternatives are excluded from the pilot holdout. The Handmade base lookup/candidate search was used in development, so it is not held out either.

## Fixed pilot scope and population

Role `general-ranged`, level 45–50; sustained DPS only (100%). Fixed perfect-hit, unmitigated, full-health, non-Scorched, no criticals, player buffs, bash or falloff; steady repeated full-magazine cycles. This is a theoretical scenario, not a measured in-game DPS claim. Any family with additional channels, intrinsic or charge/automatic mechanics must be correctly modeled in this scope, not stripped to force a result. Use the same scope and exact version for every compared value. Separate roles/scenarios need separate calibration and untouched holdouts.

| Partition | Candidate base native FormIDs and levels |
|---|---|
| Development, excluded from independent grade test | 10mm `00004822` L45 |
| Calibration, independent reference calculation required | Handmade `00113854` L45; Assault Rifle `0000463F` L50 |
| Held-out pilot, withheld labels | Combat Rifle `000DF42E` L50; Radium Rifle `00110D41` L50; Crusader Pistol (`bospistol`) `005E6FC0` L50 |

For each family use these eight proposed locked rolls (canonical effect IDs in slot order):

1. No legendary effects.
2. `effect:w:1:anti-armor`.
3. `effect:w:1:quad`.
4. `effect:w:1:anti-armor`, `effect:w:2:rapid`.
5. `effect:w:1:quad`, `effect:w:2:last-shot`.
6. `effect:w:1:executioners`, `effect:w:2:vital`.
7. `effect:w:1:anti-armor`, `effect:w:2:rapid`, `effect:w:3:swift`.
8. `effect:w:1:quad`, `effect:w:2:last-shot`, `effect:w:3:swift`.

This specifies 16 calibration candidates and 24 held-out candidates. These native IDs and levels were verified in the pinned registry. The combinations are proposed, not verified legal; before any labels or predictions are inspected, independently resolve obtainability, exact variant/intrinsics, level and legendary compatibility. Record and freeze the exact eligible sample list, exclusions with reasons and source/patch hashes. Do not replace difficult or unsupported cases after predictions/labels are seen. If fewer than 20 legal holdout candidates remain, expand with a new predeclared family and freeze before labels. Calibration and holdout families must remain disjoint, including named variants of the same base. This is a pilot for one role, not proof of universal accuracy; later charge, projectile/explosive, melee, continuous and fourth-star strata require additional independently frozen cases.

## Independent measurement and review

- Reviewer A independently reconstructs legal configuration graphs, damage channels, attack cadence, reload, ammo capacity, and locked effects from the same version of native data using a separate decoder (e.g. xEdit plus a separately written calculation or spreadsheet). Do not consume Vault Analyst's derived model, candidate output or winner; sharing the game master is acceptable, sharing the implementation or copying outputs is not independent. Optional controlled gameplay can corroborate timing and conditions, but is not mandatory for ESM-first evaluation.
- Preserve exact FormIDs, all ordinary mods and legendary slots, scenario, units, cycle convention, source hashes, derivation and reviewer identity. Reject unresolved runtime semantics or document reviewed mathematical bounds. A second reviewer checks independence, legality, source freshness and anchor choices. A public stat card or rounded attack rate alone is insufficient for a sustained-DPS anchor.
- Freeze reviewed calibration results first. Select lower and upper anchors as the minimum and maximum independently reviewed legal optimized DPS in the fixed calibration set (strictly distinct, positive separation). Store actual exact legal reference configurations and independently derived DPS claims for those endpoints in the existing reviewed knowledge schema, with the complete model/scenario scope, review rationale and source lineage. Do not select anchors based on the target inventory or target's exact locked roll. Use the existing monotone 0–100 normalization and S/A/B/C/D thresholds; no hand tuning against holdout. The current source release has no such approved anchors; this step is outstanding.
- Reviewer B independently computes held-out legal optima and applies the frozen anchors/thresholds, without seeing app predictions. Freeze expected labels and provenance before unblinding. Run the reviewed evaluator for the exact same locks and scope. Record abstentions as failures to agree, not exclusions. Report exact-grade count / all frozen eligible cases, within-one-grade count / same denominator, graded coverage, per-family results and raw-DPS discrepancy. Thresholds: >=85% exact, >=95% within one grade. With 24 eligible rows, require >=21 exact and >=23 within one. The original 55/61 definitive-grade requirement and five-second pipeline requirement remain independent gates.
- Any changes after unblinding require a new untouched validation population; do not reuse pilot outcomes as independent validation. No production release or disposal activation implied.

## External corroboration checked December 15, 2026

- https://nukesdragons.com/fallout-76/db/weapons/10-mm — displayed level-45 10mm 77 physical damage, 12 magazine rounds, 43 shots per ten seconds and 18 receiver options, consistent with native direct inputs and the existing manual delay model; listing includes known/learned receiver options. This unpinned public calculator is corroboration only, not proof of exact patch, all co-occurrence, reload or sustained DPS.
- https://github.com/SergeyVorobiev/F76Damage — historical manual inverse delay and 9.1 nominal automatic cadence multiplied by speed, corroborating the previous 10mm hypothesis, but not a current-patch independently reviewed timing interval. Do not extrapolate this historical nominal constant to the Handmade or other weapons without review.
- https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full — historical publisher changes support some receiver/capacity concepts; version-specific changes do not prove current interactions. Do not treat this historical patch as confirmation of 1.7.28.16.

No independent anchor values, labels, agreement results or approval have been generated by this increment. The executable optimizer's own results are deliberately excluded as calibration observations.
- https://nukesdragons.com/fallout-76/db/weapons/handmade-rifle — level-45 factory card reports 84 physical damage, 20 rounds and 40 shots/10s, matching native curve/capacity and inverse .25-second delay. The page lists 56 mods across six slots and mentions four legendary stars. Our 58-root header population includes factory appearance and requires reconciliation; the public list is not proof of co-occurrence or a pinned population. No reload or complete optimized DPS observation was supplied by this source.
