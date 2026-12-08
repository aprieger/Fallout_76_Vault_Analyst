export const recommendations = ['KEEP', 'TRADE', 'REVIEW', 'PROTECTED', 'SCRAP_CANDIDATE'];
export const emptyControl = () => ({ protected: false, favorite: false, collection: false, tradeHold: false, reviewed: false, disposalIntent: false, override: null });
export const newState = (snapshotId) => ({ schemaVersion: 1, snapshotId, controls: {}, checklists: [], history: [] });
const fail = (s) => { throw Error(s); };
const assertTime = (at) => { if (!Number.isFinite(Date.parse(at)) || new Date(at).toISOString() !== at)
    fail('Expected ISO UTC timestamp with milliseconds'); };
const own = (o, k) => Object.hasOwn(o, k);
const controlKeys = Object.keys(emptyControl());
export function validateAction(a) { if (!a || !controlKeys.includes(a.key) || (a.key === 'override' ? a.value !== null && (typeof a.value !== 'string' || !['KEEP', 'TRADE', 'REVIEW'].includes(a.value)) : typeof a.value !== 'boolean') || (a.note !== undefined && typeof a.note !== 'string'))
    fail('Invalid action or prohibited override'); }
export function queues(items, evaluations, state) {
    const byId = new Map(evaluations.map(e => [e.itemId, e]));
    if (byId.size !== evaluations.length || new Set(items.map(i => i.id)).size !== items.length)
        fail('Duplicate row/evaluation ID');
    if (items.some(i => !i.id.startsWith(state.snapshotId + ':')) || evaluations.some(e => !items.some(i => i.id === e.itemId)))
        fail('Snapshot mismatch or orphan evaluation');
    return items.filter(i => byId.has(i.id)).map(item => { if (!item.id.startsWith(state.snapshotId + ':'))
        fail('Snapshot mismatch'); const evaluation = byId.get(item.id); const control = own(state.controls, item.id) ? state.controls[item.id] : emptyControl(); const hardProtected = evaluation.recommendation === 'PROTECTED' || item.recommendation === 'PROTECTED' || !!(item.flags.favorite || item.flags.isTransferLocked || item.flags.isQuestItem || item.flags.isSharedQuestItem); const protectedItem = hardProtected || control.protected || control.favorite || control.collection || control.tradeHold; const effective = protectedItem ? 'PROTECTED' : control.override ?? (evaluation.recommendation === 'SCRAP_CANDIDATE' ? 'REVIEW' : evaluation.recommendation); return { snapshotId: state.snapshotId, item, evaluation, automated: evaluation.recommendation, effective, control, hardProtected, protected: protectedItem, checklists: state.checklists.filter(c => c.entries.some(e => e.itemId === item.id && e.status !== 'removed')).map(c => c.id) }; }).sort((a, b) => a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0);
}
export const dimensions = (e) => [e.combat, e.trade, e.collectibility, e.utility, e.setContribution, ...Object.values(e.buildCompatibility)];
export function filterQueues(rows, f = {}, sort = 'id') { return rows.filter(r => (f.recommendation === undefined || r.effective === f.recommendation) && (f.character === undefined || r.item.character === f.character) && (f.location === undefined || r.item.location === f.location) && (f.category === undefined || r.item.category === f.category) && (f.stars === undefined || r.item.stars === f.stars) && (f.minConfidence === undefined || r.evaluation.confidence >= f.minConfidence) && (f.reviewed === undefined || r.control.reviewed === f.reviewed) && (f.protected === undefined || r.protected === f.protected) && (f.profile === undefined || own(r.evaluation.buildCompatibility, f.profile)) && (f.dimension === undefined || dimensions(r.evaluation).some(d => f.dimension === 'known' ? d.value !== null : d.value === null))).sort((a, b) => { const av = sort === 'confidence' ? a.evaluation.confidence : sort === 'name' ? a.item.originalName : sort === 'stars' ? a.item.stars : a.item.id; const bv = sort === 'confidence' ? b.evaluation.confidence : sort === 'name' ? b.item.originalName : sort === 'stars' ? b.item.stars : b.item.id; const cmp = av === null ? bv === null ? 0 : 1 : bv === null ? -1 : av < bv ? -1 : av > bv ? 1 : 0; return cmp || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0); }); }
export const counts = (rows, field) => Object.fromEntries(recommendations.map(k => [k, rows.filter(r => r[field] === k).length]));
function audit(s, itemId, type, previous, next, at, note = '') { assertTime(at); s.history.push({ id: `decision-${s.history.length + 1}`, snapshotId: s.snapshotId, itemId, type, previous: structuredClone(previous), next: structuredClone(next), note, at, schemaVersion: 1 }); }
export function bulkControls(s, rows, ids, a, at, preview = false) { validateAction(a); assertTime(at); rows = queues(rows.map(r => r.item), rows.map(r => r.evaluation), s); const next = structuredClone(s); const results = []; for (const id of [...new Set(ids)].sort()) {
    const row = rows.find(r => r.item.id === id && r.snapshotId === s.snapshotId);
    if (!row) {
        results.push({ itemId: id, status: 'rejected', reason: 'Missing item in snapshot' });
        continue;
    }
    const old = own(next.controls, id) ? next.controls[id] : emptyControl();
    if (old[a.key] === a.value) {
        results.push({ itemId: id, status: 'skipped', reason: 'Already set' });
        continue;
    }
    if (a.key === 'override' && a.value !== null && row.protected) {
        results.push({ itemId: id, status: 'rejected', reason: 'Protected item' });
        continue;
    }
    next.controls[id] = { ...old, [a.key]: a.value };
    audit(next, id, a.key, old[a.key], a.value, at, a.note);
    results.push({ itemId: id, status: 'success', reason: 'Validated' });
} if (!preview)
    refreshChecklists(next, rows, at); return { state: preview ? s : next, results, duplicates: ids.length - new Set(ids).size, counts: Object.fromEntries(['success', 'skipped', 'rejected'].map(k => [k, results.filter(r => r.status === k).length])) }; }
// A full evaluation signature deliberately invalidates confirmation on any evidence/context change.
const signature = (r) => { const { evaluatedAt, context, ...evidence } = r.evaluation; const { evaluatedAt: ignored, ...versionContext } = context; return JSON.stringify([r.item, evidence, versionContext, r.control]); };
export function createChecklist(s, rows, name, at, character = null, description = '', kind = 'review') { assertTime(at); if (typeof name !== 'string' || !name.trim() || !rows.length || kind !== 'review' || (character !== null && !rows.some(r => r.item.character === character)))
    fail('Production scrap checklist unavailable or missing scope'); const next = structuredClone(s); const e = rows[0].evaluation; next.checklists.push({ schemaVersion: 1, id: `checklist-${s.checklists.length + 1}`, name, description, character, snapshotId: s.snapshotId, kind, createdAt: at, modifiedAt: at, catalogRevision: e.catalogRevision, rulesetVersion: e.rulesetVersion, entries: [] }); return next; }
export function checklistAction(s, rows, checklistId, ids, action, at, preview = false) {
    assertTime(at);
    if (!['add', 'remove', 'review', 'confirm', 'complete', 'skip', 'revalidate'].includes(action))
        fail('Invalid checklist action');
    rows = queues(rows.map(r => r.item), rows.map(r => r.evaluation), s);
    const next = structuredClone(s);
    const c = next.checklists.find(x => x.id === checklistId);
    if (!c || c.snapshotId !== s.snapshotId)
        return fail('Unknown checklist or snapshot');
    const results = [];
    for (const id of [...new Set(ids)].sort()) {
        const r = rows.find(x => x.item.id === id && x.snapshotId === s.snapshotId);
        let e = c.entries.find(x => x.itemId === id);
        const old = e ? structuredClone(e) : null;
        let reason = '';
        let status;
        const eligible = !!r && (!c.character || r.item.character === c.character) && c.kind === 'review';
        const fresh = eligible && r.evaluation.catalogRevision === c.catalogRevision && r.evaluation.rulesetVersion === c.rulesetVersion;
        if (action === 'add') {
            if (!fresh)
                reason = 'Missing, out of scope, or scrap disabled';
            else if (e && e.status !== 'removed')
                reason = 'Already present';
            else {
                status = 'pending';
                if (!e) {
                    e = { itemId: id, status, signature: signature(r) };
                    c.entries.push(e);
                }
            }
        }
        else if (!e)
            reason = 'Not a checklist member';
        else if (action === 'remove')
            status = 'removed';
        else if (['removed', 'completed', 'skipped'].includes(e.status))
            reason = 'Terminal entry';
        else if (action === 'skip')
            status = 'skipped';
        else if (!fresh || r.protected && (action === 'confirm' || action === 'complete' || action === 'revalidate')) {
            status = 'blocked';
            reason = 'Missing, protected, changed revision, or scrap disabled';
        }
        else if (action === 'revalidate') {
            status = 'pending';
        }
        else if (e.signature !== signature(r)) {
            status = 'blocked';
            reason = 'Evidence or controls changed; revalidate';
        }
        else if (action === 'review' && e.status === 'pending')
            status = 'reviewed';
        else if (action === 'confirm' && e.status === 'reviewed')
            status = 'confirmed';
        else if (action === 'complete' && e.status === 'confirmed')
            status = 'completed';
        else
            reason = 'Invalid or repeated transition';
        if (status && e) {
            e.status = status;
            e.reason = reason || undefined;
            if (action === 'revalidate' || action === 'add')
                e.signature = signature(r);
            if (JSON.stringify(old) !== JSON.stringify(e)) {
                audit(next, id, `checklist:${c.id}:${action}`, old, e, at, reason);
                c.modifiedAt = at;
                results.push({ itemId: id, status: 'success', reason: reason || status });
                continue;
            }
        }
        results.push({ itemId: id, status: reason === 'Already present' || reason === 'Terminal entry' ? 'skipped' : 'rejected', reason });
    }
    return { state: preview ? s : next, results, duplicates: ids.length - new Set(ids).size, counts: Object.fromEntries(['success', 'skipped', 'rejected'].map(k => [k, results.filter(r => r.status === k).length])) };
}
export function refreshChecklists(s, rows, at) { assertTime(at); const current = queues(rows.map(r => r.item), rows.map(r => r.evaluation), s); for (const c of s.checklists)
    for (const e of c.entries) {
        if (['completed', 'removed', 'skipped', 'blocked'].includes(e.status))
            continue;
        const r = current.find(x => x.item.id === e.itemId);
        if (!r || c.kind !== 'review' || r.evaluation.catalogRevision !== c.catalogRevision || r.evaluation.rulesetVersion !== c.rulesetVersion || e.signature !== signature(r) || r.protected && e.status === 'confirmed') {
            const old = structuredClone(e);
            e.status = 'blocked';
            e.reason = 'Missing item, changed evidence or controls; explicit revalidation required';
            c.modifiedAt = at;
            audit(s, e.itemId, `checklist:${c.id}:blocked`, old, e, at, e.reason);
        }
    } return s; }
export function reconcile(previous, current) { return previous.map(p => ({ previousId: p.item.id, candidates: current.filter(c => c.item.catalogId !== null && c.item.catalogId === p.item.catalogId && JSON.stringify(c.item.effects.map(e => e.canonicalId)) === JSON.stringify(p.item.effects.map(e => e.canonicalId))).map(c => c.item.id), status: 'manual-review' })); }
export function cleanupReport(rows, s, at, detailed = false, selection = {}) { assertTime(at); if (selection.checklistId && !s.checklists.some(c => c.id === selection.checklistId))
    fail('Unknown checklist'); const selectedChecklists = s.checklists.filter(c => !selection.checklistId || c.id === selection.checklistId); const membership = new Set(selectedChecklists.flatMap(c => c.entries.filter(e => e.status !== 'removed').map(e => e.itemId))); if (selection.checklistId)
    rows = rows.filter(r => membership.has(r.item.id)); if (selection.ids)
    rows = rows.filter(r => selection.ids.includes(r.item.id)); const rowIds = new Set(rows.map(r => r.item.id)); const checklistEntries = (c) => c.entries.filter(e => (!selection.ids || selection.ids.includes(e.itemId)) && (!selection.scoped || rowIds.has(e.itemId))); const tally = (xs) => Object.fromEntries([...new Set(xs)].sort().map(x => [x, xs.filter(y => y === x).length])); const weight = (key) => ({ knownSubtotal: rows.reduce((n, r) => n + (r.item.stats[key] !== null && r.item.stats[key] !== undefined && r.item.quantity !== null ? r.item.stats[key] * r.item.quantity : 0), 0), unknownRecords: rows.filter(r => r.item.stats[key] == null || r.item.quantity === null).length }); return { schemaVersion: 1, applicationVersion: '0.5.0', generatedAt: at, snapshotId: detailed ? s.snapshotId : 'redacted', catalogRevisions: [...new Set(rows.map(r => r.evaluation.catalogRevision))], rulesetVersions: [...new Set(rows.map(r => r.evaluation.rulesetVersion))], communityRevisions: [...new Set(rows.map(r => r.evaluation.versions?.community ?? 'unpublished'))], mechanicsRevisions: [...new Set(rows.map(r => r.evaluation.mechanicsRevision).filter(Boolean))], gameVersions: [...new Set(rows.map(r => r.evaluation.context.gameVersion))], importGameVersions: [...new Set(rows.map(r => r.evaluation.context.importGameVersion))], records: rows.length, characterScope: detailed ? [...new Set(rows.map(r => r.item.character))] : { characters: new Set(rows.map(r => r.item.character)).size, selection: selection.scoped || selection.checklistId || selection.ids ? 'filtered' : 'all evaluated' }, automated: counts(rows, 'automated'), effective: counts(rows, 'effective'), reviewed: rows.filter(r => r.control.reviewed).length, protected: rows.filter(r => r.protected).length, overrides: rows.filter(r => r.control.override !== null).length, quantity: rows.reduce((n, r) => n + (r.item.quantity ?? 0), 0), unknownQuantityRecords: rows.filter(r => r.item.quantity === null).length, weight: weight('weight'), stashWeight: weight('weightInStash'), category: tally(rows.map(r => r.item.category)), location: tally(rows.map(r => r.item.location)), knownScores: rows.flatMap(r => dimensions(r.evaluation)).filter(d => d.value !== null).length, unknownScores: rows.flatMap(r => dimensions(r.evaluation)).filter(d => d.value === null).length, exclusionsByReason: tally(rows.flatMap(r => r.evaluation.scrapBlockers)), compatibility: tally(rows.flatMap(r => r.evaluation.compatibility.map(c => c.status))), checklists: selectedChecklists.map(c => ({ kind: c.kind, status: checklistEntries(c).some(e => e.status === 'blocked') ? 'requires-review' : checklistEntries(c).some(e => ['pending', 'reviewed', 'confirmed'].includes(e.status)) ? 'open' : checklistEntries(c).length ? 'closed' : 'empty', progress: tally(checklistEntries(c).map(e => e.status)), blockedReasons: tally(checklistEntries(c).filter(e => e.status === 'blocked').map(e => e.reason ?? 'Revalidation required')), ...(detailed ? { id: c.id, name: c.name, entries: checklistEntries(c).map(({ signature, ...e }) => e) } : {}) })), warnings: ['Production scrap disabled. All in-game actions are manual. Completion is user reported. Weight is not guaranteed freed.'], ...(detailed ? { rows: rows.map(r => ({ item: r.item, automated: r.automated, effective: r.effective, control: r.control, evaluation: r.evaluation, checklists: r.checklists })) } : {}) }; }
