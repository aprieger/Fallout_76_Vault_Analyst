/** Narrow static reference comparison; NEVER a reviewed mechanical model or owned-item grade. */
import { assertSafeJson, finite, requireValid, record } from './foundation-validation.js';
import { applyNumericOperation } from './mechanics.js';
import { candidateCycleDps } from './weapon-models.js';
import { unknownGrade } from './scoring.js';
import { resolveConfiguration } from './configuration.js';
/** This adapter accepts the fixed, local decoder output, not an import card or published claim. */
export function compareTenMm(e) {
    assertSafeJson(e);
    requireValid(record(e) && e.schemaVersion === 1 && e.status === 'reference-only' && e.productionEligible === false && e.grade === null &&
        e.version === '1.7.28.16' && e.weapon === '00004822' && e.quad === '004F6AB1' && e.curve === '0080F206' &&
        e.sourceSha256 === 'd60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed' &&
        e.archiveOverrideStatus === 'unverified' && Array.isArray(e.blockers) && e.blockers.length > 0 && e.blockers.every(x => typeof x === 'string' && x.length > 0), 'Invalid research reference scope');
    requireValid(Number.isSafeInteger(e.capacity) && e.capacity > 0 && e.ammoPerShot === 1 && e.projectiles === 1 &&
        e.damageBonusMultiplier === 1 && [e.quadBonus, e.damageCurvePoint, e.attackDelaySeconds, e.reloadAnimationSeconds, e.rawAPCost].every(x => finite(x) && x > 0), 'Invalid or unsupported numerical reference inputs');
    const capacity = applyNumericOperation(e.capacity, 'multiply', 1 + e.quadBonus);
    requireValid(Number.isSafeInteger(capacity) && capacity === e.quadCapacity && capacity > e.capacity, 'Capacity calculation mismatch');
    const rate = 1 / e.attackDelaySeconds;
    const reference = (magazine) => {
        const damage = e.damageCurvePoint;
        return { capacity: magazine, assumedAttacksPerSecond: rate, assumedDamagePerAttack: damage,
            assumedAPCostPerAttack: e.rawAPCost, nominalDamagePerAP: damage / e.rawAPCost,
            nominalDamagePerMagazine: damage * magazine, nominalAPPerMagazine: e.rawAPCost * magazine,
            nominalFiringSeconds: magazine / rate, nominalCycleSeconds: magazine / rate + e.reloadAnimationSeconds,
            candidateCycleDamagePerSecond: candidateCycleDps({ kind: 'magazine', damagePerAttack: damage,
                attacksPerSecond: rate, magazine, reloadSeconds: e.reloadAnimationSeconds, startupSeconds: 0 }) };
    };
    const standard = reference(e.capacity), quad = reference(capacity);
    assertSafeJson([standard, quad]);
    return { schemaVersion: 1, status: 'reference-only', productionEligible: false, gameVersion: e.version,
        standard, quad, capacityIncrease: capacity - e.capacity, capacityIncreasePct: (capacity / e.capacity - 1) * 100,
        candidateCycleIncreasePct: (quad.candidateCycleDamagePerSecond / standard.candidateCycleDamagePerSecond - 1) * 100,
        reloadsFor48ShotsFromFull: { standard: Math.floor(47 / e.capacity), quad: Math.floor(47 / capacity) },
        assumptions: ['Isolated standard template and first-star Quad; no secondary legendary effects or character modifiers.',
            'Startup curve value treated as nominal unmitigated attack damage; actual damage composition and archive overrides unverified.',
            'Attack delay is treated as interattack interval; raw reload animation is treated as reload duration; no startup, target resistance, misses, criticals, AP cap or reload buffs.',
            'Linked ammo-health perk is not applied to capacity a second time. No runtime equivalence is asserted.',
            'Shared magazine-cycle convention uses N/r, not (N-1)/r. This is a candidate physical model, not measured DPS.'],
        assessment: unknownGrade('reference:10mm-standard-quad', 'reference:static-7.3.4', 'No reviewed runtime formula, complete benchmark or publication approval'),
        blockers: e.blockers };
}
/** Compare only displayed observations; neither record is asserted to have standard mods. */
export function crossCheckTenMm(items, e) {
    const rows = items.filter(i => i.category === 'weapon').map(i => ({ i, c: resolveConfiguration(i) }))
        .filter(({ c }) => c.equipmentId === 'weapon:10mm-pistol' && c.level === 45);
    const observations = rows.map(({ i, c }) => {
        const single = (key) => {
            const v = c.stats.filter(s => s.key === key).map(s => s.value);
            return v.length && v[0] !== null && v.every(n => n === v[0]) ? v[0] : null;
        };
        const isQuad = c.effects.some(x => x.slot === 1 && x.effectId === 'effect:w:1:quad');
        return { group: isQuad ? 'quad' : 'non-quad',
            capacity: single('display_capacity'), damage: single('damage'), ap: single('ap_cost'),
            // raw display field; rate conversion is externally corroborated, not assumed in the importer.
            rate: i.stats.weaponDisplayRateOfFire ?? null };
    });
    const groups = ['non-quad', 'quad'].map(group => {
        const members = observations.filter(o => o.group === group);
        const range = (key) => {
            const v = members.map(o => o[key]).filter((n) => finite(n));
            return { count: v.length, min: v.length ? Math.min(...v) : null, max: v.length ? Math.max(...v) : null };
        };
        return { group, records: members.length, capacity: range('capacity'), damage: range('damage'), ap: range('ap'), rate: range('rate') };
    });
    return { referenceOnly: true, records: rows.length, groups,
        capacityMatches: observations.filter(o => o.capacity === (o.group === 'quad' ? e.quadCapacity : e.capacity)).length,
        apMatches: observations.filter(o => o.ap === e.rawAPCost).length,
        rateMatches: observations.filter(o => finite(o.rate) && Math.abs(o.rate / 10 - 1 / e.attackDelaySeconds) < 1e-5).length,
        damageCurveMatches: observations.filter(o => o.damage === e.damageCurvePoint).length,
        controlledPair: false, importGameVersion: null,
        notes: ['Non-Quad is not necessarily nonlegendary or otherwise identical. Unknown installed mods, character context and import patch remain blockers.',
            'No grade, score, compatibility publication or recommendation is inferred from displayed observations.'] };
}
/** Sensitivity of the same candidate model to common displayed damage; not a base-stat correction. */
export function observedDamageSensitivity(e, check) {
    const baseline = compareTenMm(e);
    const [standard, quad] = check.groups;
    const d = standard?.damage.min;
    if (check.records !== 2 || standard?.records !== 1 || quad?.records !== 1 || !finite(d) || d <= 0 ||
        standard.damage.max !== d || quad.damage.min !== d || quad.damage.max !== d ||
        check.capacityMatches !== 2 || check.apMatches !== 2 || check.rateMatches !== 2)
        return null;
    const rate = 1 / e.attackDelaySeconds;
    const cycle = (magazine) => candidateCycleDps({ kind: 'magazine', damagePerAttack: d,
        attacksPerSecond: rate, magazine, reloadSeconds: e.reloadAnimationSeconds, startupSeconds: 0 });
    const a = cycle(e.capacity), b = cycle(e.quadCapacity);
    return { status: 'reference-only', productionEligible: false, grade: null,
        observedDamage: d, curveDamage: e.damageCurvePoint, observedToCurveRatio: d / e.damageCurvePoint,
        differencePct: (d / e.damageCurvePoint - 1) * 100, standardCycle: a, quadCycle: b,
        candidateIncreasePct: (b / a - 1) * 100, curveCandidateIncreasePct: baseline.candidateCycleIncreasePct,
        cause: null, controlledPair: false,
        assumptions: ['Displayed damage is used only as an alternative numerical input, never a clean base.',
            'Same unvalidated timing convention as the static reference; secondary effects are not modeled.',
            'Relative gain is invariant to a shared positive damage scalar; this does not establish runtime DPS.'] };
}
