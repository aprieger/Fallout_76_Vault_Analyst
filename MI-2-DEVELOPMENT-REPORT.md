# MI-2 development report

## Increment 2

Baseline was feature branch commit c35caf50cff70ade6b618dbe5596522849dc4472. Source files were retrieved through GitHub and checked against Git blob hashes. Changes are delivered as a patch against that commit.

Added a typed operation registry, native operand inspection, explicit legacy Legendary preview selection, bounded ordinary candidate search, matched hypothesis scoring, and calculation traces. The CLI and normal test command include the new path. Existing production evaluation remains unchanged.

## Verification

Linux Node 24 and Python 3.12 were used. The baseline passed 411 Node and 91 Python tests. The new build passed. Node passed 426 tests with one real-pack test skipped, and Python passed 91 tests. Real-pack acceptance requires a local MI2_PACK and was skipped here. Historical graph fixtures were used for pilot parity. The Quad/Last Shot candidate preview also matched the existing optimizer in both scenarios.

- Factory 10mm: 195.4861833176615 DPS.
- Factory Handmade: 226.21160596082447 DPS.
- Candidate maxima and modeled population counts compared against the existing native optimizer for both pilots.

## Decisions and limitations

The effect adapter explicitly selects pinned historical repository evidence. The pack has no compiled Legendary evidence. The registry validates native operands while the historical projector still owns family arithmetic. Candidate legality remains unresolved. Factory results have no grade. Candidate grades are provisional and restricted to modeled comparisons. No production activation, inventory changes or disposal permissions were introduced.

The next increment should compile versioned effect evidence from the index, generalize the family projector and migrate arithmetic into the registry with independent parity checks. Real-pack Windows validation remains outstanding.
