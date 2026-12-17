# MI-2 simulation

The opt-in path consumes the pinned MI-1 historical pack. It remains informational only. The existing evaluator, inventory handling, and release policies remain unchanged.

## Operation registry

`src/modifier-registry.ts` provides ordered numeric operations, unit checks, three-state conditions, exact curve lookup and native operand classification. Numeric operations require explicit stages. Ambiguous stages and duplicate source IDs are rejected. Native classification validates decoded operands for the historical direct ranged scope. The existing projector retains responsibility for family-specific arithmetic and scoped native behavior. Classification alone does not establish runtime semantics.

## Candidate simulation

`simulation-candidates.mjs` uses the existing native projector and ordinary configuration search with arithmetic grouping. Each of eight hypotheses is evaluated separately. Search limits and unresolved legality are reported. The grade uses matched hypothesis results and the existing relative score thresholds. Factory mode has no grade. The graph population remains incomplete and no legal optimum is certified.

Legendary preview requires an explicit selection of `pinned-legacy-preview-v1`. This adapter reads the existing two repository evidence files after verifying their SHA-256 digests and checks their historical source identity against the pack. It uses the existing preview interpreter and scenarios. The pack itself contains no Legendary evidence. Unsupported rolls abstain and retain all slots. New effects and named variants require evidence and validation. This temporary adapter should eventually be replaced by a versioned compiler output.

The historical direct model retains existing cadence restrictions, including unsupported Handmade automatic configurations. Candidate search reports a modeled subset and makes no claim of complete gameplay coverage. Scenario assumptions, stacking and timing remain hypotheses. No live patch verification has been performed.

## Windows usage

From the repository root after building, set `$packDir` to the validated MI-1 pack directory.

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
$env:MI2_PACK = $packDir
npm test
npm run simulate:weapon -- --pack "$packDir" --weapon weapon:10mm-pistol --level 45 --mode candidates
npm run simulate:weapon -- --pack "$packDir" --weapon weapon:10mm-pistol --level 45 --mode candidates --scenario conditional --effect-evidence pinned-legacy-preview-v1 --effects '[{"slot":1,"effectId":"effect:w:1:quad"}]'
```

PowerShell versions differ in native JSON argument quoting. If the last command fails to parse, use PowerShell 7 with `$PSNativeCommandArgumentPassing = 'Standard'`. Use `--limit 100` for a bounded search. The environment variable enables the real-pack acceptance test. Unset it after testing.

## Remaining work

Extend the compiler with indexed, provenance-preserving Legendary evidence and additional exact identities. Separate the family registry from the historical projector and migrate native arithmetic into the shared registry with per-operation parity. Model more families only with supporting evidence. Add independent calibration, legality review, matched-population comparisons and a reviewed release process. Keep production eligibility false until separately approved.
