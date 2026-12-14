/** Snapshot-scoped, bounded ordinary-mod comparison. Never a production grade. */
import { compareTenMm } from './weapon-reference.js';
import { candidateCycleDps } from './weapon-models.js';
import { applyNumericOperation } from './mechanics.js';
import { assertSafeJson, finite, requireValid } from './foundation-validation.js';
export function evaluatePotential(e) {
    assertSafeJson(e);
    const base = compareTenMm(e.reference);
    const check = (choices, ids, slot, property) => {
        requireValid(choices.length === 2 && choices.every((c, i) => c.root === ids[i] && c.slot === slot && c.childrenSlots.join(',') === choices[0].childrenSlots.join(',') && /^[a-f0-9]{64}$/.test(c.recordHashes[c.root] ?? '') && c.operations.length === i && c.operations.every(o => o.property === property && finite(o.parameter) && o.parameter > -1 && /^[a-f0-9]{64}$/.test(c.recordHashes[o.record] ?? ''))), 'Invalid bounded potential scope');
    };
    check(e.choices.receiver, ['001F660E', '00148333'], '00024004', 4);
    check(e.choices.magazine, ['0005EAE6', '0005EAFA'], '0005D4D7', 76);
    const groups = [{ lockedLegendary: null, capacity: base.standard.capacity }, { lockedLegendary: 'effect:w:1:quad', capacity: base.quad.capacity }].map(g => {
        const candidates = e.choices.receiver.flatMap(r => e.choices.magazine.map(m => {
            const delay = applyNumericOperation(e.reference.attackDelaySeconds, 'multiply', 1 + (r.operations[0]?.parameter ?? 0));
            const reloadSpeed = 1 + (m.operations[0]?.parameter ?? 0);
            const reload = e.reference.reloadAnimationSeconds / reloadSpeed;
            const sustainedDps = candidateCycleDps({ kind: 'magazine', damagePerAttack: e.reference.damageCurvePoint, attacksPerSecond: 1 / delay, magazine: g.capacity, reloadSeconds: reload, startupSeconds: 0 });
            return { receiver: r.root, magazine: m.root, capacity: g.capacity, attackDelaySeconds: delay, reloadSeconds: reload, sustainedDps };
        })).sort((a, b) => b.sustainedDps - a.sustainedDps || a.receiver.localeCompare(b.receiver) || a.magazine.localeCompare(b.magazine));
        const standard = candidates.find(x => x.receiver === '001F660E' && x.magazine === '0005EAE6');
        return { ...g, standard, bestEvaluatedCandidate: candidates[0], increasePct: (candidates[0].sustainedDps / standard.sustainedDps - 1) * 100, candidates, globalOptimum: null, grade: null };
    });
    return { schemaVersion: 1, methodology: 'sustained-damage-only-v1', criterionWeights: { sustainedDps: 1 }, snapshotVersion: e.reference.version, sourceSha256: e.reference.sourceSha256,
        status: 'reference-only', productionEligible: false, grade: null, legalCompatibility: null, scope: '10mm level 45, two native receiver and two magazine roots; all other ordinary mods held at native defaults',
        assumptions: ['Perfect hits, nominal unmitigated single-projectile damage, no crits, AP limits, character buffs, startup or other legendary effects.', 'N/r cycle convention. Attack delay MUL+ADD with zero additive term; reload animation divided by the native reload speed multiplier is a theoretical convention, not verified engine timing.', 'Target/attachment matches and unchanged child slots do not prove crafting legality. Quad remains a separate fixed roll.', 'Only the four tested ordinary-mod combinations per roll are compared; no exhaustive legal search, calibrated benchmark, full grade or disposition.'], choices: e.choices, groups };
}
