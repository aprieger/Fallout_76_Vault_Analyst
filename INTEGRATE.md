# Integrating Phase 5 on Windows

Baseline: main commit `24171dc1989cd36fbc34faf42baa816a808e9b1b`. Do not overwrite local uncommitted work. Use a clean clone or feature branch, and inspect the diff. No private files should be staged.

If the feature branch is available remotely, use:

```powershell
Set-Location C:\Users\Aaron\Projects\Fallout_76_Vault_Analyst
git status --short
git fetch origin
git switch --track origin/feature/community-platform
```

If integrating the ZIP manually, use the following instead, after verifying the clean working tree and baseline:

```powershell
Set-Location C:\Users\Aaron\Projects\Fallout_76_Vault_Analyst
git status --short
git switch main
git pull --ff-only
git switch -c feature/community-platform
$stage = Join-Path $env:TEMP ('vault-phase5-' + [guid]::NewGuid())
Expand-Archive "$HOME\Downloads\Vault_Analyst_Phase5_v0.5.0.zip" -DestinationPath $stage
robocopy (Join-Path $stage 'Vault_Analyst_Phase5_v0.5.0') (Get-Location).Path /E
if ($LASTEXITCODE -ge 8) { throw 'Copy failed' }
git status --short
git diff --stat
```

Adjust archive path if necessary. Robocopy `/E` overlays files, never mirrors/deletes private files. If local branch already exists, inspect and switch to it instead of recreating it. If main has advanced, reconcile before overlaying. Then validate:

```powershell
npm ci
npm run build
npm test
$export = 'C:\private\itemsmod.ini' # replace with actual local path
npm run coverage -- $export
npm run evaluate -- $export --archetype full-health-ranged --archetype low-health-ranged
node validate-optimization.mjs $export
node validate-community.mjs
New-Item -ItemType Directory -Force private | Out-Null
npm run optimize -- $export private/workflow.private.json report
npm run community -- private/community.private.json batch data/community-source-seed.json
npm run community -- private/community.private.json coverage 2026-12-07
node compare-community.mjs $export private/community.private.json 2026-12-07T20:00:00Z
```

Run batch once per new store. Inspect `git status --short`, `git diff`, and `git diff --cached`; stage only reviewed files from CHANGED-FILES.md. Never stage inventory, profiles, stores, credentials, or private reports. If manually integrating, commit and push your feature branch then open a pull request against main (no automatic merge). CI runs Linux and Windows. See PHASE5.md for schema, limits and usage; PHASE4.md for optimization operations.

## Phase 6 integration

Extract the release into a separate folder first and follow [PHASE6.md](PHASE6.md). To integrate with Git, verify main is at the documented baseline, create `feature/graphical-application`, copy the changed files from the release (not private state), review `git diff`, run the build/tests and manual acceptance, then commit and push the feature branch and open a PR. Do not automatically merge. Preserve existing local private data.
