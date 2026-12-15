# Phase 7.3.1 — Research and configuration increment

Status: partial engineering increment, not acceptance or production scoring approval. Based on delivered Phase 7.3 ZIP (not a new GitHub checkout). No remote mutation.

## Prior Windows evidence
User reported on December 12, 2026: local Steam executable FileVersion and ProductVersion 1.7.28.16; Node v25.5.0; npm ci successful, zero reported vulnerabilities; build and semantic validation successful; 270/270 tests passing in 4182.5569 ms; both coverage commands successful. Prior Windows coverage matched 61 weapons and 150 effects, 635 gaps (324 critical), zero grades. This is evidence for prior preview only, not new increment. No private paths or identities distributed.

## Changes
- Record locally observed version and independent ZFE changelog corroboration in unpublished research. Active 7.2 manifest unchanged. Exact publisher version approval remains missing; no assumption of mechanic continuity.
- Recognize literal `$SingleFire` as `single-fire`, not semi-automatic. Conflicting or unknown labels remain unknown. No change to legacy build preference logic; no claim of mechanical timing or verified configuration.
- Add `--worklist` to weapon coverage CLI, grouping scoped gaps by subject/property and deduplicating affected weapons, ranking combat-related work first. Counts are not grade unlock predictions. Action-only gaps remain visible. Aggregate card presence, canonical equipment/effect frequencies and mode counts only; no raw values, names, instance IDs or character data.
- Add unpublished source leads and research targets for all 44 observed effects and 27 weapons. These are research questions, not verified claims or a complete literature review. Prioritize exact current references, damage stage, timing, compatibility and independent tests. No ratings or anchors invented.

## Measurements
61/61 weapons and 150/150 effects still matched; zero approved grades; 61 REVIEW. 25 automatic, 32 single-fire, 2 other (charge), 2 unknown. Fire mode blocker 34 -> 2; total gap scopes 635 -> 621; 324 critical unchanged. 512 combat-related and 109 action-only scopes; 521 grouped tasks. All 61 still have unresolved installed mods, intrinsic mechanics, adjustment state, model and benchmark. 59 unresolved variants. The exporter has no explicit installed-mod list in the supplied weapon rows. AP, damage, capacity and rate card presence does not establish clean base values or units. No production scoring or recommendation changes.

## Verification
Linux Node 22.16.0, global TypeScript 5.8.3: build passed, 280/280 tests passed (10 new). Windows revalidation for this increment outstanding. Prior locked Windows installation successful; no new locked compiler installation attempted locally. No real calibration, production scorer activation, held-out verification or Windows inventory performance measurement. Grade target remains 0/55 required (0/61 observed). Scrap disabled; SELL/SCRIP blocked; Phase 7.4 not started.

## Run
`npm ci`, `npm run build`, `npm test`, then `npm run weapon:coverage -- "C:\\private\\itemsmod.ini" --worklist`. Existing normal and `--gaps` output modes remain available. `--worklist` takes precedence if combined with `--gaps`. Incremental patch applies to delivered Phase 7.3, not original main. Complete ZIP can be used separately. Back up private state and revalidate open checklists.
