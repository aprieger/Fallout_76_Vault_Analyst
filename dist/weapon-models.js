/** Mathematical candidate models, not certified Fallout 76 mechanics. Never dispatch by weapon name or display fire rate. */
import { finite, requireValid, assertSafeJson } from './foundation-validation.js';
/** Steady cycle average; magazine timing convention N/r, not (N-1)/r. Inputs must already account for target, projectiles and modifiers. */
export function candidateCycleDps(c) {
    assertSafeJson(c);
    const nonnegative = (n) => finite(n) && n >= 0, positive = (n) => finite(n) && n > 0;
    let damage, time;
    switch (c.kind) {
        case 'magazine':
        case 'heavy-magazine':
            requireValid(nonnegative(c.damagePerAttack) && positive(c.attacksPerSecond) && Number.isSafeInteger(c.magazine) && c.magazine > 0 && nonnegative(c.reloadSeconds) && nonnegative(c.startupSeconds), 'Invalid magazine cycle');
            damage = c.damagePerAttack * c.magazine;
            time = c.magazine / c.attacksPerSecond + c.reloadSeconds + c.startupSeconds;
            break;
        case 'single-shot-explosive':
            requireValid(nonnegative(c.damagePerAttack) && positive(c.cycleSeconds), 'Invalid single-shot cycle');
            damage = c.damagePerAttack;
            time = c.cycleSeconds;
            break;
        case 'conventional-melee':
            requireValid(nonnegative(c.damagePerAttack) && positive(c.attacksPerSecond), 'Invalid melee cycle');
            damage = c.damagePerAttack;
            time = 1 / c.attacksPerSecond;
            break;
        case 'continuous-melee':
        case 'continuous-specialized':
            requireValid(nonnegative(c.damagePerTick) && positive(c.ticksPerSecond) && positive(c.activeSeconds) && nonnegative(c.recoverySeconds), 'Invalid continuous cycle');
            damage = c.damagePerTick * c.ticksPerSecond * c.activeSeconds;
            time = c.activeSeconds + c.recoverySeconds;
            break;
        default: throw Error('Unsupported weapon cycle');
    }
    requireValid(finite(damage) && positive(time) && finite(damage / time), 'Nonfinite cycle result');
    return damage / time;
}
/** Conservative extremal envelope under the declared cycle equation; correlations are not assumed. */
export function candidateCycleDpsBounds(c) {
    assertSafeJson(c);
    const positive = ['attacksPerSecond', 'magazine', 'cycleSeconds', 'ticksPerSecond', 'activeSeconds'];
    const negative = ['reloadSeconds', 'startupSeconds', 'cycleSeconds', 'recoverySeconds'];
    const lo = { kind: c.kind }, hi = { kind: c.kind };
    for (const [key, value] of Object.entries(c)) {
        if (key === 'kind')
            continue;
        requireValid(value !== null && typeof value === 'object' && finite(value.minimum) && finite(value.maximum) && value.minimum >= 0 && value.maximum >= value.minimum && (!positive.includes(key) || value.minimum > 0) && (key !== 'magazine' || Number.isSafeInteger(value.minimum) && Number.isSafeInteger(value.maximum)), 'Invalid cycle interval: ' + key);
        lo[key] = negative.includes(key) ? value.maximum : value.minimum;
        hi[key] = negative.includes(key) ? value.minimum : value.maximum;
    }
    const minimum = candidateCycleDps(lo), maximum = candidateCycleDps(hi);
    requireValid(minimum <= maximum, 'Nonmonotonic candidate cycle bounds');
    return { minimum, maximum };
}
/** Signed effect/upgrade difference of normalized intervals. No midpoint or independence assumption. */
export function differenceBounds(current, projected) {
    if (current === null || projected === null)
        return null;
    for (const r of [current, projected])
        requireValid(finite(r.minimum) && finite(r.maximum) && r.minimum <= r.maximum && r.minimum >= 0 && r.maximum <= 100, 'Invalid normalized interval');
    return { minimum: projected.minimum - current.maximum, maximum: projected.maximum - current.minimum };
}
/** Candidate input-stat binding. Explicitly selected by a synthetic plan, never by item name. */
export const cycleStatBindings = {
    magazine: { damagePerAttack: 'damage', attacksPerSecond: 'attack_rate', magazine: 'magazine_capacity', reloadSeconds: 'reload_time', startupSeconds: 'startup_time' },
    'heavy-magazine': { damagePerAttack: 'damage', attacksPerSecond: 'attack_rate', magazine: 'magazine_capacity', reloadSeconds: 'reload_time', startupSeconds: 'startup_time' },
    'single-shot-explosive': { damagePerAttack: 'damage', cycleSeconds: 'cycle_time' },
    'conventional-melee': { damagePerAttack: 'damage', attacksPerSecond: 'attack_rate' },
    'continuous-melee': { damagePerTick: 'tick_damage', ticksPerSecond: 'tick_rate', activeSeconds: 'active_time', recoverySeconds: 'recovery_time' },
    'continuous-specialized': { damagePerTick: 'tick_damage', ticksPerSecond: 'tick_rate', activeSeconds: 'active_time', recoverySeconds: 'recovery_time' }
};
export const cycleRoles = { magazine: ['general-ranged', 'vats-ranged'], 'heavy-magazine': ['free-aim-heavy', 'vats-ranged'], 'single-shot-explosive': ['explosive'], 'conventional-melee': ['melee'], 'continuous-melee': ['melee'], 'continuous-specialized': ['specialized-utility'] };
