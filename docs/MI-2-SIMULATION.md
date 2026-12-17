# MI-2.1 — historical pack provider and factory adapter

Target: feature/mechanical-intelligence-index, verified HEAD e7f070bb4e0752fa23ddfe37fd0d9ca978e2bd79. Additive source-only patch; not a complete MI-2 release. No changes to existing evaluator, inventory state, release or disposal policy.

The provider accepts exactly the operator-validated MI-1 v1 pack (snapshot, pack and dataset hashes supplied in the MI-2 handoff). It checks the manifest digest using original compact Python JSON bytes with the packId member removed, avoiding Python/JS float serialization differences. The pinned pack ID authenticates content against the supplied trusted digest, not publisher identity. A new historical pack requires explicit review and new pins; arbitrary self-hashed packs are intentionally rejected. No SQLite, Python, game files or extraction cache needed at runtime, aside from the selected compiled pack itself. The pack is not distributed in this delivery.

Canonical pack IDs and native FormIDs are resolved exactly, level 45 only. Native reference equipmentId remains distinct. Returned knowledge is deeply frozen. The factory adapter calls the existing native projectCycle and candidateCycleDps functions, preserving all eight existing hypothesis corners. It does not optimize or grade; Legendary requests abstain with the complete locked roll intact, because MI-1 lacks the requisite effect evidence. The roll input validates slot sequence and ID namespace, not catalog membership. Scenario labels are accepted only for standard/conditional; for the no-effect direct-hit cycle these are identical. No claim of current live mechanics or legal configuration.

## Windows integration

From a clean feature checkout at the stated HEAD:

```powershell
git switch feature/mechanical-intelligence-index
git rev-parse HEAD
git apply --check C:\path\MI-2.1.patch
git apply C:\path\MI-2.1.patch
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
$env:MI2_PACK = 'C:\path\knowledge-cache\packs\0ef6ca55ae3ab0df7883a0296fc8ce0b344e97ded19bf83363445a7449e84613'
node --test tests/mi-knowledge-provider.test.mjs
node simulation-cli.mjs --pack "$env:MI2_PACK" --weapon weapon:10mm-pistol --level 45 --scenario standard
node simulation-cli.mjs --pack "$env:MI2_PACK" --weapon weapon:handmade-rifle --level 45 --scenario standard
```

Check $LASTEXITCODE after each command. No automatic activation. Run with existing compiled dist. The existing npm test script is unchanged, so run the MI-2 test explicitly. The CLI uses direct node invocation rather than a package script to avoid touching existing package configuration.

## Verification and limitations

Linux Node 22.16.0: four standalone tests passed, one real-pack acceptance test skipped. No complete checkout, generated pack, dist or locked dependencies available here. Direct Git transport failed DNS; source inspected through GitHub connector. No actual DPS, real-pack load, legacy parity, Windows build or full regression executed. Previous 411 Node/91 Python baseline and real native MI-1 acceptance are user-reported. Do not count this as passing MI-2 acceptance. The proposed factory adapter is integration-untested. Governance spec located in Library, only relevant scoring excerpt reviewed; separate implementation plan and MI-0/1 report not found in inspected locations. No remote write attempted.

Next increment: execute the real-pack acceptance and compare factory cycles with existing native projector; introduce typed provider contracts and operation registry extracting existing native dispatch (no duplicate formulas); extend compiler with versioned effect dependencies and parity; expose grouped optimizer and matched-hypothesis grades; run complete regression and safety suite. Maintain research-only eligibility and all unresolved native semantics.
