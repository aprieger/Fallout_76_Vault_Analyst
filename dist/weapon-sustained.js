/** Pinned, nonproduction sustained-DPS preview. Existing reviewed scoring gates
 * remain authoritative; this local benchmark deliberately has a narrower scope. */
import { compareTenMm } from './weapon-reference.js';
import { candidateCycleDps } from './weapon-models.js';
import { applyNumericOperation } from './mechanics.js';
import { gradeFor, linearPosition, scoreCriteria } from './scoring.js';
import { assertSafeJson, finite, requireValid } from './foundation-validation.js';
import { resolveConfiguration } from './configuration.js';
const hex = (v) => typeof v === 'string' && /^[0-9A-F]{8}$/.test(v);
const sha = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const method = '10mm-sustained-reference-ceiling-v1';
const context = '10mm-level45-unmitigated-no-critical';
export function evaluateSustained(e) {
    assertSafeJson(e);
    requireValid(e.schemaVersion === 1 && sha(e.weaponRecordHash), 'Invalid sustained evidence');
    const base = compareTenMm(e.reference);
    // These exact root sets are fixed to the already pinned snapshot, rather than
    // accepting a caller-selected subset and calling its maximum the search result.
    const roots = { receiver: '00148333,001F660C,001F660D,001F660E,001F660F,001F6612,001F6614,001F6615,001F6617,001F6618,001F661B,001F661D,003C3457,0045FC86,00470A07,00470A08,0052443E,0052443F,00524440', magazine: '0005E9DB,0005EA48,0005EA58,0005EAD4,0005EAE6,0005EAFA,0005ECC2,0045CBC4' };
    const choices = (key) => {
        const list = e.candidates[key];
        const property = key === 'receiver' ? 4 : 76;
        requireValid(Array.isArray(list) && list.map(x => x.root).join(',') === roots[key] && list.every(c => hex(c.root) && sha(c.rootHash) && c.slot === (key === 'receiver' ? '00024004' : '0005D4D7') && typeof c.editorId === 'string' && c.editorId.length > 0), 'Incorrect native root population');
        return list.filter(c => {
            if (c.blocker !== null) {
                requireValid(typeof c.blocker === 'string' && c.blocker.length > 0 && c.operations === undefined && c.recordHashes === undefined, 'Invalid blocked root');
                return false;
            }
            requireValid(Array.isArray(c.operations) && c.operations.length <= 1 && c.recordHashes !== undefined && c.recordHashes[c.root] === c.rootHash && Object.entries(c.recordHashes).every(([id, h]) => hex(id) && sha(h)) && c.operations.every(o => o.property === property && finite(o.parameter) && o.parameter > -1 && sha(c.recordHashes[o.record])), 'Invalid supported root');
            return true;
        });
    };
    const receivers = choices('receiver'), magazines = choices('magazine');
    const corroboration = e.templateEvidence.find(t => !t.default && t.fieldIndex === 55 && t.keywords.join(',') === '006F458C' && t.roots.includes('00148333') && t.roots.includes('0005EAFA'));
    requireValid(e.templateEvidence.length === 2 && corroboration && e.templateEvidence.some(t => t.default && t.fieldIndex === 26 && t.roots.includes('001F660E') && t.roots.includes('0005EAE6')), 'Missing native timing-root co-occurrence');
    requireValid(receivers.length > 0 && magazines.length > 0, 'Empty supported choices');
    const assumptions = ['Pinned 1.7.28.16 ESM and curve archive; archive override/runtime equivalence unverified.', 'Ideal stationary target: zero resistance, hit probability 1, no critical hits, no buffs/perks, no AP limit, no damage falloff, no startup, no conditional legendary activation included. Not a representative encounter or live patch grade.', 'N/r magazine-cycle timing; attack delay scaled by native multiplier, reload duration divided by native reload speed multiplier. Both are theoretical timing interpretations.', 'All other ordinary modifications held at factory defaults; native target/slot checks and loadout co-occurrence do not prove full crafting legality.'];
    // The upper anchor is a physical reference, not the observed inventory best or
    // the max magazine-cycle value. It is fixed to the fastest supported *base*
    // cadence at the pinned level with reload downtime removed. This benchmarks
    // local sustained output, not relative strength of different weapon types.
    const ceiling = Math.max(...receivers.map(r => e.reference.damageCurvePoint / applyNumericOperation(e.reference.attackDelaySeconds, 'multiply', 1 + (r.operations[0]?.parameter ?? 0))));
    const benchmark = { methodologyId: method, contextId: context, lower: 0, upper: ceiling, unit: 'damage_per_second', status: 'candidate-unreviewed', population: receivers.map(r => r.root), rationale: 'Zero damage is the physical lower anchor. The upper anchor is nominal no-reload DPS at the fastest supported nonlegendary receiver cadence in the pinned 10mm search. Independent of owned items; not a calibrated cross-weapon benchmark. Scores saturate at 100; retain raw DPS and ratio.' };
    const grade = (dps, scenarioContext = context, scenarioAssumptions = assumptions) => {
        const position = linearPosition(dps, benchmark.lower, benchmark.upper, 'higher');
        const assessment = scoreCriteria([{ id: 'sustained-dps', weight: 100, critical: true, applicable: true, range: { minimum: position, maximum: position }, status: 'provisional', evidenceIds: [e.reference.weapon, e.reference.curve], sourceIds: [e.reference.sourceSha256], ruleIds: [method], assumptions: scenarioAssumptions }], { contextId: scenarioContext, methodologyId: method, boundedGradeApproved: false, configurationComplete: false, benchmarkValidated: false });
        return { candidateScore: position, candidateGrade: gradeFor(position), uncappedRatio: dps / ceiling, assessment, reviewed: false, productionEligible: false };
    };
    const groups = [{ lockedLegendary: null, capacity: base.standard.capacity }, { lockedLegendary: 'effect:w:1:quad', capacity: base.quad.capacity }].map(g => {
        const candidates = receivers.flatMap(r => magazines.map(m => {
            const attackDelaySeconds = applyNumericOperation(e.reference.attackDelaySeconds, 'multiply', 1 + (r.operations[0]?.parameter ?? 0));
            const reloadSeconds = e.reference.reloadAnimationSeconds / (1 + (m.operations[0]?.parameter ?? 0));
            const sustainedDps = candidateCycleDps({ kind: 'magazine', damagePerAttack: e.reference.damageCurvePoint, attacksPerSecond: 1 / attackDelaySeconds, magazine: g.capacity, reloadSeconds, startupSeconds: 0 });
            return { receiver: r.root, magazine: m.root, capacity: g.capacity, attackDelaySeconds, reloadSeconds, sustainedDps, ...grade(sustainedDps) };
        })).sort((a, b) => b.sustainedDps - a.sustainedDps || a.receiver.localeCompare(b.receiver) || a.magazine.localeCompare(b.magazine));
        const factory = candidates.find(c => c.receiver === '001F660E' && c.magazine === '0005EAE6');
        requireValid(factory, 'Missing factory timing roots');
        const best = candidates[0];
        return { ...g, factory, bestEvaluatedCandidate: best, tiedBest: candidates.filter(c => c.sustainedDps === best.sustainedDps).map(c => ({ receiver: c.receiver, magazine: c.magazine })), candidates, globalOptimum: null, definitiveGrade: null };
    });
    const le = e.lockedRollEvidence;
    requireValid(le.targetSnapshotSha256 === 'ea82a578532de296edf52a83e093c48079f435aa8ffbc43ad3ebb359abc04e26' && le.executioners.threshold.formId === '006BE8E3' && le.executioners.threshold.value === Math.fround(.4) && sha(le.executioners.threshold.recordHash) && le.executioners.bonus === .5 && sha(le.executioners.perkHash) && le.lastShot.chance.formId === '006C20BB' && le.lastShot.chance.value === 25 && sha(le.lastShot.chance.recordHash) && le.lastShot.bonus === 1 && sha(le.lastShot.perkHash) && sha(le.lastShot.rollPerkHash) && le.vital.criticalBonus === .5, 'Invalid pinned locked-roll evidence');
    const rollAssumptions = [...assumptions.filter((_, i) => i !== 1), 'Perfect hits, zero resistance, free aim, no VATS or criticals, no player damage modifiers, no sneak, no falloff, no early reload or startup. Target health is a fixed scenario variable, not a simulated encounter or a time-weighted mix.'];
    const sources = [{ url: 'https://fallout.bethesda.net/en-US/news/fallout-76-update-notes-july-7-2021', date: '2021-07-07', scope: 'Historical publisher description of Last Shot: 25% chance of double damage on final round.' }, { url: 'https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full', date: '2025-09-02', scope: 'Historical publisher corroboration of additive Executioner damage.' }, { url: 'https://fallout.fandom.com/wiki/Fallout_76_legendary_weapon_effects', date: null, scope: 'Secondary description corroborates nominal base-damage Last Shot bonus and Executioner threshold; no patch/independent reviewer certification.' }];
    // Both additive and final doubling coincide for Last Shot in this clean base
    // scenario. Average over full magazines, not every shot receiving the bonus.
    const scenarios = [{ effectIds: ['effect:w:1:executioners', 'effect:w:2:vital'], targetHealthFraction: 1, base: groups[0], kind: 'executioners-vital' }, { effectIds: ['effect:w:1:executioners', 'effect:w:2:vital'], targetHealthFraction: .25, base: groups[0], kind: 'executioners-vital' }, { effectIds: ['effect:w:1:quad', 'effect:w:2:last-shot'], targetHealthFraction: 1, base: groups[1], kind: 'quad-last-shot' }].map(s => {
        const exec = s.kind === 'executioners-vital', active = exec && s.targetHealthFraction <= le.executioners.threshold.value;
        const scenarioContext = context + '-' + s.kind + '-' + String(s.targetHealthFraction).replace('.', 'p');
        const candidates = s.base.candidates.map(c => {
            const bonusPerMagazine = exec ? (active ? c.capacity * e.reference.damageCurvePoint * le.executioners.bonus : 0) : e.reference.damageCurvePoint * (le.lastShot.chance.value / 100) * le.lastShot.bonus;
            const expectedDamagePerMagazine = c.capacity * e.reference.damageCurvePoint + bonusPerMagazine;
            const sustainedDps = candidateCycleDps({ kind: 'magazine', damagePerAttack: expectedDamagePerMagazine / c.capacity, attacksPerSecond: 1 / c.attackDelaySeconds, magazine: c.capacity, reloadSeconds: c.reloadSeconds, startupSeconds: 0 });
            return { receiver: c.receiver, magazine: c.magazine, capacity: c.capacity, expectedDamagePerMagazine, sustainedDps, legendaryDamageDeltaDps: sustainedDps - c.sustainedDps, ...grade(sustainedDps, scenarioContext, rollAssumptions) };
        }).sort((a, b) => b.sustainedDps - a.sustainedDps || a.receiver.localeCompare(b.receiver) || a.magazine.localeCompare(b.magazine));
        return { effectIds: s.effectIds, targetHealthFraction: s.targetHealthFraction, executionersActive: exec ? active : null, vitalCriticalContribution: exec ? 0 : null, lastShotChance: exec ? null : le.lastShot.chance.value / 100, scenarioContext, assumptions: rollAssumptions, candidates, bestEvaluatedCandidate: candidates[0], fullLegalOptimum: null, definitiveGrade: null, productionEligible: false };
    });
    return { schemaVersion: 1, status: 'scoped-theoretical-candidate', snapshotVersion: e.reference.version, sourceSha256: e.reference.sourceSha256, archiveOverrideStatus: e.reference.archiveOverrideStatus, productionEligible: false, grade: null, lockedRollEvidence: le, corroboratingSources: sources, lockedRollScenarios: scenarios, criterionWeights: { sustainedDps: 100 }, assumptions, benchmark, templateEvidence: e.templateEvidence, weaponRecordHash: e.weaponRecordHash,
        search: { receiverRoots: e.candidates.receiver.length, magazineRoots: e.candidates.magazine.length, supportedReceiverRoots: receivers.length, supportedMagazineRoots: magazines.length, otherSlots: e.otherSlots, exhaustiveLegalSearch: false, choices: e.candidates }, groups,
        isolatedQuadContribution: { factoryDps: groups[1].factory.sustainedDps - groups[0].factory.sustainedDps, bestCandidateDps: groups[1].bestEvaluatedCandidate.sustainedDps - groups[0].bestEvaluatedCandidate.sustainedDps },
        blockers: ['Unresolved native receiver damage/automatic mechanics, magazine capacity and enchantment stacking, other ordinary slots and crafting eligibility.', 'Timing interpretation, damage archive precedence and benchmark require independent review.', 'Candidate scores use sustained DPS only and are not full weapon grades. No confidence, release approval or disposal inference.', 'Full locked-roll scenario candidates use historical publisher corroboration plus pinned native operands; no live-patch equivalence, encounter-wide uptime, or full legal optimization asserted.'] };
}
/** Report full locked rolls, not partial effects as if they were complete. */
export function sustainedCohort(items, result) {
    const rows = items.filter(i => i.category === 'weapon').map(resolveConfiguration);
    requireValid(rows.length === 61 && rows.reduce((s, r) => s + r.effects.length, 0) === 150 && new Set(rows.map(r => r.equipmentId)).size === 27 && new Set(rows.flatMap(r => r.effects.map(e => e.effectId))).size === 44 && rows.flatMap(r => r.effects).filter(e => e.slot === 4).length === 2, 'Wrong original cohort');
    const ten = rows.filter(r => r.equipmentId === 'weapon:10mm-pistol' && r.level === 45);
    requireValid(ten.length === 2, 'Wrong 10mm cohort');
    const key = (r) => r.effects.map(e => e.effectId).join(',');
    const expected = ['effect:w:1:executioners,effect:w:2:vital', 'effect:w:1:quad,effect:w:2:last-shot'];
    requireValid(ten.map(key).sort().join('|') === expected.sort().join('|'), 'Wrong locked rolls');
    return { originalWeapons: 61, definitiveOptimizedPotentialGrades: 0, provisionalFullGrades: 0, reviewedReferenceGrades: 0, scopedTheoreticalReferenceCandidates: result.groups.reduce((n, g) => n + g.candidates.length, 0), originalRowsWithScopedLockedRollCandidates: ten.length, lockedRollScenarioCandidates: result.lockedRollScenarios.reduce((n, g) => n + g.candidates.length, 0), target: 55, blockers: ['global legal ordinary-mod search', 'reviewed role benchmark', 'independent calibration', 'representative encounter activation and timing'], productionEligible: false };
}
