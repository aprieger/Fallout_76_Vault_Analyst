import { freshness, isTimestamp } from './knowledge.js';
import { projectClaims, resolveScopedCompatibility } from './knowledge-claims.js';
import { resolveConfiguration } from './configuration.js';
import { canonicalJson } from './snapshot-evaluation.js';
import { ordered, requireValid } from './foundation-validation.js';
const conventional = new Set(['weapon', 'armor', 'power_armor']);
const equipmentCategories = new Set([...conventional, 'underarmor', 'chassis', 'protective_apparel']);
export const isEvaluationEquipment = (i) => [4, 8].includes(i.stats.filterFlag ?? -1) || i.category === 'protective_apparel';
const blank = () => ({ records: 0, matchedEquipment: 0, effectOccurrences: 0, matchedEffects: 0, fourStarOccurrences: 0, definitiveConfigurationGrades: 0, conventionalCombatApplicable: 0 });
const disposal = ['TRADE', 'SELL', 'SCRIP', 'SCRAP_CANDIDATE'];
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const ctx = (category, slot, level, role = 'unresolved') => `${category}/slot:${slot ?? 'none-or-unresolved'}/level:${level ?? 'unknown'}/role:${role}`;
/** Never infer a full grade from one frequently occurring claim. No calibrated criterion graph exists in 7.2. */
export function analyzeKnowledgeGaps(items, registry, bundle, asOf) {
    requireValid(isTimestamp(asOf) && new Set(items.map(i => i.id)).size === items.length, 'Invalid gap-report input');
    const patch = bundle?.sources.patch ?? null, patchVersion = patch?.status === 'confirmed' ? patch.gameVersion : null;
    const projection = bundle ? projectClaims(bundle, registry, asOf, patchVersion) : [];
    const scopeMap = new Map((bundle?.claims.scopes ?? []).map(s => [s.id, s]));
    const equipmentMap = new Map(registry.equipment.map(e => [e.id, e])), effectsMap = new Map(registry.effects.map(e => [e.id, e]));
    const gaps = new Map(), counts = new Map(), freq = new Map();
    const detail = [];
    let matchedEquipment = 0, matchedEffects = 0, effectOccurrences = 0, fourStarOccurrences = 0, conventionalCount = 0;
    const usableBySubject = new Map(), candidateBySubject = new Map();
    for (const p of projection) {
        const map = p.usable ? usableBySubject : candidateBySubject;
        const a = map.get(p.claim.subjectId) ?? [];
        a.push(p);
        map.set(p.claim.subjectId, a);
    }
    const scopeApplies = (s, e, f, category, level, variant) => s.category === category && (s.equipmentId === null || s.equipmentId === e?.id) && (s.effectId === null || s.effectId === f?.id) && (s.star === null || s.star === f?.star) && (s.equipmentSlot === null || s.equipmentSlot === e?.slot) && s.requiredTags.every(t => !!e?.tags.includes(t)) && (s.levelMin === null || level !== null && level >= s.levelMin && level <= s.levelMax) && (s.variantId === null || s.variantId === variant) && s.contextId === 'general' && s.referenceId === null && s.roleId === null;
    for (const item of items) {
        if (!isEvaluationEquipment(item))
            continue;
        const category = equipmentCategories.has(item.category) ? item.category : 'unresolved';
        const config = resolveConfiguration(item);
        const e = config.equipmentId ? equipmentMap.get(config.equipmentId) : undefined;
        const combat = conventional.has(category);
        const relevantDimensions = combat ? ['basePotential', 'configuration', 'builds', 'scenarios'] : category === 'chassis' ? ['organization'] : ['utility'];
        const contextId = ctx(category, e?.slot ?? null, config.level);
        const keys = new Set();
        const add = (spec, occurrences = 1) => { const k = canonicalJson([spec.subjectId, spec.property, spec.contextId]); const old = gaps.get(k); if (old) {
            old.occurrences += occurrences;
            old.items.add(item.id);
            old.blockedDimensions = ordered([...old.blockedDimensions, ...spec.blockedDimensions]);
            old.blockedActions = ordered([...old.blockedActions, ...spec.blockedActions]);
            old.prerequisites = ordered([...old.prerequisites, ...spec.prerequisites]);
            if (old.reason !== spec.reason)
                old.reason = ordered([...old.reason.split(' | '), spec.reason]).join(' | ');
            for (const c of spec.relatedCandidateIds ?? [])
                old.candidates.add(c);
        }
        else
            gaps.set(k, { ...spec, key: k, occurrences, items: new Set([item.id]), candidates: new Set(spec.relatedCandidateIds ?? []) }); keys.add(k); };
        const spec = (subjectId, property, reason, severity = 'high', blockedDimensions = relevantDimensions, blockedActions = [], prerequisites = ['live_patch_confirmed'], context = contextId, relatedCandidateIds = []) => ({ subjectId, property, contextId: context, severity, blockedDimensions, blockedActions, prerequisites, reason, relatedCandidateIds });
        const related = (subjectId, property, f) => ordered((candidateBySubject.get(subjectId) ?? []).filter(p => p.claim.reviewStatus === 'pending' && (!property || p.claim.property === property) && scopeApplies(scopeMap.get(p.claim.scopeId), e, f, category, config.level, config.variantId)).map(p => p.id));
        const has = (subjectId, property, f, expected) => (usableBySubject.get(subjectId) ?? []).some(p => p.claim.property === property && (expected === undefined || p.claim.value === expected) && scopeApplies(scopeMap.get(p.claim.scopeId), e, f, category, config.level, config.variantId));
        const c = counts.get(category) ?? blank();
        counts.set(category, c);
        c.records++;
        if (combat) {
            c.conventionalCombatApplicable++;
            conventionalCount++;
        }
        if (e) {
            c.matchedEquipment++;
            matchedEquipment++;
        }
        if (!patchVersion || !patch?.confirmedAt || Date.parse(asOf) - Date.parse(patch.confirmedAt) > (bundle?.sources.maxAgeDays ?? 90) * 86400000 || Date.parse(asOf) < Date.parse(bundle.sources.publicationAsOf))
            add(spec('knowledge:patch', 'live_patch_confirmed', 'Current live build/version or freshness not confirmed', 'critical', ['basePotential', 'configuration', 'builds', 'scenarios', 'utility', 'trade', 'crafting'], disposal, [], 'all-equipment'));
        // Exporter does not establish the import patch. This is distinct from the current target patch.
        add(spec('import:patch', 'import_patch_attribution', 'Exporter does not identify the original game patch', 'critical', [], disposal, [], 'all-equipment'));
        if (!e)
            add(spec('equipment:unresolved', 'equipment_identity', 'Canonical singleton equipment identity unresolved', 'critical', relevantDimensions, disposal, [], ctx(category, null, null)));
        else if (freshness(e.identityVerification, patchVersion, asOf, bundle?.sources.maxAgeDays ?? 90) !== 'current')
            add(spec(e.id, 'identity_verification', 'Legacy identity stamp is not complete current-patch evidence', 'critical', relevantDimensions, disposal));
        if (item.issues.length)
            add(spec('import:validation', 'record_validation', 'Imported record has unresolved validation observations', 'critical', relevantDimensions, disposal, [], ctx(category, null, null)));
        const subject = e?.id ?? 'equipment:unresolved';
        for (const field of config.unresolved.filter(x => x !== 'equipment_identity' && !x.startsWith('effect_slot_'))) {
            // A chassis is organizational; no conventional combat or mod grading required.
            if (category === 'chassis' && ['installed_mods', 'intrinsic_mechanics', 'stat_adjustment_state', 'variant', 'level'].includes(field))
                continue;
            add(spec(subject, field, `Configuration observation unresolved: ${field}`, field === 'star_count' || field === 'invalid_or_duplicate_effect' ? 'critical' : 'high', relevantDimensions, disposal, ['equipment_identity', 'exporter_semantics']));
        }
        if (combat) {
            // No full formula or reference configuration certified: even a valid partial stat is not a grade.
            add(spec(subject, 'base_mechanical_profile', 'No complete reviewed category-specific base model and legal reference configuration', 'high', relevantDimensions, [], ['live_patch_confirmed', 'configuration_legal', 'base_stat_provenance', 'verified_formula']));
            const baseProperty = category === 'weapon' ? 'damage' : 'resistance';
            if (!has(subject, baseProperty) || config.fingerprint === null)
                add(spec(subject, baseProperty, 'Verified base statistic and exact legal configuration not established', 'high', relevantDimensions, [], ['live_patch_confirmed', 'configuration_legal', 'base_stat_provenance'], contextId, related(subject, baseProperty)));
            add(spec('benchmark:' + category, 'role_benchmark', 'No calibrated production scoring benchmark/role criterion graph', 'high', relevantDimensions, [], ['verified_reference_configurations', 'approved_scenario_assumptions', 'validated_methodology']));
        }
        else if (category === 'underarmor' || category === 'protective_apparel') {
            if (!has(subject, 'utility_mechanics_known', undefined, true))
                add(spec(subject, 'utility_mechanics_known', 'Specialized utility model not established', 'high', ['utility'], ['TRADE', 'SELL', 'SCRIP', 'SCRAP_CANDIDATE']));
        }
        // Exact action properties remain distinct from demand, learning opportunity, and action policy.
        for (const [property, dimension, action] of [['trade_eligible', 'trade', 'TRADE'], ['learning_eligible', 'crafting', 'SCRAP_CANDIDATE'], ['sell_eligible', 'trade', 'SELL'], ['scrip_eligible', 'crafting', 'SCRIP']]) {
            if (!has(subject, property) || config.fingerprint === null)
                add(spec(subject, property, 'Exact current-configuration eligibility not established', 'critical', [dimension], [action], ['live_patch_confirmed', 'configuration_legal', 'binding_and_route_verification']));
        }
        for (const slot of config.effects) {
            const f = slot.effectId ? effectsMap.get(slot.effectId) : undefined;
            const eid = f?.id ?? 'effect:unresolved';
            // Declared missing slots count as gaps, not actual matched occurrences.
            const observed = item.effects.filter(x => x.slot === slot.slot).length;
            const fc = ctx(category, null, null, `effect-slot-${slot.slot}`);
            const compatibilityContext = ctx(category, e?.slot ?? null, config.level, `effect-slot-${slot.slot}/equipment:${e?.id ?? 'unresolved'}`);
            if (observed > 0) {
                effectOccurrences += observed;
                c.effectOccurrences += observed;
                if (f) {
                    matchedEffects += observed;
                    c.matchedEffects += observed;
                    const fk = canonicalJson([f.id, category, slot.slot]);
                    const n = freq.get(fk) ?? { effectId: f.id, category, slot: slot.slot, occurrences: 0, items: new Set() };
                    n.occurrences += observed;
                    n.items.add(item.id);
                    freq.set(fk, n);
                }
                if (slot.slot === 4) {
                    fourStarOccurrences += observed;
                    c.fourStarOccurrences += observed;
                }
            }
            if (!f)
                add(spec(eid, 'effect_identity', 'Legendary slot missing, ambiguous or unresolved', 'critical', relevantDimensions, disposal, [], fc), Math.max(1, observed));
            else if (freshness(f.identityVerification, patchVersion, asOf, bundle?.sources.maxAgeDays ?? 90) !== 'current')
                add(spec(eid, 'identity_verification', 'Effect identity stamp is not complete current-patch evidence', 'critical', relevantDimensions, disposal, ['live_patch_confirmed'], fc), Math.max(1, observed));
            const compatibility = bundle ? resolveScopedCompatibility(bundle, projection, e, f, slot.slot, { level: config.level, variantId: config.variantId, contextId: null, referenceId: null }) : null;
            if (compatibility?.status !== 'compatible')
                add(spec(eid, 'compatibility', compatibility?.conflict ? 'Reviewed compatibility conflict' : compatibility?.status === 'incompatible' ? 'Catalog or reviewed compatibility contradiction' : 'No approved applicable compatibility claim', 'critical', relevantDimensions, disposal, ['live_patch_confirmed', 'equipment_identity', 'effect_identity', 'configuration_scope'], compatibilityContext, related(eid, 'compatibility', f)), Math.max(1, observed));
            // Scope is category and slot; specific equipment exceptions are separate compatibility work.
            for (const property of ['activation_known', 'stacking_known', 'mechanical_parameters']) {
                if (property === 'mechanical_parameters' || !has(eid, property, f, true))
                    add(spec(eid, property, property === 'mechanical_parameters' ? 'Complete mechanical parameter set and validated formula not established' : 'Activation/stacking rule requires review', 'high', ['configuration', 'builds', 'scenarios', 'effectContributions'], [], ['live_patch_confirmed', 'compatibility', 'verified_formula'], fc, related(eid, undefined, f)), Math.max(1, observed));
            }
            if (slot.slot === 4)
                add(spec(eid, 'fourth_star_interactions', 'Fourth-star behavior and interactions require individual configuration review', 'high', ['configuration', 'effectContributions'], [], ['live_patch_confirmed', 'compatibility', 'activation_known', 'stacking_known'], fc, related(eid, undefined, f)), Math.max(1, observed));
        }
        // Malformed out-of-range slots remain visible without counting them as matched effects.
        for (const x of item.effects.filter(x => ![1, 2, 3, 4].includes(x.slot))) {
            effectOccurrences++;
            c.effectOccurrences++;
            add(spec('effect:unresolved', 'invalid_slot', 'Effect slot outside supported range', 'critical', relevantDimensions, disposal, [], ctx(category, null, null)));
        }
        detail.push({ itemId: item.id, character: item.character, location: item.location, equipmentId: e?.id ?? null, category, gapKeys: [...keys].sort(compare) });
    }
    const severityOrder = { critical: 0, high: 1, normal: 2 };
    const records = [...gaps.values()].map(g => ({ key: g.key, subjectId: g.subjectId, property: g.property, contextId: g.contextId, severity: g.severity, occurrences: g.occurrences, distinctItemCount: g.items.size, blockedDimensions: ordered(g.blockedDimensions), blockedActions: ordered(g.blockedActions), prerequisites: ordered(g.prerequisites), reason: g.reason, relatedCandidateIds: ordered(g.candidates), newlyEvaluableItems: null })).sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity] || compare(a.key, b.key));
    const report = { schemaVersion: 1, asOf, patchStatus: patch?.status ?? 'unconfirmed', gameVersion: patchVersion, inventoryRecords: items.length, evaluatedEquipment: detail.length, matchedEquipment, effectOccurrences, matchedEffects, distinctMatchedEffects: new Set([...freq.values()].map(x => x.effectId)).size, fourStarOccurrences, conventionalEquipment: conventionalCount, definitiveConfigurationGrades: 0, gradeCoverage: conventionalCount ? 0 : null, byCategory: Object.fromEntries([...counts].sort(([a], [b]) => compare(a, b))), distinctGapCount: records.length, criticalGapCount: records.filter(g => g.severity === 'critical').length, relatedPendingClaims: ordered(records.flatMap(g => g.relatedCandidateIds)).length, gaps: records,
        researchFrequency: [...freq.values()].map(x => ({ effectId: x.effectId, category: x.category, slot: x.slot, occurrences: x.occurrences, distinctItemCount: x.items.size })).sort((a, b) => b.occurrences - a.occurrences || compare(a.effectId, b.effectId) || compare(a.category, b.category)),
        notes: ['Aggregate only: canonical catalog IDs and counts, no raw export rows, character names or instance IDs.', 'Severity first, then stable key. Newly evaluable item count is unknown until a reviewed criterion/dependency graph exists; frequency is a separate research-priority signal, not grade coverage.', 'Prerequisites are research tasks, not automatically satisfied game claims. No positive/negative quality judgment is implied by a missing claim.', 'All production V2 grades disabled; SELL/SCRIP shadow-only and production scrap disabled.'] };
    return { report, detail: detail.sort((a, b) => compare(a.itemId, b.itemId)) };
}
