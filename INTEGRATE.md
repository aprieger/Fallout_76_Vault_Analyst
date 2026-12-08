# Phase 4 manual GitHub integration

GitHub returned 403 on branch creation; no remote changes or PR were made. Use this ZIP as a complete source overlay, not a replacement Git repository. Verify current main against the supplied Phase 3 archive first; reconcile unrelated changes instead of overwriting them.

```bash
git fetch origin
git switch main
git pull --ff-only origin main
git switch -c feature/inventory-optimization
```

Extract the ZIP into a temporary directory. Review CHANGED-FILES.md and copy the listed added/modified files into the existing repository root, preserving `.git` and all private local files. No files need removal. Then run:

```bash
npm ci
npm run build
npm test
npm run coverage -- "path/to/itemsmod.ini"
npm run evaluate -- "path/to/itemsmod.ini" --archetype full-health-ranged --archetype low-health-ranged --as-of 2026-12-07T20:00:00Z
node validate-optimization.mjs "path/to/itemsmod.ini"
```

Expected representative export: 1095 records, 1679 quantities, 246/246 equipment matches, 541/541 effect matches, 245 REVIEW and 1 PROTECTED, zero scrap candidates. 85 tests. Actual environment used installed TypeScript 5.8.3, not locked 5.9.3. Verify using npm ci locally. Use PHASE4.md to exercise CLI with your own private state. Do not force-add private files. Review aggregate reports before sharing.

```bash
git status --short
git diff --stat
git diff --check
git add .gitignore README.md DEVELOPMENT-REPORT.md INTEGRATE.md PHASE4.md CHANGED-FILES.md package.json package-lock.json coverage.mjs evaluate.mjs coverage-report.json evaluation-report.json cleanup-validation-report.json optimization.ts optimize.mjs state-store.mjs synthetic-checklist.ts optimization.test.mjs validate-optimization.mjs dist/optimization.js dist/synthetic-checklist.js
git diff --cached --stat
git diff --cached --check
git commit -m "feat: add Phase 4 advisory inventory optimization workflow"
git push -u origin feature/inventory-optimization
```

Create a PR targeting main after reviewing tests and staged changes. Do not merge automatically. If generated artifacts differ under locked TypeScript, review and stage only expected changes. No private inventory or state in archive. No Phase 5 work.
