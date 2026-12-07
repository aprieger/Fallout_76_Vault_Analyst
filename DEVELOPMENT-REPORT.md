# Development report — Vault Analyst v0.2.0 provisional preview

## Delivered

Extended the existing importer with deterministic item and effect matching, including structured status, IDs, candidates, explanations, warnings and configuration aliases. Added versioned JSON seed data (375 equipment records, 170 category-specific legendary records), TypeScript contracts, basic semantic validation, synthetic tests, aggregate coverage script, and private-output ignore rules. Preserved CLI interface, original names, import-scoped IDs, protected/review policy and raw export privacy. No evaluation rules, scores or frontend.

## Local validation

Node 22.16.0, TypeScript 5.8.3: `npm run build` succeeded; `npm test` passed 15/15 tests (4 original cases and 11 new cases). The original baseline was not independently built; package install from registry was unavailable in the isolated environment. The lockfile retained TypeScript 5.9.3; rerun on your machine. Test suite is not exhaustive. The generated catalog compiles and validates semantically; raw untrusted JSON schema hardening is still needed.

## Sample coverage

1,095 records representing 1,679 items. 246 equipment flag candidates representing 246 items. 245 candidate identities (99.59%), 0 ambiguous, 1 unmatched. 539 of 541 legendary description entries identified (99.63%), 0 ambiguous, 2 unmatched. These figures measure provisional deterministic pattern coverage of the supplied sample, NOT independently verified correctness or completeness. All records remain provisional. The unresolved equipment type is Hazmat Suit, which should be modeled as special protective apparel rather than ordinary combat armor. The remaining effect descriptions concern health recovery in water; canonical mapping is unresolved. No individual inventory rows included. See coverage-report.json for category and star breakdown.

## Decisions and gaps

- Kept the existing flat TS build rather than introducing a new database or nested runtime structure. Editable JSON data generates TS at build time.
- Preserved prior stable item IDs where the corresponding seed records remain. New effect IDs are internal, scoped by star and equipment domain. No verified game IDs.
- Used exact aliases, explicit display prefixes and anchored descriptions rather than fuzzy inference. Some patterns are informed by the supplied sample; the coverage result is in-sample and not a held-out evaluation.
- Source dates and licensing are incomplete; official current patch not independently established. Mechanical values and per-item restrictions are not exhaustive; no record is labeled verified for the current patch. Some data is derived from generated family/slot combinations that still require review. Separate verified identity/mechanics evidence would be useful for a production release.
- Unknown renames, ambiguous identities, custom display names, omitted effects, weapon configuration restrictions, item-specific compatibility, armor set bonuses, current unique item restrictions, localized aliases and stable Form/Editor IDs remain research gaps.
- GitHub branch creation failed with 403. No remote files changed and no PR opened; user applies ZIP manually. Both tracked previews remain on main until removal PR merges, and historical copies will remain afterwards.

## Recommended next milestone

Finish source-by-source catalog verification and independent held-out matching tests; introduce explicit compatibility allow/deny/unknown rules and current-patch mechanics versioning. Only then begin deterministic build/equipment evaluation. Keep provisional identities and unknown effects in REVIEW. Never equate an unknown effect with a bad score.
