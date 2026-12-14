# Phase 7.3.9 — Inventory grading integration (partial)

**Status:** implemented and tested local integration, actual snapshot metric bands and owned field comparisons. Full owned grades and the first independently reviewed full theoretical grade remain blocked; acceptance NOT passed. Date 2026-12-14. App 0.6.0. No Phase 7.4. Baseline supplied Phase 7.3.8 ZIP SHA-256 `f9c5d77b70e13a630baf9d8e296da5e8d8d5284d33848963db93a51422c78065`, reconstructed local tree `7d7647fc4f7687d97378e9007485b1d321498e08`; remote not changed or verified.

## Delivered functionality

- `weapon-evaluation.ts`: exact owned-reference match and `evaluateOwned`. An owned configuration must be independently resolved by the trusted resolver: exact canonical equipment, level, variant, installed mod sequence, intrinsic IDs and all effect slots; nonempty fingerprint, no unresolved configuration flags, known fire mode, unique reference match and matching evaluation patch. Existing reviewed reference plan, claim projection, legality, model and benchmark checks remain in force. Unknown mods never map to defaults. No new caller-supplied grade or confidence override.
- `evaluation.ts`: opt-in `EvaluationKnowledge.reviewedWeapons` (bundle, exact plan, as-of). Uses the existing validated reviewed scorer and internal resolver; only supported grade/range may enter V2 configuration assessment; no change to legacy combat, build, action policy or recommendation. The ordinary production path still has scoring disabled. No current imported configuration can pass the exact bridge because the 3.02 export does not resolve installed mods or intrinsic mechanics. Positive bridge exercise is explicitly synthetic; real pending-bundle tests verify abstention and protection parity. Optional bundle is included in snapshot input/knowledge hashes by the existing canonical snapshot hashing. No state migration or public UI activation.
- `scoring.ts`: shared pure `linearPosition` arithmetic, keeping `normalizeMetric`'s verified-benchmark gate; division before multiplication avoids avoidable overflow. Existing grade thresholds reused for descriptive metric bands, without publishing benchmarks or changing confidence.
- `weapon-inventory-grading.ts` / `weapon-inventory-grading.mjs`: read-only original-cohort command uses exact export hash, existing importer, existing evaluator, base and effect cohort verification and actual native decoder results. Separately returns reference-only metric bands, display-only capacity bands, exact-level display/native comparisons and isolated legendary field comparisons. Native fields never overwrite or receive modifiers on observed values. No grade or policy inferred from a match or mismatch. Default output is aggregate; optional `--private-detail` emits grouped per-roll findings (private, do not publish). No raw export or player identifiers in delivered reports.
- `tools/game-data/reference_inventory.py`: load and verify the existing seven snapshots and curve archive once, then reuse all three existing decoders. Standalone decoder behavior retained. No new acquisition or mandatory gameplay validation.

## Actual fixed-cohort results

| Metric | Before 7.3.9 | After 7.3.9 |
|---|---:|---:|
| Original owned records | 61 | 61 |
| Equipment/effect matching | 61/61; 150/150 | unchanged |
| Exact installed mod resolution | 0/61 | 0/61 |
| Reviewed full reference grades | 0 | 0 |
| Definitive owned configuration grades | 0/61 | 0/61 |
| Provisional owned configuration ranges | 0/61 | 0/61 |
| Verified legal compatibility | 0/150 | 0/150 |
| Descriptive native reference metric bands | 0 | 24 (six references x four metrics) |
| Display-only capacity bands | 0 | 3 (2 S, 1 D; NOT full grades) |
| Owned rows with direct native field comparison | not previously integrated | 59/61 |
| Capacity / AP / nominal attack damage comparisons | not previously integrated | 58 / 59 / 3 |
| Isolated legendary projections linked to actual cohort | 38 native occurrence projections | 38, of which 8 have direct displayed-field comparison |
| Fourth-star complete contributions | 0/2 | 0/2; both native curves retained |

### Native theoretical metric bands (not reviewed combat grades)

Each metric is normalized independently using actual lowest and highest values of the six previously selected external, highest-eligible-level standard pistol templates (not the owned inventory). Higher value is the direction of the metric only. `100*(x-min)/(max-min)` with existing S/A/B/C/D thresholds. No composite weights, calibrated role benchmark, gameplay equivalence, independent review, legality or full grade asserted. Degenerate or incomplete peer set abstains. Quad is not included in peer anchors. All levels 45–50; not exhaustive pistol population. A low capacity band does not imply poor damage or a disposal candidate. The three owned pistol capacity bands compare the exported count as-is to the reference capacity endpoints; no display damage or AP value is normalized as clean native input. These are not `GradeAssessment` results.

| Native template | Nominal damage / band | Capacity / band | Nominal damage per magazine / band | Nominal damage per AP / band |
|---|---:|---:|---:|---:|
| 10mm Pistol | 77 / D | 12 / S | 924 / D | 5.1333 / D |
| Pipe Pistol | 66 / D | 12 / S | 792 / D | 5.6410 / D |
| .44 Pistol | 161 / B | 6 / D | 966 / D | 8.9444 / C |
| Western Revolver | 194 / A | 6 / D | 1164 / B | 8.8182 / C |
| Pipe Revolver | 171 / B | 6 / D | 1026 / C | 11.875 / S |
| Single Action Revolver | 218 / S | 6 / D | 1308 / S | 7.5694 / D |

See `reports/phase7.3.9/inventory-grading.json` for exact inputs, endpoints, normalized positions, counts and blockers. All reference comparisons are snapshot 1.7.28.16 scope, not publisher-confirmed live patch. Actual original cohort grading coverage remains zero. Neither these metric bands nor prior field projections meet the complete criterion graph/approved benchmark gate. No fake confidence values, inferred installed mods or grade inflation.

## Claim review and blockers

Existing candidate remains 41 pending: 21 exact numerical reproductions and 7 additional parameter corroborations from earlier increments, 13 unresolved, 0 approved, 0 new. Active release `7.2-knowledge.1` unchanged (20 pending, 0 approved); active/candidate validation byte-identical. The current-patch, permitted source review, exact scope, complete role model, independent reference legality and benchmark requirements are still unresolved. This implementation does not waive them to publish claims; gameplay is optional and no gameplay blocker is newly imposed. Missing owned installed modifications and intrinsic mechanics affect all 61; adjustment state unknown, variants unresolved for 59, observed fire mode unresolved for two. Launcher payload, typed damage, special timing, conditions and legendary stacking remain unresolved. First reviewed theoretical full grade and ≥55/61 definitive acceptance NOT achieved. No holdout agreement claim. The next genuinely material evidence need for owned configuration is exact installed OMOD/variant/intrinsic information or a proof of invariance over legal possibilities; the existing export cannot supply this. The native cache can still support limited snapshot calculations without that information. Do not create another preparatory phase or count descriptive bands as definitive grades.

## Verification

Linux Node 22.16.0, TypeScript 5.8.3 (global), Python 3.13.5. `npm ci --offline` failed ENOTCACHED for locked TS5.9.3; lock unchanged. Build + pinned semantic validation passed. 331 Node tests and 36 Python tests passed (367 total; 8 new Node tests, no failures). Fixed-time weapon coverage and full legacy aggregate outputs byte-identical to 7.3.8 (245 REVIEW, 1 PROTECTED across equipment; 0 scrap). Active and candidate status byte-identical. Base/effect native outputs structurally equal prior evidence; combined pistol output equals current standalone and numerical outputs equal 7.3.6 (historical blocker wording differs). Actual combined cohort command completed in 3.23 seconds wall clock Linux, one measured cold invocation; not a native Windows acceptance or repeated benchmark. Original export hash unchanged. No remote changes, no private state touched, no policy changes; SCRAP disabled and SELL/SCRIP shadow-only. Windows locked acceptance still required. Logs in `reports/phase7.3.9/`.

## Windows usage

Retain your original `knowledge-cache` and original 3.02 `itemsmod.ini` outside Git. Extract into a fresh source directory and copy/link the private cache only locally. From repository root:

```powershell
npm ci
npm run build
npm test
py -3 -m unittest discover -s tools/game-data -v
npm run weapon:grade -- ".\knowledge-cache" "C:\private\itemsmod.ini"
```

For explicitly private grouped results only:

```powershell
npm run weapon:grade -- ".\knowledge-cache" "C:\private\itemsmod.ini" --private-detail
```

This command only accepts the exact pinned original export, does not write state, and emits aggregate results unless private detail requested. Existing weapon:coverage/base/effects/reference commands still work. No Phase 7.4.
