import { resolveConfiguration } from './configuration.js';
import { comparePistolReferences } from './weapon-reference.js';
import { evaluateBaseReferences } from './weapon-base-reference.js';
import { evaluateEffectReferences, verifyEffectCohort } from './weapon-effect-reference.js';
import { gradeFor, linearPosition } from './scoring.js';
import { finite, requireValid } from './foundation-validation.js';
import { weaponCoverage } from './weapon-evaluation.js';
/** Four separate metrics, each with its own observed peer endpoints. No composite weights,
 * combat interpretation, confidence estimate or claim of independently reviewed anchors. */
export function pistolMetricBands(evidence) {
    requireValid(evidence.archiveSha256 === 'e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606' && Object.keys(evidence.snapshotHashes).sort().join(',') === 'curv,ench,kywd,mgef,omod,perk,weap' && Object.values(evidence.snapshotHashes).every(v => /^[a-f0-9]{64}$/.test(v)), 'Invalid pinned pistol archive/snapshot scope');
    const r = comparePistolReferences(evidence);
    const metrics = ['nominalDamagePerAttack', 'capacity', 'nominalDamagePerMagazine', 'nominalDamagePerAP'];
    const bands = r.calculatedReferences === 6 ? metrics.flatMap(metric => {
        const anchor = r.candidateAnchors.find(a => a.metric === metric);
        if (!anchor)
            return [];
        return [{ metric, lower: anchor.lower, upper: anchor.upper, referenceCount: 6,
                results: r.references.flatMap(ref => ref.standard ? [{ equipmentId: ref.equipmentId, level: ref.level, value: ref.standard[metric],
                        normalizedPosition: linearPosition(ref.standard[metric], anchor.lower.value, anchor.upper.value, 'higher'),
                        metricBand: gradeFor(linearPosition(ref.standard[metric], anchor.lower.value, anchor.upper.value, 'higher')) }] : []) }];
    }) : [];
    return { methodologyId: 'native-pistol-peer-position-7.3.9', status: 'reference-only', productionEligible: false, reviewed: false,
        grade: null, score: null, scope: r.scope, snapshotVersion: r.snapshotVersion, sourceSha256: r.sourceSha256, bands,
        explanation: ['Metric bands use the existing S/A/B/C/D thresholds on a linear position between the six native standard pistol minimum and maximum values.',
            'The endpoints are real snapshot values, not approved combat benchmarks. A D means low position on this particular metric only.',
            'No aggregate weapon grade, configuration grade, runtime DPS, confidence estimate or disposition is implied. Quad projections are excluded from peer anchors and bands.'] };
}
const exact = (stats, key) => {
    const values = stats.filter(s => s.key === key && s.origin === 'export_display').map(s => s.value);
    return values.length > 0 && values.every(v => finite(v) && v >= 0 && v === values[0]) ? values[0] : null;
};
/** Compare display fields as-is. Never apply a modifier to an adjusted export value.
 * Different or matching values do not establish installed modifications. */
export function compareDisplayField(display, native) {
    if (display === null || native === null || !finite(display) || !finite(native) || display < 0 || native < 0)
        return null;
    return { display, native, difference: display - native, ratio: native > 0 ? display / native : null, exactMatch: display === native };
}
export function evaluateInventoryGrading(items, evaluations, base, effects, pistols, baseCohort, effectCohort) {
    const cohort = verifyEffectCohort(items, effectCohort, baseCohort);
    const references = evaluateBaseReferences(base, baseCohort), effectRefs = evaluateEffectReferences(effects, effectCohort, baseCohort), peer = pistolMetricBands(pistols);
    requireValid(references.sourceSha256 === effectRefs.sourceSha256 && references.sourceSha256 === peer.sourceSha256 && references.version === peer.snapshotVersion && references.archiveSha256 === effectRefs.archiveSha256 && references.archiveSha256 === pistols.archiveSha256 && Object.entries(references.snapshotHashes).every(([k, v]) => effectRefs.snapshotHashes[k] === v && pistols.snapshotHashes[k] === v) && pistols.archiveOverrideStatus === 'unverified', 'Evidence scope mismatch');
    const weapons = items.filter(i => i.category === 'weapon');
    requireValid(evaluations.length === weapons.length && weapons.every((w, i) => evaluations[i].itemId === w.id && evaluations[i].intelligence !== undefined), 'Missing or misaligned inventory evaluation');
    const rows = weapons.map((item, index) => {
        const c = resolveConfiguration(item), v = evaluations[index].intelligence;
        const ref = references.references.find(r => r.equipmentId === c.equipmentId && r.level === c.level);
        requireValid(ref, 'Missing exact native template');
        const comparison = { capacity: compareDisplayField(exact(c.stats, 'display_capacity'), ref.directNativeFields.capacityUnits),
            ap: compareDisplayField(exact(c.stats, 'ap_cost'), ref.directNativeFields.unroundedAPField),
            // Compare only the previously supported single-projectile nominal attack model,
            // not an arithmetic sum of unrelated damage channels.
            nominalDamage: compareDisplayField(exact(c.stats, 'damage'), ref.nominalDamagePerAttack) };
        // Capacity is the only peer metric with a directly comparable displayed count.
        // Do not normalize displayed damage or AP as though they were clean native inputs.
        const capacityBand = peer.bands.find(b => b.metric === 'capacity' && b.results.some(r => r.equipmentId === c.equipmentId && r.level === c.level));
        const observedCapacity = exact(c.stats, 'display_capacity');
        const observedCapacityBand = capacityBand && observedCapacity !== null && Number.isSafeInteger(observedCapacity) ? {
            value: observedCapacity, normalizedPosition: linearPosition(observedCapacity, capacityBand.lower.value, capacityBand.upper.value, 'higher'),
            metricBand: gradeFor(linearPosition(observedCapacity, capacityBand.lower.value, capacityBand.upper.value, 'higher')),
            status: 'display-only', grade: null, productionEligible: false
        } : null;
        const findings = c.effects.map(slot => {
            const native = effectRefs.occurrences.find(o => o.equipmentId === c.equipmentId && o.level === c.level && o.slot === slot.slot && o.effectId === slot.effectId);
            requireValid(native, 'Missing exact effect occurrence');
            const projectedFields = native.projections.map(p => ({ field: p.field, nativeBase: p.base, nativeProjection: p.value,
                observedComparison: p.field === 'capacityUnits' ? compareDisplayField(exact(c.stats, 'display_capacity'), p.value) : p.field === 'apCostField' ? compareDisplayField(exact(c.stats, 'ap_cost'), p.value) : null }));
            return { slot: slot.slot, effectId: slot.effectId, staticReferenceMatch: native.staticReferenceMatch, legalCompatibility: null, projectedFields, ownedContribution: null };
        });
        return { equipmentId: c.equipmentId, level: c.level, effects: findings, comparison, observedCapacityBand,
            referenceMetricBands: peer.bands.flatMap(b => b.results.filter(r => r.equipmentId === c.equipmentId && r.level === c.level).map(r => ({ metric: b.metric, metricBand: r.metricBand, normalizedPosition: r.normalizedPosition }))),
            configuration: { grade: v.configuration.grade, score: v.configuration.score, scoreRange: v.configuration.scoreRange, status: v.configuration.status, missingKnowledge: v.configuration.missingKnowledge },
            referenceOnly: true, ownedModsResolved: c.installedModIds !== null, productionEligible: false };
    });
    // Aggregate identical rows instead of exporting identifiers, characters or raw descriptions.
    const groups = new Map();
    for (const row of rows) {
        const key = JSON.stringify(row);
        const old = groups.get(key);
        if (old)
            old.count++;
        else
            groups.set(key, { count: 1, finding: row });
    }
    const counts = { capacityComparisons: rows.filter(r => r.comparison.capacity !== null).length, apComparisons: rows.filter(r => r.comparison.ap !== null).length, nominalDamageComparisons: rows.filter(r => r.comparison.nominalDamage !== null).length,
        rowsWithComparison: rows.filter(r => Object.values(r.comparison).some(x => x !== null)).length, rowsWithReferenceBands: rows.filter(r => r.referenceMetricBands.length > 0).length,
        isolatedFieldProjections: rows.flatMap(r => r.effects).filter(e => e.projectedFields.length > 0).length,
        effectDisplayComparisons: rows.flatMap(r => r.effects).flatMap(e => e.projectedFields).filter(p => p.observedComparison !== null).length,
        referenceMetricBands: peer.bands.reduce((n, b) => n + b.results.length, 0), ownedDisplayCapacityBands: rows.filter(r => r.observedCapacityBand !== null).length, reviewedReferenceGrades: 0 };
    const displayCapacityBandCounts = Object.fromEntries(['S', 'A', 'B', 'C', 'D'].map(b => [b, rows.filter(r => r.observedCapacityBand?.metricBand === b).length]));
    return { schemaVersion: 1, cohort, snapshotVersion: references.version, sourceSha256: references.sourceSha256, productionEligible: false, counts, displayCapacityBandCounts, coverage: weaponCoverage(weapons, evaluations.map(e => e.intelligence)), peer,
        groups: [...groups.entries()].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, v]) => v),
        notes: ['Comparisons are displayed observations against exact-level native templates or isolated single-effect projections. No modifiers are applied to display stats.',
            'Native field values and displayed values may differ in adjustment, rounding or patch; neither matches nor differences establish legal installed configurations.',
            'Display capacity bands apply only to exact-level selected pistol peers; they are descriptive positions of the exported count, not legal or combat grades.',
            'The reference metric bands are not owned grades. Full configuration, build, scenario and marginal effect grades remain governed by reviewed mechanical evidence. No action eligibility is changed.'] };
}
