import { resolveConfiguration } from './configuration.js';
import { requireValid } from './foundation-validation.js';
const combat = new Set(['basePotential', 'configuration', 'builds', 'scenarios', 'effectContributions']);
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const cardKeys = ['$ATTACKMODE', '$CAPACITY', '$APCost', '$ROF', '$speed', '$CONSUMPTION', '$dmg'];
export function weaponResearchWorklist(items, analysis) {
    const { report, detail } = analysis;
    requireValid(items.every(i => i.category === 'weapon') && new Set(items.map(i => i.id)).size === items.length && detail.length === items.length && new Set(detail.map(d => d.itemId)).size === items.length, 'Invalid research population');
    const byId = new Map(items.map(i => [i.id, i]));
    const byGap = new Map(report.gaps.map(g => [g.key, g]));
    const groups = new Map();
    for (const d of detail) {
        requireValid(byId.has(d.itemId), 'Invalid research item');
        for (const key of d.gapKeys) {
            const g = byGap.get(key);
            requireValid(!!g, 'Unknown gap key');
            const id = JSON.stringify([g.subjectId, g.property]);
            const row = groups.get(id) ?? { subjectId: g.subjectId, property: g.property, criticalKeys: new Set(), keys: new Set(), items: new Set(), combat: false, actions: false };
            row.keys.add(key);
            row.items.add(d.itemId);
            if (g.severity === 'critical')
                row.criticalKeys.add(key);
            row.combat ||= g.blockedDimensions.some(x => combat.has(x));
            row.actions ||= g.blockedActions.length > 0;
            groups.set(id, row);
        }
    }
    const tasks = [...groups.values()].map(g => ({ subjectId: g.subjectId, property: g.property, scopeCount: g.keys.size, criticalScopeCount: g.criticalKeys.size, affectedWeapons: g.items.size, combatRelevant: g.combat, actionRelevant: g.actions, newlyGradableWeapons: null })).sort((a, b) => Number(b.combatRelevant) - Number(a.combatRelevant) || b.affectedWeapons - a.affectedWeapons || b.criticalScopeCount - a.criticalScopeCount || cmp(a.subjectId, b.subjectId) || cmp(a.property, b.property));
    const modes = { automatic: 0, 'semi-automatic': 0, 'single-fire': 0, other: 0, unknown: 0 };
    const weapons = new Map();
    for (const item of items) {
        const c = resolveConfiguration(item);
        modes[c.fireMode ?? 'unknown']++;
        if (c.equipmentId)
            weapons.set(c.equipmentId, (weapons.get(c.equipmentId) ?? 0) + 1);
    }
    return { schemaVersion: 1, population: items.length, productionEligible: false, observedFireModes: modes, cardPresence: Object.fromEntries(cardKeys.map(k => [k, items.filter(i => i.cardEntries.some(c => c.text === k)).length])), weaponFrequency: [...weapons].map(([equipmentId, records]) => ({ equipmentId, records })).sort((a, b) => b.records - a.records || cmp(a.equipmentId, b.equipmentId)), effectFrequency: report.researchFrequency, scopeCount: report.gaps.length, combatScopeCount: report.gaps.filter(g => g.blockedDimensions.some(x => combat.has(x))).length, actionOnlyScopeCount: report.gaps.filter(g => !g.blockedDimensions.some(x => combat.has(x)) && g.blockedActions.length > 0).length, taskCount: tasks.length, tasks, notes: ['Grouped by subject and property; exact scopes still need independent review.', 'Affected weapon counts are deduplicated per task, not predicted grade unlocks.', 'Card presence is not verified mechanics; single-fire does not imply semi-automatic.', 'No raw rows, card values, characters or instance identifiers are emitted.'] };
}
