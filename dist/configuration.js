import { finite } from './foundation-validation.js';
/** Only canonical singleton matches are accepted. Display values never become clean bases. */
export function resolveConfiguration(item) {
    const resolved = (m, canonical) => !!canonical && m?.status === 'matched' && m.canonicalId === canonical && m.candidates.length === 1 && m.candidates[0] === canonical;
    const equipmentId = resolved(item.match, item.catalogId) ? item.catalogId : null;
    const level = Number.isSafeInteger(item.stats.itemLevel) && item.stats.itemLevel > 0 ? item.stats.itemLevel : null;
    const unresolved = ['installed_mods', 'intrinsic_mechanics', 'stat_adjustment_state'];
    const modes = [...new Set(item.cardEntries.filter(c => c.text === '$ATTACKMODE').map(c => c.value))];
    // Literal exporter label, not an inference from the base name or a certification of mechanics.
    const fireMode = item.category === 'weapon' && modes.length === 1 && modes[0] === '$Automatic' ? 'automatic' : item.category === 'weapon' && modes.length === 1 && modes[0] === '$Charge' ? 'other' : item.category === 'weapon' && modes.length === 1 && modes[0] === '$SingleFire' ? 'single-fire' : null;
    if (item.category === 'weapon' && fireMode === null)
        unresolved.push('fire_mode');
    if (!equipmentId)
        unresolved.push('equipment_identity');
    if (level === null)
        unresolved.push('level');
    const effects = [];
    if (item.stars === null || !Number.isInteger(item.stars) || item.stars < 0 || item.stars > 4)
        unresolved.push('star_count');
    for (const slot of [1, 2, 3, 4]) {
        const entries = item.effects.filter(e => e.slot === slot);
        if (!entries.length && item.stars !== null && item.stars < slot)
            continue;
        const e = entries[0];
        const effectId = entries.length === 1 && resolved(e.match, e.canonicalId) ? e.canonicalId : null;
        effects.push({ slot, effectId });
        if (!effectId || item.stars === null || slot > item.stars)
            unresolved.push('effect_slot_' + slot);
    }
    const stats = [];
    const add = (key, v, unit, rawCardIndex) => stats.push({ key, value: finite(v) ? v : null, unit, origin: 'export_display', adjustmentState: 'unknown', evidenceIds: [], rawCardIndex });
    if (item.category === 'weapon')
        add('damage', item.stats.damage, 'damage', null);
    add('weight', item.stats.weight, 'weight', null);
    // Export rate/accuracy/range scales are not established; retain raw values in Item, not guessed units.
    for (const [index, card] of item.cardEntries.entries()) {
        const v = typeof card.value === 'string' && /^\d+(\.\d+)?$/.test(card.value) ? Number(card.value) : card.value;
        if (card.text === '$wt')
            add('weight', v, 'weight', index);
        if (card.text === '$WeightInStash')
            add('weight_in_stash', v, 'weight', index);
        if (card.text === '$APCost')
            add('ap_cost', v, 'ap', index);
        if (card.text === '$CAPACITY')
            add('display_capacity', v, 'count', index);
        if (card.text === '$dmg' || card.text === '$dr') {
            // Retain the exporter channel identifier; do not translate it into a named damage type.
            const channel = Number.isSafeInteger(card.damageType) ? String(card.damageType) : 'unknown';
            add((card.text === '$dmg' ? 'display_damage' : 'display_resistance') + ':' + channel, v, card.text === '$dmg' ? 'damage' : 'resistance', index);
        }
    }
    if (item.effects.some(e => ![1, 2, 3, 4].includes(e.slot)) || new Set(effects.filter(e => e.effectId !== null).map(e => e.effectId)).size !== effects.filter(e => e.effectId !== null).length)
        unresolved.push('invalid_or_duplicate_effect');
    const variantId = equipmentId ? item.match?.configuration ?? null : null;
    if (variantId === null)
        unresolved.push('variant');
    return { itemId: item.id, equipmentId, level, variantId, fireMode, installedModIds: null, effects, intrinsicMechanicIds: null, stats, unresolved, fingerprint: null };
}
