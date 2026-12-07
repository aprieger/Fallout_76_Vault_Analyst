import { categories, inList, isObject, nonempty, uniqueStrings, validateStamp, freshness } from './knowledge.js';
export const defaultPreferences = { equipmentTypes: [], preferredWeaponTags: [], playstyle: 'general', health: 'unspecified', vats: 'unspecified', stealth: 'unspecified', fireMode: 'unspecified', offensivePriorities: [], defensivePriorities: [], utilityPriorities: [], preferredEffectIds: [], damageTypes: [], tradePreference: 'normal', collectorPreference: 'normal' };
export function profileFromArchetype(archetype, id = archetype.id, characterId = null, overrides = {}) {
    return { ...structuredClone(archetype.preferences), ...structuredClone(overrides), id, characterId, name: archetype.name, archetypeId: archetype.id, active: true, notes: '' };
}
export function validateBuildPreferences(v, effectIds) {
    if (!isObject(v))
        return ['Invalid build preferences'];
    const errors = [];
    if (!uniqueStrings(v.equipmentTypes) || v.equipmentTypes.some(c => !inList(c, categories)) || !uniqueStrings(v.preferredWeaponTags) || !nonempty(v.playstyle) || !inList(v.health, ['full', 'low', 'unspecified']) || !inList(v.vats, ['preferred', 'avoid', 'unspecified']) || !inList(v.stealth, ['preferred', 'avoid', 'unspecified']) || !inList(v.fireMode, ['automatic', 'semi-automatic', 'unspecified']) || !inList(v.tradePreference, ['low', 'normal', 'high']) || !inList(v.collectorPreference, ['low', 'normal', 'high']))
        errors.push('Invalid build preferences');
    for (const k of ['offensivePriorities', 'defensivePriorities', 'utilityPriorities', 'preferredEffectIds', 'damageTypes'])
        if (!uniqueStrings(v[k]))
            errors.push('Invalid build list: ' + k);
    if (uniqueStrings(v.preferredEffectIds) && v.preferredEffectIds.some(id => !effectIds.has(id)))
        errors.push('Unknown preferred effect');
    return errors;
}
export function validateArchetypes(v, effectIds) {
    if (!isObject(v) || !nonempty(v.revision) || !Array.isArray(v.records))
        return ['Invalid archetypes'];
    const errors = [];
    const ids = new Set();
    for (const a of v.records) {
        if (!isObject(a) || !nonempty(a.id) || !nonempty(a.name) || !nonempty(a.description)) {
            errors.push('Invalid archetype');
            continue;
        }
        if (ids.has(a.id))
            errors.push('Duplicate archetype: ' + a.id);
        ids.add(a.id);
        errors.push(...validateBuildPreferences(a.preferences, effectIds).map(e => a.id + ': ' + e));
    }
    return errors;
}
export function validateProfiles(v, archetypes, effectIds) {
    if (!Array.isArray(v))
        return ['Profiles must be an array'];
    const errors = [];
    const ids = new Set();
    for (const p of v) {
        if (!isObject(p) || !nonempty(p.id) || !nonempty(p.name) || !nonempty(p.archetypeId) || !(p.characterId === null || nonempty(p.characterId)) || typeof p.active !== 'boolean' || typeof p.notes !== 'string') {
            errors.push('Invalid profile');
            continue;
        }
        if (ids.has(p.id))
            errors.push('Duplicate profile ID: ' + p.id);
        ids.add(p.id);
        if (p.archetypeId !== 'custom' && !archetypes.records.some(a => a.id === p.archetypeId))
            errors.push('Unknown profile archetype: ' + p.id);
        errors.push(...validateBuildPreferences(p, effectIds).map(e => p.id + ': ' + e));
    }
    return errors;
}
export function validateSynergies(v, effectIds, sources) {
    if (!isObject(v) || !nonempty(v.revision) || !Array.isArray(v.rules))
        return ['Invalid synergy data'];
    const errors = [];
    const ids = new Set();
    for (const r of v.rules) {
        if (!isObject(r) || !nonempty(r.id)) {
            errors.push('Invalid synergy rule');
            continue;
        }
        if (ids.has(r.id))
            errors.push('Duplicate synergy rule: ' + r.id);
        ids.add(r.id);
        if (!nonempty(r.effectId) || !effectIds.has(r.effectId) || !inList(r.criterion, ['health', 'vats', 'stealth', 'damageTypes', 'offensivePriorities', 'defensivePriorities', 'utilityPriorities']) || !nonempty(r.value) || !inList(r.alignment, ['supports', 'conflicts']) || !nonempty(r.reason))
            errors.push('Invalid synergy scope: ' + r.id);
        if (r.criterion === 'health' && !inList(r.value, ['low', 'full']))
            errors.push('Invalid health synergy: ' + r.id);
        if ((r.criterion === 'vats' || r.criterion === 'stealth') && !inList(r.value, ['preferred', 'avoid']))
            errors.push('Invalid playstyle synergy: ' + r.id);
        errors.push(...validateStamp(r.verification, sources, 'synergy/' + r.id));
    }
    return errors;
}
/** A transparent preference-fit metric, NOT a damage or global quality rating. */
export function preferenceFit(profile, item, effectIds, allEffectsResolved, configuration, identityCurrent) {
    const observations = [];
    const checks = [];
    const add = (ruleId, value, explanation, sourceIds = []) => { checks.push(value); observations.push({ ruleId, status: value === null ? 'unknown' : value ? 'fit' : 'mismatch', explanation, sourceIds }); };
    if (!item) {
        add('build.identity', null, 'Equipment identity unresolved.');
        return { value: null, confidence: 0, observations };
    }
    if (profile.equipmentTypes.length) {
        const fit = profile.equipmentTypes.includes(item.category);
        add('build.category', identityCurrent ? fit : null, `${fit ? 'Candidate category matches' : 'Candidate category differs from'} selected equipment types${identityCurrent ? '.' : ' (provisional identity).'} `, item.sourceIds);
    }
    if (item.category === 'weapon' && profile.preferredWeaponTags.length) {
        let tags = item.tags.slice();
        const ambiguous = tags.includes('rifle') && tags.includes('pistol');
        if (ambiguous && configuration && ['rifle', 'pistol'].includes(configuration))
            tags = tags.filter(t => t !== 'rifle' && t !== 'pistol').concat(configuration);
        const broadFit = profile.preferredWeaponTags.some(t => tags.includes(t) && (!ambiguous || !!configuration || !['rifle', 'pistol'].includes(t)));
        const unknownConfiguration = ambiguous && !configuration && profile.preferredWeaponTags.some(t => ['rifle', 'pistol'].includes(t)) && !broadFit;
        const known = identityCurrent && tags.length > 0 && !unknownConfiguration;
        add('build.weapon-tags', known ? broadFit : null, unknownConfiguration ? 'Rifle/pistol configuration is unresolved.' : `${broadFit ? 'Candidate weapon tags overlap' : 'Candidate weapon tags do not overlap'} preferred weapon types${known ? '.' : ' (unverified classification).'}`, item.sourceIds);
    }
    if (item.category === 'weapon' && profile.fireMode !== 'unspecified')
        add('build.fire-mode', null, 'Receiver/fire mode not reliably established by the export; do not infer automatic or semi-automatic from base name.');
    for (const id of profile.preferredEffectIds) {
        const present = effectIds.includes(id);
        add('build.preferred-effect', identityCurrent && allEffectsResolved ? present : null, `${present ? 'Matched' : 'Not confirmed'} explicitly requested effect ${id}. This is a preference check, not a mechanics score.`);
    }
    if (!checks.length || checks.some(v => v === null))
        return { value: null, confidence: 0, observations };
    return { value: Math.round(100 * checks.filter(Boolean).length / checks.length), confidence: 1, observations };
}
export function observeSynergies(profile, effects, rules, gameVersion, evaluatedAt, maxAgeDays) {
    const ids = new Set(effects.map(e => e.id));
    const out = [];
    for (const r of rules) {
        if (!ids.has(r.effectId))
            continue;
        const v = profile[r.criterion];
        if (Array.isArray(v) ? !v.includes(r.value) : v !== r.value)
            continue;
        const current = freshness(r.verification, gameVersion, evaluatedAt, maxAgeDays, false) === 'current';
        out.push({ ruleId: r.id, status: current ? 'conditional' : 'unknown', explanation: `${r.alignment === 'supports' ? 'Potential synergy' : 'Potential mismatch'}: ${r.reason}${current ? ' (specific patch fact; not a full build-performance calculation).' : ' (historical or provisional).'}`, sourceIds: r.verification.sourceIds });
    }
    return out;
}
