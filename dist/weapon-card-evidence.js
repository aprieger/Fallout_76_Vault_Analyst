import { resolveConfiguration } from './configuration.js';
import { finite } from './foundation-validation.js';
const singleton = (entries) => { const n = entries.map(v => typeof v === 'string' && /^\d+(\.\d+)?$/.test(v) ? Number(v) : v); return n.length > 0 && n.every(v => finite(v) && v >= 0 && v === n[0]) ? n[0] : null; };
export function observeWeaponCards(items) {
    const weapons = items.filter(i => i.category === 'weapon');
    const rows = weapons.map(i => {
        const c = resolveConfiguration(i);
        const read = (key) => singleton(i.cardEntries.filter(e => e.text === key).map(e => e.value));
        const effects = i.effects.filter(e => c.effects.some(s => s.slot === e.slot && s.effectId !== null && s.effectId === e.canonicalId)).map(e => ({ effectId: e.canonicalId, slot: e.slot, description: e.description }));
        return { equipmentId: c.equipmentId, level: c.level, fireMode: c.fireMode, displayDamage: singleton([i.stats.damage]), displayRate: read('$ROF'), displayCapacity: read('$CAPACITY'), displayAP: read('$APCost'), displayRange: read('$rng'), displayAccuracy: read('$acc'), effects };
    });
    const ranges = (key, group) => { const values = group.map(r => r[key]).filter((n) => n !== null); return { count: values.length, min: values.length ? Math.min(...values) : null, max: values.length ? Math.max(...values) : null }; };
    const groups = new Map();
    for (const r of rows) {
        if (!r.equipmentId || r.level === null)
            continue;
        const k = JSON.stringify([r.equipmentId, r.level, r.fireMode]);
        const g = groups.get(k) ?? [];
        g.push(r);
        groups.set(k, g);
    }
    const baseObservations = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, g]) => ({ equipmentId: g[0].equipmentId, level: g[0].level, fireMode: g[0].fireMode, records: g.length, damage: ranges('displayDamage', g), rate: ranges('displayRate', g), capacity: ranges('displayCapacity', g), ap: ranges('displayAP', g), range: ranges('displayRange', g), accuracy: ranges('displayAccuracy', g) }));
    const effectCounts = new Map();
    for (const r of rows)
        for (const e of r.effects) {
            const g = effectCounts.get(e.effectId) ?? new Map();
            g.set(e.description, (g.get(e.description) ?? 0) + 1);
            effectCounts.set(e.effectId, g);
        }
    // Never emit unconstrained free-text descriptions; only parse numbers from exact, allowlisted patterns below.
    const effects = [...effectCounts.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([effectId, g]) => ({ effectId, occurrences: [...g.values()].reduce((a, b) => a + b, 0), observations: [...g.entries()].map(([description, count]) => ({ parameters: parseObservedEffect(effectId, description), count, conditionalExamples: [{ id: "target-75", targetHealthPct: 75, aiming: true, sneakAttack: false, criticalHit: false, finalRound: false }, { id: "target-25", targetHealthPct: 25, aiming: true, sneakAttack: true, criticalHit: true, finalRound: true }].map(({ id, ...context }) => ({ id, ...advertisedEffectScenario(effectId, description, context) })) })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))) }));
    return { schemaVersion: 1, productionEligible: false, grade: null, importGameVersion: null, records: rows.length, baseObservations, effects, notes: ['Card values are displayed, potentially adjusted, not clean base stats.', 'No DPS, cross-weapon ranking, or legendary reapplication inferred.', 'Effect parameters are advertised observations, not verified mechanics. Export patch attribution is unknown.'] };
}
const patterns = {
    '1:anti-armor': [/^\+(\d+)% Armor Penetration$/i, ['armorPenetrationPct']],
    '1:aristocrats': [/^Up to \+(\d+)% Damage based on Caps you have\. Currently \+(\d+)%$/i, ['maximumDamagePct', 'displayedCurrentDamagePct']],
    '1:bloodied': [/^Damage Increases up to \+(\d+)% as Health Decreases\. Currently \+(\d+)%$/i, ['maximumDamagePct', 'displayedCurrentDamagePct']],
    '1:executioners': [/^\+(\d+)% More Damage when Your Target is Below (\d+)% Health$/i, ['damagePct', 'targetHealthBelowPct']],
    '1:furious': [/^\+(\d+)% Damage per Onslaught stack, \+(\d+) max stacks$/i, ['damagePerStackPct', 'additionalMaxStacks']],
    '1:gourmands': [/^Damage Increases up to \+(\d+)% as you Fill Your Hunger and Thirst Meters\. Currently \+(\d+)%$/i, ['maximumDamagePct', 'displayedCurrentDamagePct']],
    '1:hunters': [/^\+(\d+)% Damage to Animals$/i, ['animalDamagePct']],
    '1:instigating': [/^\+(\d+)% Damage Against Targets above (\d+)% Health$/i, ['damagePct', 'targetHealthAbovePct']],
    '1:juggernauts': [/^Damage Increases up to \+(\d+)% as Health Increases\. Currently \+(\d+)%$/i, ['maximumDamagePct', 'displayedCurrentDamagePct']],
    '1:junkies': [/^Damage Increases per Addiction up to \+(\d+)% Currently \+(\d+)%$/i, ['maximumDamagePct', 'displayedCurrentDamagePct']],
    '1:mutants': [/^Damage Increases up to \+(\d+)% as you gain Mutations\. Currently \+(\d+)%$/i, ['maximumDamagePct', 'displayedCurrentDamagePct']],
    '1:quad': [/^\+(\d+)% Ammo Capacity$/i, ['capacityBonusPct']],
    '1:stalkers': [/^\+(\d+)% Sneak Attack Damage$/i, ['sneakDamagePct']],
    '1:two-shot': [/^\+(\d+) Projectiles \+(\d+)% Damage$/i, ['additionalProjectiles', 'damageBonusPct']],
    '1:vampires': [/^Restore (\d+)% Health over (\d+) seconds when you Hit a Target$/i, ['healPct', 'durationSeconds']],
    '2:bashers': [/^\+(\d+)% Bash Damage$/i, ['bashDamagePct']],
    '2:crippling': [/^\+(\d+)% Limb Damage$/i, ['limbDamagePct']],
    '2:explosive': [/^Projectiles Explode for \+(\d+)% Weapon Damage$/i, ['explosionWeaponDamagePct']],
    '2:heavy-hitters': [/^\+(\d+)% Power Attack Damage$/i, ['powerAttackDamagePct']],
    '2:hitmans': [/^\+(\d+)% Damage While Aiming$/i, ['aimingDamagePct']],
    '2:inertial': [/^Replenish (\d+) Action Points with Each Kill$/i, ['apOnKill']],
    '2:last-shot': [/^The last round in a magazine has a (\d+)% chance to Deal \+(\d+)% Damage$/i, ['activationChancePct', 'damageBonusPct']],
    '2:rapid': [/^\+(\d+)% Weapon Speed$/i, ['weaponSpeedPct']],
    '2:steady': [/^\+(\d+)% Melee Damage While Not Moving$/i, ['stationaryMeleeDamagePct']],
    '2:v-a-t-s-enhanced': [/^\+(\d+)% Chance to Hit a Target in V\.A\.T\.S\.$/i, ['vatsHitChanceBonusPct']],
    '2:vital': [/^\+(\d+)% Critical Damage$/i, ['criticalDamagePct']],
    '3:defenders': [/^\+(\d+)% Chance to Automatically Block Attacks$/i, ['autoBlockChancePct']],
    '3:durability': [/^Weapons break (\d+)% slower$/i, ['breakSlowerPct']],
    '3:ghosts': [/^(\d+)% Chance to cause the Player to be Invisible for (\d+) seconds when Hitting a Target$/i, ['activationChancePct', 'durationSeconds']],
    '3:lightweight': [/^-(\d+)% Weight$/i, ['weightReductionPct']],
    '3:lucky': [/^\+(\d+) Bonus V\.A\.T\.S\. Critical Charge$/i, ['criticalChargeBonus']],
    '3:nimble': [/^\+(\d+)% Faster Movement Speed While Aiming$/i, ['aimMovementSpeedBonusPct']],
    '3:resilient': [/^When Reloading, Gain \+(\d+) to All Resistances$/i, ['reloadResistanceBonus']],
    '3:steadfast': [/^\+(\d+) Damage Resistance While Aiming$/i, ['aimDamageResistanceBonus']],
    '3:swift': [/^\+(\d+)% Reload Speed$/i, ['reloadSpeedBonusPct']],
    '3:v-a-t-s-optimized': [/^-(\d+)% Action Point Cost$/i, ['apCostReductionPct']],
    '4:polished': [/^Damage Increases up to \+(\d+)% as Weapon Durability Increases Above (\d+)%\. Currently \+(\d+)%$/i, ['maximumDamagePct', 'conditionAbovePct', 'displayedCurrentDamagePct']]
};
for (const stat of ['agility', 'charisma', 'intelligence', 'luck', 'perception'])
    patterns['3:' + stat] = [new RegExp('^\\+(\\d+) ' + stat + '$', 'i'), ['specialPoints']];
export function parseObservedEffect(effectId, description) {
    if (!effectId.startsWith('effect:w:'))
        return null;
    const key = effectId.slice(9);
    if (!Object.hasOwn(patterns, key))
        return null;
    const [pattern, fields] = patterns[key];
    const m = pattern.exec(description);
    if (!m)
        return null;
    const values = m.slice(1).map(Number);
    if (values.some(n => !Number.isSafeInteger(n) || n < 0 || n > 100000))
        return null;
    const out = Object.fromEntries(fields.map((k, i) => [k, values[i]]));
    if (out.displayedCurrentDamagePct !== undefined && out.displayedCurrentDamagePct > out.maximumDamagePct)
        return null;
    if (Object.entries(out).some(([k, v]) => (k === 'activationChancePct' || k.startsWith('targetHealth')) && v > 100))
        return null;
    return out;
}
/** Evaluate advertised conditional bonuses only, not actual target damage or a grade.
 * Independent effect dimensions must never be summed. No displayed damage is modified. */
export function advertisedEffectScenario(effectId, description, context) {
    const p = parseObservedEffect(effectId, description);
    const unknown = { status: 'unknown', metric: null, value: null, unit: null, productionEligible: false };
    if (!p || context.targetHealthPct !== null && (!finite(context.targetHealthPct) || context.targetHealthPct < 0 || context.targetHealthPct > 100) || [context.aiming, context.sneakAttack, context.criticalHit, context.finalRound].some(v => v !== null && typeof v !== 'boolean'))
        return unknown;
    let active = null, metric = null, value = null;
    switch (effectId) {
        case 'effect:w:1:executioners':
            active = context.targetHealthPct === null ? null : context.targetHealthPct < p.targetHealthBelowPct;
            metric = 'advertised_damage_bonus';
            value = p.damagePct;
            break;
        case 'effect:w:1:instigating':
            active = context.targetHealthPct === null ? null : context.targetHealthPct > p.targetHealthAbovePct;
            metric = 'advertised_damage_bonus';
            value = p.damagePct;
            break;
        case 'effect:w:1:stalkers':
            active = context.sneakAttack;
            metric = 'advertised_sneak_damage_bonus';
            value = p.sneakDamagePct;
            break;
        case 'effect:w:2:hitmans':
            active = context.aiming;
            metric = 'advertised_aim_damage_bonus';
            value = p.aimingDamagePct;
            break;
        case 'effect:w:2:vital':
            active = context.criticalHit;
            metric = 'advertised_critical_damage_bonus';
            value = p.criticalDamagePct;
            break;
        case 'effect:w:2:last-shot':
            active = context.finalRound;
            metric = 'advertised_expected_final_round_bonus';
            value = p.activationChancePct * p.damageBonusPct / 100;
            break;
        default: return unknown;
    }
    return active === null ? unknown : { status: 'provisional', metric, value: active ? value : 0, unit: 'pct_points', productionEligible: false };
}
