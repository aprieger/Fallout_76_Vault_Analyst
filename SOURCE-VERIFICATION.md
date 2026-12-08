# Phase 3 source and verification report

Research/review date: 2026-12-07. Target live release: **1.7.28.12** (World Pets, 2026-12-01). The supplied inventory does not identify its patch. `data/sources.json` records links, retrieval/revision dates, authority, methodology, recency, reuse and source-specific caveats. `data/metadata.json` pins the target version; all records have independent identity and mechanics stamps. Partial facts are intentionally not full certification. This is targeted patch research, not an exhaustive audit of game files or in-game measurements.

## Official patch evidence

| Source | Specific supported findings and handling |
|---|---|
| [World Pets release notes, December 1](https://bethesda.net/en-US/news/fallout-76-world-pets-release-notes) | Version 1.7.28.12; Bloodied maximum at 20% HP (not maximum magnitude); Rapid charging-time effect; four elemental second-star weapon mods described with corresponding 30% bonus and broad eligibility; Icemen's 50% against frozen targets and broad eligibility; Stabilizer's intended 40% reduction; elemental armor proc change to 30%; Hellcat set bonus 5% with an additional 5% for each teammate wearing PA. Stored as partial mechanics only. Unique item confirmation option is not treated as permission to scrap. |
| [October 20 release notes](https://fallout.bethesda.net/en-US/news/fallout-76-update-notes-october-20) | Intermediate patch 1.7.27.11; historical context, not a current-mechanics guarantee. |
| [The Slasher, September 15](https://fallout.bethesda.net/en-US/news/fallout-76-the-slasher-release-notes) | Version 1.7.26.13. Unyielding breakpoints 20/40/60; unique equipment mod changes. Historical observations only; actual present restrictions remain unresolved. |
| [Infestations, June 2](https://fallout.bethesda.net/en-US/news/fallout-76-infestations-release-notes) | Version 1.7.25.13; Diver's changed to +3 HP per second in water. The two previously unmatched exported third-star descriptions now map to the existing canonical Diver's ID using an anchored wording variant. This verifies historical wording/mechanic context, not current-patch eligibility or complete behavior. |
| [The Backwoods release notes](https://fallout.bethesda.net/en-US/news/fallout-76-the-backwoods-release-notes) | Earlier protective/body suit context; no current protective resistance values asserted. |

New weapon variants of Toxic, Burning and Frozen were noted by the current publisher update; this release deliberately does not guess the exact star or pattern, or reuse armor records as weapon identities. Full special mechanic interactions and max stack calculations not certified. No current patch fact overrides unresolved restrictions.

## Catalog references and community-source assessment

- Fallout Wiki equipment, armor, named items and body suits: community-edited identity/alias leads, not authoritative current mechanics. Page-level access was limited during research, and revision dates for inherited references are not established. [Fandom licensing overview](https://www.fandom.com/licensing) describes general licensing, subject to page-specific exceptions. We retain concise original factual records and links rather than copying guide prose. Hazmat Suit is protective apparel based on body suit classification; numerical resistance and eligibility remain provisional. Garb of Mysteries preserves its old canonical ID but is treated as protective apparel.
- [Nuka Knights legendary mod guide](https://nukaknights.com/articles/legendary-mods-all-descriptions-and-usages.html): community reference, update listed June 24, 2026, pre-target patch. [Imprint](https://nukaknights.com/impressum.html) indicates reuse constraints; no permission assumed. Useful research lead, not an approved tier dataset.
- [Ghoul Earth legendary mods guide](https://www.ghoul-earth.com/guides/legendary-mods-complete-guide/): community guide claiming data extraction and testing, reviewed November 22 content/references. It predates the December target and conflicts with some historical/reference values, including Bloodied. Reuse terms not established. No copied rankings or assumed authority.
- Source-specific community build and ranking leads in `data/sources.json` were added for future Phase 3 review. They are not approved ratings and no claim of independent consensus is made.

## Approval rules for future Phase 3 data

1. Record a stable ID, actual source and version/date. Separate a canonical identity observation from a gameplay-mechanic observation. `verified` + `partial` supports only the specific stated fact. `verified` + `complete` requires full relevant scope, explicit restrictions and documented evidence. Never promote an old Phase 2 parameter simply because it parses.
2. For compatibility, require direct category/slot or item-specific evidence and specify the exact scope. Conflicting current rules resolve to unknown; named/special gear requires a separate specific rule. Preserve legacy or unrecognized descriptions without claiming present eligibility.
3. For community ratings, capture category/build scope, source date, review date, target game version, source-specific tier, concise original rationale, reviewer and moderation state, confidence, ruleset version. Approved ratings require reviewed reuse status. Numeric scores require a documented comparable 0–100 methodology and an explicit ruleset allowlist. A tier never implies a numeric score. Independent sources can disagree; expose that conflict.
4. For numeric combat/trade/collection/utility assessments, document exact canonical item, effect roll, level, broad configuration, ruleset, scope assumptions, current game patch, verified source, confidence and approved methodology. Extend scope model if relevant weapon mods, perks, target, game mode, condition or market differ. Test that missing evidence remains null; no real approved assessment exists yet.
5. Increment individual data revisions and create a new pinned ruleset when evidence or policy changes. Preserve prior datasets for reproducible historical re-evaluation. Run build validation and regression tests. Do not publish private inventory rows.

No whole third-party guide or tier list was scraped or copied into this release. No real-world source approval for a production rating is claimed. Synthetic fixtures use obviously artificial IDs and values, not source endorsements. Source reviews are engineering provenance notes, not legal opinions or definitive licensing certifications.

## Phase 5 source review

Reviewed 2026-12-07: Bethesda Game Studios, *Fallout 76: World Pets Release Notes*, published 2026-12-01, https://fallout.bethesda.net/en-US/news/fallout-76-world-pets-release-notes . Official patch identifier 1.7.28.12 matches the baseline. `data/community-source-seed.json` records primary authority, publication/review dates, patch, methodology limitations, relevance, confidence for the source identity/version, and facts-and-links-only reuse (no redistribution license asserted). No independent gameplay testing or community rating source was established. No new mechanics, item compatibility, numeric assessments, ratings or trade transactions are claimed. Source acceptance is not acceptance of every possible mechanical inference.

## Phase 6

No canonical mechanics or evidence changes were made. Existing target version 1.7.28.12 is retained, not inferred from the import. Current-patch verification remains incomplete.
