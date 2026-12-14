# Phase 7.3 — task-based completion (December 14, 2026)

No new phase number. Continue in the existing Phase 7.3. User directs sustained damage as initial MVP criterion and future toggles for burst, AP efficiency, handling, utility and playstyles. Ordinary mods can be changed; recommended product semantics are optimized potential with locked legendary slots, exact item identity, level, intrinsic restrictions and legal ordinary mods. This is a proposed primary grading contract, not a claim that the current installed equipment has been measured or that the original exact-configuration acceptance gate has been revised. Keep factory base, optimized potential, and optional current configuration outputs separate. Track optimized-potential coverage separately on the original 61 rows; do not retrospectively count any optimized reference as a definitive exact-installed grade. No Phase 7.4.

## Active task: first complete sustained-DPS theoretical grade

Single criterion weight 1.0. Initial reference scenario: stationary sustained firing, perfect hits, nominal unmitigated single projectile damage, no crits, player buffs or AP limitation; `N/r` cycle convention. This is a declared theoretical scenario, not a runtime measurement. Other scenarios require explicit target and player state, activation and cadence assumptions. Default templates are comparison baselines, not missing-owned-mod substitutes. For potential, enumerate legal full ordinary-mod combinations, preserve fixed legendary roll, and calculate the best objective. A partial enumeration may report best evaluated candidate only, never claim exhaustive optimum. A best feasible value is a lower bound only if feasibility is established; static attachments alone do not establish that. Never compare different patches without explicit revalidation. Approval of objective is not approval of mechanical facts or benchmarks.

`npm run weapon:potential -- CACHE` now runs an actual pinned native 10mm two-receiver × two-magazine comparison with either no legendary or isolated Quad; all other ordinary mods held at factory defaults. Trace checked native target and root attach slots, equal receiver child slot lists, unconditional includes, recognized relevant properties. Standard vs Fast Trigger uses the native attack delay MUL+ADD -0.25 with zero additive term. Standard vs Reload magazine uses native reload speed MUL+ADD +0.20 (float32). The timing convention reload animation / reload-speed multiplier is explicit and awaits independent review. Existing TypeScript cycle and modifier arithmetic reused. Native curve damage 77, L45, 12/48 capacity, delay 0.2300000042 s, reload 1.966676712 s. No duplicate applying Quad or replacing current installed stats.

| Receiver / magazine | Nonlegendary DPS | Isolated Quad DPS |
|---|---:|---:|
| Default / default | 195.4862 | 284.1617 |
| Default / reload | 210.0526 | 291.5080 |
| Fast trigger / default | 228.9012 | 360.7023 |
| Fast trigger / reload | 249.1307 | 372.6221 |

Best of these four: +27.44% and +31.13% vs corresponding defaults. No complete legal enumeration, runtime equivalence, approved benchmark, grade, confidence or recommendation. Remaining first-grade dependencies: confirm scoped timing interpretation and exact legality, define independently reviewed external reference population and DPS benchmark anchors (not min/max of two arbitrary alternatives), publish supported scoped claims through existing validator. Actual potential grade 0/61, exact owned grade 0/61, provisional 0/61, reviewed reference grade 0. 41 candidates still pending; no new ones. Eight calculations (two rolls × four choices), not eight grades.

## Targeted extraction (first dependency batch)

Ten verified linked record identities are listed in `reports/phase7-tasks/targeted-request.json`. Missing from seven pinned snapshot types: GLOB 006BE8E3 (Executioners), 006C20BB (Last Shot), 006C1FA5 (Ghosts); SPEL 0083FE77 (Ferals), 00527F89 (Vampires), 00609E53 (Ghosts), 0083FE75 (Glowing); AMMO 001CF27D (Auto Grenade Launcher), 000CABA3 (Missile Launcher and Bunker Buster), 000FD11C (Broadsider). Global comparisons are not literal floats; spell links come from PERK function Select Spell with EPFT=5/EPFD. Launchers' linked AMMO fields precede PROJ and EXPL traversal; downstream FormIDs cannot be guessed from absent records. COBJ reverse lookup by created object and further links remain to be investigated, not a reason for bulk extraction.

`extract-targeted` accepts exact typed IDs, validates selection, scans master headers while retaining only matching records, validates hash before/after, reports missing typed IDs and optional expected master hash mismatch, no overwrite. Keep raw target records local/private; share only requested narrow evidence privately, never full master or cache. Run in Windows from repository root with game closed:

```powershell
& .\tools\game-data\extract-targets.ps1 -Game 'D:\Games\Steam\steamapps\common\Fallout76'
```

Use actual install path. If script execution is restricted, use direct Python command in chat or README. Actual executable ProductVersion and master hash captured; if updated, keep separate and inspect identities/hash before combining. Do not label an old snapshot current. No automatic production activation.

## Original execution checklist, current status

- [ ] Complete first theoretical grade: actual sustained-DPS comparison improved; legality, timing interpretation and approved benchmark still open.
- [ ] Resolve/publish existing supported claims (28/41 checked; 0 approved).
- [ ] Complete supported pistol and rifle mechanical models.
- [x] Decide whether current installed mods are necessary for potential grading: no; recommended best legal ordinary mods; current-config grade remains separate.
- [ ] Identify/extract indispensable missing records: first ten identified, tool implemented, local extraction pending.
- [ ] Complete legendary damage and stacking calculations.
- [ ] Complete all supported reference models.
- [ ] Evaluate legal potential combinations and uncertainty/invariance; no unproved global optimum.
- [ ] Generate actual definitive grades; retain historical exact-config count and report potential separately; 55/61 gate not changed by this delivery.
- [ ] Independent grading calibration.
- [ ] Final Windows and safety acceptance: 7.3.9 locked baseline Windows passed 331 Node + 36 Python (user supplied); representative timing and new increment Windows tests outstanding.
- [ ] Final Phase 7.3 release and integration.

## Verification

New local build and semantic validation passed, 334 Node + 38 Python = 372 tests pass, original fixed-cohort `weapon:grade` output byte-identical to 7.3.9. Actual native comparison regenerated from same pinned cache. Linux Node22.16.0/TS5.8.3, not locked Windows TS5.9.3; no access to real game master for testing target scan beyond synthetic tests. PowerShell script not executed here. Existing source/patch publication and safety gates preserved; no state or GitHub writes. ZIP excludes private assets, original export and native cache. Preserve source hashes and previous reports. Next: acquire ten exact targets; resolve scoped legality/timing and benchmark, then first real reviewed sustained grade. No new phase number.
