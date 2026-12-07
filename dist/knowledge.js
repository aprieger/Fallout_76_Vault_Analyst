import { metadata } from './catalog.js';
export const version = metadata.catalogVersion;
export const categories = ['weapon', 'armor', 'power_armor', 'underarmor', 'chassis', 'protective_apparel'];
export const legendaryCategories = ['weapon', 'armor', 'power_armor'];
export const normalize = (s) => s.normalize('NFKC').replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ').toLowerCase();
export const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const nonempty = (v) => typeof v === 'string' && v.trim().length > 0;
export const isStringList = (v) => Array.isArray(v) && v.every(nonempty);
export const nullableString = (v) => v === null || nonempty(v);
export const unitNumber = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
export const scoreNumber = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
export const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
export const isTimestamp = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().replace('.000Z', 'Z') === v.replace('.000Z', 'Z');
export const uniqueStrings = (v) => isStringList(v) && new Set(v).size === v.length;
export const inList = (v, values) => typeof v === 'string' && values.includes(v);
export const verificationStates = ['verified', 'provisional', 'uncertain', 'historical'];
export const isHttpsUrl = (v) => { if (typeof v !== 'string')
    return false; try {
    const u = new URL(v);
    return u.protocol === 'https:' && !!u.hostname && !u.username && !u.password;
}
catch {
    return false;
} };
export function validateStamp(v, sourceIds, label) {
    if (!isObject(v))
        return [`Invalid verification metadata: ${label}`];
    const errors = [];
    if (!inList(v.status, verificationStates) || !inList(v.coverage, ['none', 'partial', 'complete']) || !nonempty(v.note))
        errors.push(`Invalid verification metadata: ${label}`);
    if (v.verifiedAt !== null && !isDate(v.verifiedAt))
        errors.push(`Invalid verification date: ${label}`);
    if (!nullableString(v.gameVersion))
        errors.push(`Invalid verification game version: ${label}`);
    if (!uniqueStrings(v.sourceIds) || !v.sourceIds.length || v.sourceIds.some(s => !sourceIds.has(s)))
        errors.push(`Invalid source reference in verification: ${label}`);
    if (v.status === 'verified' && (!isDate(v.verifiedAt) || !nonempty(v.gameVersion) || v.coverage === 'none'))
        errors.push(`Missing verification date, version or scope: ${label}`);
    if (v.coverage === 'complete' && v.status !== 'verified')
        errors.push(`Complete coverage requires verified status: ${label}`);
    return errors;
}
export function freshness(stamp, gameVersion, evaluatedAt, maxAgeDays, requireComplete = true) {
    if (!stamp)
        return 'missing';
    if (stamp.status === 'historical')
        return 'stale';
    if (stamp.status !== 'verified')
        return 'provisional';
    if (!gameVersion || stamp.gameVersion !== gameVersion || !isDate(stamp.verifiedAt) || !isTimestamp(evaluatedAt) || !Number.isFinite(maxAgeDays) || maxAgeDays < 0)
        return 'stale';
    const elapsed = Date.parse(evaluatedAt.slice(0, 10)) - Date.parse(stamp.verifiedAt);
    if (elapsed < 0 || elapsed > maxAgeDays * 86400000)
        return 'stale';
    if (stamp.coverage === 'none' || (requireComplete && stamp.coverage !== 'complete'))
        return 'partial';
    return 'current';
}
/** Validates untrusted decoded JSON without dereferencing malformed records. */
export function validateKnowledge(items, effects, sources) {
    const errors = [];
    if (!Array.isArray(items) || !Array.isArray(effects) || !Array.isArray(sources))
        return ['Catalog arrays required'];
    const sourceIds = new Set();
    for (const s of sources) {
        if (!isObject(s) || !nonempty(s.id) || !nonempty(s.name) || !isHttpsUrl(s.url)) {
            errors.push('Invalid source');
            continue;
        }
        if (sourceIds.has(s.id))
            errors.push('Duplicate source ID: ' + s.id);
        sourceIds.add(s.id);
        if (!inList(s.type, ['official', 'community']) || !isDate(s.retrieved) || (s.revision !== null && !isDate(s.revision)) || !nullableString(s.gameVersion) || !nullableString(s.license))
            errors.push('Invalid source metadata: ' + s.id);
        const r = s.review;
        if (!isObject(r) || !isDate(r.reviewedAt) || !inList(r.authority, ['primary', 'community', 'secondary', 'unknown']) || !nonempty(r.methodology) || !nonempty(r.recency) || !inList(r.reuse, ['facts-and-links-only', 'permission-required', 'unresolved', 'licensed']) || !nonempty(r.notes))
            errors.push('Invalid source review: ' + s.id);
        if (s.type === 'official' && isObject(r) && r.authority !== 'primary')
            errors.push('Invalid official source authority: ' + s.id);
    }
    const ids = new Set();
    const aliases = new Map();
    const itemById = new Map();
    for (const x of items)
        if (isObject(x) && nonempty(x.id))
            itemById.set(x.id, x);
    for (const [i, r] of [...items, ...effects].entries()) {
        if (!isObject(r) || !nonempty(r.id) || !nonempty(r.name)) {
            errors.push('Duplicate or invalid ID: record ' + i);
            continue;
        }
        if (ids.has(r.id))
            errors.push('Duplicate or invalid ID: ' + r.id);
        ids.add(r.id);
        if (!uniqueStrings(r.sourceIds) || !r.sourceIds.length || r.sourceIds.some(s => !sourceIds.has(s)))
            errors.push('Invalid source reference: ' + r.id);
        if (!inList(r.verification, verificationStates) || (r.verifiedAt !== null && !isDate(r.verifiedAt)) || (r.verification === 'verified' && !isDate(r.verifiedAt)))
            errors.push('Missing verification date or invalid status: ' + r.id);
        for (const k of ['identityVerification', 'mechanicsVerification']) {
            errors.push(...validateStamp(r[k], sourceIds, `${r.id}/${k}`));
            if (isObject(r[k]) && isStringList(r[k].sourceIds) && isStringList(r.sourceIds) && r[k].sourceIds.some(s => !r.sourceIds.includes(s)))
                errors.push('Verification source missing from record: ' + r.id);
        }
        if (!uniqueStrings(r.tags) || !uniqueStrings(r.aliases) || !(r.restrictions === null || isStringList(r.restrictions)))
            errors.push('Invalid tags, aliases or restrictions: ' + r.id);
    }
    for (const r of items) {
        if (!isObject(r) || !nonempty(r.id) || !nonempty(r.name))
            continue;
        if (!inList(r.category, categories))
            errors.push('Invalid category: ' + r.id);
        if (![r.family, r.slot, r.weightClass, r.baseId, r.setBonus].every(nullableString) || typeof r.unique !== 'boolean' || !isObject(r.configurations) || !isStringList(r.specialMechanics))
            errors.push('Invalid equipment shape: ' + r.id);
        if (r.baseId !== null && (!nonempty(r.baseId) || !itemById.has(r.baseId) || r.baseId === r.id || itemById.get(r.baseId)?.category !== r.category))
            errors.push('Invalid base: ' + r.id);
        const chain = new Set([r.id]);
        let next = r.baseId;
        while (nonempty(next) && itemById.has(next)) {
            if (chain.has(next)) {
                errors.push('Cyclic base: ' + r.id);
                break;
            }
            chain.add(next);
            next = itemById.get(next)?.baseId;
        }
        if (isStringList(r.aliases))
            for (const a of [r.name, ...r.aliases]) {
                const k = r.category + ':' + normalize(a);
                if (aliases.has(k) && aliases.get(k) !== r.id)
                    errors.push('Conflicting alias: ' + k);
                aliases.set(k, r.id);
            }
        if (isObject(r.configurations))
            for (const [alias, c] of Object.entries(r.configurations)) {
                if (!nonempty(c) || !isStringList(r.aliases) || ![r.name, ...r.aliases].some(a => normalize(a) === alias))
                    errors.push('Invalid configuration alias: ' + r.id);
            }
        if (r.category === 'weapon' && isStringList(r.tags) && r.tags.includes('melee') && r.tags.includes('ranged'))
            errors.push('Conflicting weapon subtypes: ' + r.id);
    }
    for (const r of effects) {
        if (!isObject(r) || !nonempty(r.id))
            continue;
        if (![1, 2, 3, 4].includes(r.star))
            errors.push('Invalid star: ' + r.id);
        if (!uniqueStrings(r.categories) || !r.categories.length || r.categories.some(c => !inList(c, legendaryCategories)))
            errors.push('Invalid compatibility: ' + r.id);
        if (!uniqueStrings(r.prefixes) || !uniqueStrings(r.suffixes) || !uniqueStrings(r.patterns) || !uniqueStrings(r.historicalPatterns) || !nullableString(r.mechanics) || !inList(r.status, ['active', 'retired', 'legacy', 'uncertain']))
            errors.push('Invalid legendary shape: ' + r.id);
        if (r.parameters !== null && (!isObject(r.parameters) || Object.values(r.parameters).some(v => !(nonempty(v) || (typeof v === 'number' && Number.isFinite(v))))))
            errors.push('Invalid mechanics parameters: ' + r.id);
        if (isStringList(r.patterns))
            for (const p of r.patterns) {
                try {
                    new RegExp(p, 'i');
                    if (!p.startsWith('^') || !p.endsWith('$'))
                        errors.push('Invalid pattern (not anchored): ' + r.id);
                }
                catch {
                    errors.push('Invalid pattern: ' + r.id);
                }
            }
        if (isStringList(r.historicalPatterns) && isStringList(r.patterns) && r.historicalPatterns.some(p => !r.patterns.includes(p)))
            errors.push('Historical pattern missing from match patterns: ' + r.id);
        if (isObject(r.mechanicsVerification) && r.mechanicsVerification.coverage === 'complete' && (!nonempty(r.mechanics) || r.restrictions === null))
            errors.push('Complete mechanics requires description and explicit restrictions: ' + r.id);
    }
    return errors;
}
export function validateMetadata(v, sourceIds) {
    if (!isObject(v) || v.schemaVersion !== 2 || !nonempty(v.catalogVersion) || !nonempty(v.mechanicsRevision) || !nullableString(v.gameVersion) || !nullableString(v.gameVersionSourceId) || !isDate(v.researchDate) || !nonempty(v.predecessor) || !inList(v.status, ['provisional', 'verified']) || typeof v.mechanicsVerifiedForCurrentPatch !== 'boolean' || !isStringList(v.notes))
        return ['Invalid catalog metadata'];
    if (v.gameVersion !== null && (!nonempty(v.gameVersionSourceId) || !sourceIds.has(v.gameVersionSourceId) || !isDate(v.gameVersionReleasedAt)))
        return ['Invalid game version provenance'];
    if (v.gameVersion === null && (v.gameVersionSourceId !== null || v.gameVersionReleasedAt !== null))
        return ['Unexpected game version provenance'];
    return [];
}
