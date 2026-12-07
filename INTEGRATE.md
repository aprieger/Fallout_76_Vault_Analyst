# Apply Phase 2 to the existing repository

1. Start with a clean local working tree. Review any changes made since the inspected main branch; do not overwrite your own work. In PowerShell or a terminal:

```sh
git switch main
git pull --ff-only
git switch -c feature/canonical-game-knowledge
```

2. Extract the ZIP directly into the repository root, overwriting the matching existing source files if appropriate. Do not copy your inventory export into tracked paths. The archive includes compiled JS because the existing repository tracks dist. Build regenerates it.

3. Remove generated previews from tracking on the new branch. This does not rewrite history. These commands leave local copies in place, now ignored:

```sh
git rm --cached --ignore-unmatch preview.json vault-analyst-preview.json
git add .gitignore
git diff --cached --stat
git commit -m "Exclude private inventory exports and generated previews"
```

4. Install and test:

```sh
npm ci
npm run build
npm test
npm run coverage -- "path/to/itemsmod.ini"
```

5. Stage only intended implementation files and review before pushing. The aggregate coverage report is optional to commit; omit it if you prefer not to publish even counts. It has no individual rows.

```sh
git add data catalog.ts knowledge.ts matching.ts importer.ts cli.mjs generate-data.mjs coverage.mjs knowledge.test.mjs test.mjs package.json package-lock.json tsconfig.json dist README.md INTEGRATE.md DEVELOPMENT-REPORT.md
git diff --cached --stat
git diff --cached --name-only
git commit -m "Add provisional canonical game knowledge and deterministic matching"
git push -u origin feature/canonical-game-knowledge
```

6. Open a pull request against main. Use DEVELOPMENT-REPORT.md for the PR description; make clear that this is a provisional catalog preview. Do not merge until you review it. If main has changed since assessment, reconcile any differences first.

Security note: the two preview files may remain visible in previous Git commits or forks. A separate, explicitly approved remediation process would be needed for history removal; do not force-push blindly. You may also choose to make the repository private while assessing exposure.
