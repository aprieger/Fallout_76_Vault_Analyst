# Changelog

## 0.6.0 — Phase 7.3 repository maintenance (2026-12-15)

- Moved TypeScript implementation into `src/`, root Node tests into `tests/`, permanent native evidence into `evidence/`, and expected-output fixtures into `test-fixtures/`.
- Preserved existing root CLI commands, web layout, exact canonical release bytes and native evidence hashes; moved historical documents to `docs/archive/` and review reproduction utilities to `tools/research/`.
- Excluded generated outputs, build products, cache, private files, dependencies and Git metadata from source distribution. Added source packaging and non-destructive pinned-cache copy helpers.
- Verified locked TypeScript 5.9.3 build, 379 Node and 63 Python tests, exact parity with all three continuation Windows outputs and unchanged original inventory grading. No mechanics or safety change; no definitive grades, no Phase 7.4.

For earlier changes see [historical specifications and reports](docs/archive/README.md) and [ruleset changelog](data/rulesets/CHANGELOG.md).
