# Phase 7.3.2 — Weapon evidence acquisition and observational evaluation

Partial delivery, based on previously delivered Phase 7.3.1 ZIP. No remote mutation. The existing active knowledge release remains unchanged and production grading remains disabled.

## Actual data and evaluation
`npm run weapon:observe -- FILE` extracts canonical-group displayed damage, rate, capacity, AP, range and accuracy ranges. It extracts numerical advertised effect parameters using exact identity-specific patterns, separates contextual displayed current values from advertised maximums, and abstains on unrecognized or malformed observations. It also calculates conditional advertised bonuses for six effect identities in two explicitly hypothetical scenarios. These are not combat DPS or grades. Last Shot expected advertised final-round bonus is probability times bonus, not the average across a magazine. No effect values are reapplied to displayed damage. No cross-weapon rankings or disposal actions.

The supplied inventory yielded 61 weapons, 27 canonical/level/mode groups, 44 legendary effect identities, 42 with numeric parameters (148/150 occurrences). Feral's and Glowing remain qualitative. Six effect identities support the narrow advertised conditional examples (29 occurrences). All 61 production evaluations remain REVIEW and zero have definitive grades. The observation report is aggregate and excludes raw descriptions, character names and instance IDs; it still contains inventory-specific aggregate display statistics and should be treated as private if shared publicly. Export patch attribution remains unknown; observed local executable version is not the same as the export patch.

## External research
`data/weapon-evidence-candidates.json` records 11 concrete source observations, explicitly pending or historical. Bethesda's December 1 notes establish a Bloodied health floor at 20%, Rapid charge-time support, and split-damage correction. Older Two Shot documentation differs from actual export wording. Older Railway Rifle capacity differs from observed display. Do not copy old damage calculations or promote current values without scoped evidence. The December 10 Steam build record lists a changed master file, so continuity cannot be presumed. No source is counted as independent just because it republishes a game card or publisher note.

## Validation
Build and 290 automated tests passed in Linux using available global TypeScript. Ten new tests cover identity-specific parsing, condition thresholds, expectation calculation, unknowns, privacy and deterministic grouping. Native Windows validation for this increment remains outstanding. No real benchmark calibration or verified mechanical model has been established. Full scoring integration is still synthetic-only; a production adapter must be implemented and validated before grade activation. Existing policy and protection gates unchanged.

## Data needed to finish the first real grade
Prefer a small, version-attributed structured extraction of local game records (WEAP, OMOD, relevant curves and keywords), not a full game archive. Static record data still requires controlled verification and independent review. Candidate extraction tools are linked in the dataset; no third-party executable was run or audited. For a first reference configuration, obtain exact installed mods, clean damage channels, capacity, attack/reload/charge timings, AP, target/conditions and effect scope; compare repeatable measured results to the model. Establish reviewed benchmark references and criterion graph before activation. The actual inventory export cannot identify installed modifications. No game modifications, memory access, or fabricated data used. No Phase 7.4 work.

## Run
`npm ci`, `npm run build`, `npm test`, `npm run weapon:observe -- "C:\\private\\itemsmod.ini"`. Incremental patch applies to delivered Phase 7.3.1. Reports in `reports/phase7.3.2/`.
