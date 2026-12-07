# Manual GitHub integration (Phase 3 only)

Remote write access remains unavailable (branch creation returned HTTP 403). Nothing was pushed. Base inspected: `main` at `c00db36053767d6b95d1b2fab3d1076888e9addc`. Verify current main before integrating and reconcile any changes rather than overwriting them blindly.

1. Ensure a clean worktree and preserve any local uncommitted changes. Fetch current main and compare against the inspected commit. Create a feature branch:

```bash
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c feature/gear-intelligence-evaluation
```

2. Extract this ZIP into a **temporary folder**, review files, then copy its contents into the root of the existing checkout. This archive has the source files, JSON datasets, generated code, tests and docs at its root. It does not contain `.git`, `node_modules`, or private export rows. Preserve the existing repository history and unrelated files. Do not recreate the repo. If main has changed since the above SHA, merge changes carefully first.

3. Install locked dependencies, regenerate and validate, and run tests:

```bash
npm ci
npm run build
npm test
npm run coverage -- /path/to/private/itemsmod.ini
npm run evaluate -- /path/to/private/itemsmod.ini --archetype full-health-ranged --archetype low-health-ranged --as-of 2026-12-07T20:00:00Z
```

Expected for the original development export: 1,095 rows, 246/246 equipment matches, 541/541 effect matches, 245 REVIEW, 1 PROTECTED, no real scrap candidates. All 64 tests should pass. Actual build here used global TS 5.8.3 because locked 5.9.3 could not be downloaded. Confirm using `npm ci` in your environment.

4. Check privacy and generated changes:

```bash
git status --short
git diff --stat
git diff --check
git ls-files -- preview.json vault-analyst-preview.json itemsmod.ini
```

The last command should produce nothing for the inspected main. If these previously tracked preview paths have been reintroduced, remove from tracking with `git rm --cached --ignore-unmatch preview.json vault-analyst-preview.json itemsmod.ini`; preserve local private copies as needed. Never rewrite history without approval. Do not commit personalized profiles, exports or preview results. Aggregate reports contain only counts, but review them before sharing.

5. Stage intended files explicitly and inspect staged changes:

```bash
git add .gitignore package.json package-lock.json importer.ts matching.ts knowledge.ts generate-data.mjs catalog.ts gear-data.ts compatibility.ts builds.ts ratings.ts assessments.ts rules.ts evaluation.ts recommendations.ts validate-data.mjs evaluate.mjs coverage.mjs evaluation.test.mjs data/ dist/ README.md DEVELOPMENT-REPORT.md SOURCE-VERIFICATION.md INTEGRATE.md coverage-report.json evaluation-report.json
git diff --cached --stat
git diff --cached --check
git commit -m "feat: implement provisional Phase 3 gear intelligence and evaluation"
git push -u origin feature/gear-intelligence-evaluation
```

Open a pull request against main via GitHub. Review before merging. The original 15 tests should remain unchanged. No automatic merge, no Phase 4, no live game integration.
