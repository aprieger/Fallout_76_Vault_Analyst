/** Candidate-only expanded pistol evaluation. No release, scoreCriteria or disposal changes. */
import { assertSafeJson, finite, requireValid } from './foundation-validation.js';
import { candidateCycleDps } from './weapon-models.js';
import { linearPosition } from './scoring.js';
import { resolveConfiguration } from './configuration.js';
const identities = ['10mm-pistol', 'pipe-pistol', '44-pistol', 'western-revolver', 'pipe-revolver', 'single-action-revolver'].map(x => 'weapon:' + x);
const forms = ['00004822', '00024F55', '000CE97D', '00113D6A', '0014831B', '001C7A69'];
const pins = { weap: 'c542b7cb7feb99ea8b93788238a651cb6825bd7f827511cbe1a9976547e0fe6e', omod: 'a0bfd72096a746fefc53420a7615d30262ea87794599418890f179800528f93d', kywd: '0c84f9bedd57e88f08acc5103ca22cff269338dc41dc30a2bb986f9e77232289', curv: '62ea4a15e2b0a7f467a9c6c7dee399d43b5998e8d3ba1c3ddc44a8c6ad8add0c', ench: 'd8fac292fd2f07fda486d4739a9fde15dad815622ad5c9adf56e13649b880dfa', mgef: '9f18f04c5157ca7179baef6da4f4d44ead2ad561ab243629a68901a70c4cbb5a', perk: '438805929522f3c40764383d2932ab2f74e0ae57297e84158808ae161a453fc6' };
const expectedCounts = [{ '00024004': 19, '0002249F': 8, '0002249D': 13, '0005D4D7': 8, '00022499': 7, '0002249C': 5, '00114364': 1 }, { '00024004': 28, '0002249D': 18, '0002249F': 18, '0005D4D7': 9, '00022499': 23, '0002249C': 6 }, { '00024004': 13, '0002249F': 8, '00022499': 6, '0002249D': 11, '00114364': 1 }, { '00024004': 13, '0002249F': 8, '00022499': 4, '0002249D': 9 }, { '00024004': 18, '0002249F': 16, '0002249D': 14, '00022499': 14, '0002249C': 6 }, { '00024004': 12, '0002249F': 8, '0002249D': 5, '00114364': 2 }];
const rec = '00024004', mag = '0005D4D7';
const hex = (x) => /^[0-9A-F]{8}$/.test(x), sha = (x) => /^[0-9a-f]{64}$/.test(x);
const positive = (x) => finite(x) && x > 0;
const sum = (xs) => xs.reduce((a, b) => a + b, 0), product = (xs) => xs.reduce((a, b) => a * b, 1);
const floatBits = (x) => { const b = new DataView(new ArrayBuffer(4)); b.setFloat32(0, x, true); return b.getUint32(0, true); };
const E = (slot, name) => `effect:w:${slot}:${name}`;
const supported = [E(1, 'quad'), E(1, 'executioners'), E(1, 'anti-armor'), E(2, 'last-shot'), E(2, 'vital'), E(2, 'rapid'), E(3, 'swift')];
const commonAssumptions = ['Perfect hits, physical-only, zero resistance, no VATS/criticals, no sneak, no bash, no buffs, no falloff, no early reload, no startup, non-Scorched fixed target.', 'Native root target and slot evidence is not crafting legality. Factory other slots fixed. Linked ammo-health entry 125 is NOT reapplied to ordinary round capacity.', 'Property 106 ADD treated as one operand; duplicate raw float is retained but not summed. Property 28 scales nominal base before additive bonuses. Last Shot adds expected bonus on the final round only; base damage in the additive hypothesis, adjusted shot damage in the compound hypothesis.', 'Native 1.7.28.16 and curve archive pinned; runtime and archive override equivalence unverified.'];
export const corroboration = [{ url: 'https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas', scope: 'Pinned enum and operation layout retrieved by exact blob SHA; not runtime semantics.' }, { url: 'https://fallout.bethesda.net/en-US/news/fallout-76-c-a-m-p-revamp-combat-release-notes-full', date: '2025-09-02', scope: 'Historical +35% Hardened, +50% automatic capacity, -10% reload speed, +100% large magazines, additive Executioner.' }, { url: 'https://nukesdragons.com/fallout-76/db/weapons/10-mm', scope: 'Secondary receiver and magazine property summaries, +25% Vigorous, +35% Hardened, automatic speed .8248. Unpinned.' }, { url: 'https://github.com/SergeyVorobiev/F76Damage', scope: 'Historical 10mm automatic nominal cadence 9.1*speed; no code copied.' }, { url: 'https://nukesdragons.com/fallout-76/db/weapons', scope: 'Secondary rounded factory cadence for bolt weapons, not a current-patch calibration.' }];
function validOp(o, c) {
    requireValid(sha(c.recordHashes[o.record]) && Number.isSafeInteger(o.offset) && o.offset >= 0 && finite(o.value) && Number.isSafeInteger(o.value1Raw) && Number.isSafeInteger(o.value2Raw), 'Invalid native operand');
    const f = o.type === 1 && floatBits(o.value) === o.value1Raw;
    const ok = o.property === 106 ? f && o.function === 2 && o.value >= 0 && o.value <= 1 && (o.value2Raw === 0 || o.value2Raw === o.value1Raw) : [4, 12, 28, 76].includes(o.property) ? f && o.function === 1 && o.value > -1 && o.value <= 3 && o.value2Raw === 0 : o.property === 0 ? f && ((o.function === 0 && positive(o.value)) || (o.function === 1 && o.value > -1)) && o.value2Raw === 0 : o.property === 25 ? o.type === 2 && o.function === 0 && o.value === 1 && o.value1Raw === 1 && o.value2Raw === 1 : o.property === 77 ? o.record === '0080FC13' && o.type === 6 && o.function === 1 && [395905, 395906, 395907, 395908, 395909].includes(o.value1Raw) && o.value2Raw === 0xbe99999a && floatBits(o.value) === o.value2Raw : o.property === 65 ? o.type === 4 && o.function === 2 && [0x7b23c8, 0x1f4425].includes(o.value) && o.value === o.value1Raw && o.value2Raw === 1 : o.property === 94 ? ['00524411', '00524412'].includes(o.record) && o.type === 6 && o.function === 2 && o.value === 25 && o.value1Raw === 0x97341 && o.value2Raw === 0x41c80000 : false;
    requireValid(ok, 'Unsupported native operand');
}
function validate(e) {
    assertSafeJson(e);
    requireValid(e.schemaVersion === 1 && e.version === '1.7.28.16' && e.sourceSha256 === 'd60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed' && e.archiveSha256 === 'e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606' && Object.entries(pins).every(([k, v]) => e.snapshotHashes[k] === v) && e.pistols.map(p => p.equipmentId).join() === identities.join(), 'Wrong expanded evidence pins');
    requireValid(e.rollEvidence.targetSnapshotSha256 === 'ea82a578532de296edf52a83e093c48079f435aa8ffbc43ad3ebb359abc04e26' && e.rollEvidence.executioners.threshold.value === Math.fround(.4) && e.rollEvidence.executioners.bonus === .5 && e.rollEvidence.lastShot.chance.value === 25 && e.rollEvidence.lastShot.bonus === 1 && e.rollEvidence.vital.criticalBonus === .5, 'Invalid roll evidence');
    for (const [name, property, param] of [['quad', 12, 3], ['rapid', 0, .25], ['swift', 76, Math.fround(.15)]]) {
        const effect = e.effects[name];
        requireValid(effect.effectId === E(name === 'quad' ? 1 : name === 'rapid' ? 2 : 3, name) && !effect.blockers.length && effect.attach === ({ quad: '001E32C8', rapid: '004E89A8', swift: '004E89A9' }[name]) && sha(effect.recordHashes[effect.formId]) && effect.operations.filter(o => o.property === property).length === 1 && effect.operations.some(o => o.record === effect.formId && o.property === property && o.type === 1 && o.function === 1 && o.value === param && o.value2 === 0 && o.curve === '00000000'), 'Invalid direct legendary operand');
    }
    requireValid(e.effects['anti-armor'].effectId === E(1, 'anti-armor') && !e.effects['anti-armor'].blockers.length && e.effects['anti-armor'].attach === '001E32C8' && sha(e.effects['anti-armor'].recordHashes[e.effects['anti-armor'].formId]) && e.effects['anti-armor'].operations.some(o => o.property === 94 && o.value === 0x97341 && o.value2 === 0x42480000), 'Invalid armor penetration evidence');
    for (const [i, p] of e.pistols.entries()) {
        requireValid(!p.blocker && p.native.equipmentId === p.equipmentId && p.native.weapon === forms[i] && p.native.productionEligible === false && p.native.grade === null && p.native.ammoPerShot === 1 && p.native.projectiles === 1 && positive(p.native.damageCurvePoint) && Number.isSafeInteger(p.native.capacity) && p.native.capacity > 0 && positive(p.native.nativeAttackDelaySeconds) && positive(p.native.nativeReloadAnimationSeconds) && p.native.nativeSpeed === 1 && p.native.nativeReloadSpeed === 1 && p.native.quadAttachEvidence.matches && p.native.quadAttachEvidence.capacityBonus === 3, 'Invalid pistol scope');
        requireValid(Object.keys(p.defaults).length === Object.keys(p.choices).length && Object.keys(p.choices).length === Object.keys(expectedCounts[i]).length && Object.values(p.defaults).sort().join() === p.native.defaultMods.slice().sort().join(), 'Wrong factory slots');
        for (const [slot, cs] of Object.entries(p.choices)) {
            requireValid(hex(slot) && cs.length === expectedCounts[i][slot] && new Set(cs.map(c => c.root)).size === cs.length && cs.some(c => c.root === p.defaults[slot]) && cs.every(c => hex(c.root) && c.slot === slot && sha(c.rootHash) && typeof c.editorId === 'string'), 'Invalid root set');
            for (const c of cs) {
                if (c.blocker !== null)
                    continue;
                requireValid(c.recordHashes[c.root] === c.rootHash && Object.entries(c.recordHashes).every(([k, v]) => hex(k) && sha(v)) && new Set(c.operations.map(o => o.record + ':' + o.offset)).size === c.operations.length, 'Invalid root trace');
                c.operations.forEach(o => validOp(o, c));
            }
        }
    }
}
/** Explicit alternative stacking hypotheses, not statistical or physical bounds. */
export function percentFactor(values, h) { requireValid(['additive-percent', 'compound-percent'].includes(h) && values.every(x => finite(x) && x > -1), 'Invalid percentage operands'); const v = h === 'additive-percent' ? 1 + sum(values) : product(values.map(x => 1 + x)); requireValid(positive(v), 'Nonpositive combined multiplier'); return v; }
/** Uses the same cycle engine as the previous checkpoint. Different timing families remain labeled. */
function evaluatePair(p, r, m, roll, h, e) {
    const n = p.native, ops = [...r.operations, ...(m?.operations ?? [])];
    const by = (k) => ops.filter(o => o.property === k).map(o => o.value);
    const has = (k) => roll.effects.includes(k);
    if ([0, 4, 25, 28, 106].some(k => by(k).length > 1))
        return null;
    const automatic = by(25).length === 1, rapid = has(E(2, 'rapid')), swift = has(E(3, 'swift')), quad = has(E(1, 'quad'));
    if (rapid && !automatic)
        return null; // speed versus manual or bolt animation interaction remains unknown
    const speed = ops.find(o => o.property === 0);
    let rate, timing;
    if (automatic) {
        if (p.equipmentId !== identities[0] || speed?.function !== 0 || by(4).length)
            return null;
        rate = 9.1 * speed.value * (rapid ? 1.25 : 1);
        timing = 'historical-auto-9.1-times-speed';
    }
    else if (!n.boltActionFlag) {
        if (speed)
            return null;
        rate = 1 / (n.nativeAttackDelaySeconds * percentFactor(by(4), h));
        timing = p.equipmentId === identities[0] ? 'native-manual-delay' : 'raw-pipe-reload-sensitivity';
    }
    else { // Rounded secondary displayed rate is a sensitivity input only; not a decoded bolt or sequential cycle.
        if (speed && speed.function !== 1)
            return null;
        if (speed || by(4).length)
            return null; // no speculative receiver speed scaling on bolt action
        rate = p.equipmentId === identities[4] ? 3.3 : .6;
        timing = n.sequentialReloadKeyword ? 'sequential-reload-raw-field-sensitivity' : p.equipmentId === identities[4] ? 'bolt-pipe-raw-field-sensitivity' : 'bolt-rounded-rate-sensitivity';
    }
    const capacityRaw = n.capacity * percentFactor([...by(12), ...(quad ? [3] : [])], h);
    if (!Number.isSafeInteger(capacityRaw))
        return null;
    const reload = n.nativeReloadAnimationSeconds / percentFactor([...by(76), ...(swift ? [Math.fround(.15)] : [])], h);
    const base = n.damageCurvePoint * percentFactor(by(28), h);
    const exec = has(E(1, 'executioners')) && roll.targetHealthFraction <= e.rollEvidence.executioners.threshold.value ? e.rollEvidence.executioners.bonus : 0;
    const damage = base * (1 + sum(by(106)) + exec);
    const last = has(E(2, 'last-shot')) ? base * e.rollEvidence.lastShot.chance.value / 100 * e.rollEvidence.lastShot.bonus : 0;
    // Additive versus final-shot Last Shot stacking unresolved with damage-changing receivers.
    // Report two interpretations, using the existing hypothesis dimension for disclosure.
    const lastExtra = h === 'compound-percent' && has(E(2, 'last-shot')) ? damage * .25 : last;
    const expectedDamagePerMagazine = damage * capacityRaw + lastExtra;
    const sustainedDps = candidateCycleDps({ kind: 'magazine', damagePerAttack: expectedDamagePerMagazine / capacityRaw, attacksPerSecond: rate, magazine: capacityRaw, reloadSeconds: reload, startupSeconds: 0 });
    return { receiver: r.root, magazine: m?.root ?? null, automatic, timing, capacity: capacityRaw, attacksPerSecond: rate, reloadSeconds: reload, damagePerAttack: damage, expectedDamagePerMagazine, lastShotExpectedBonus: lastExtra, sustainedDps, hypothesis: h, grade: null, productionEligible: false };
}
function evaluateRoll(p, roll, e) {
    requireValid(finite(roll.targetHealthFraction) && roll.targetHealthFraction >= 0 && roll.targetHealthFraction <= 1 && roll.effects.length <= 4 && new Set(roll.effects.map(x => x.split(':')[2])).size === roll.effects.length, 'Invalid roll');
    if (roll.effects.some(x => !supported.includes(x)))
        return null;
    // Only the pinned 10mm roll evidence currently establishes target/attachment links for these effects.
    if (roll.effects.length && p.equipmentId !== identities[0])
        return null;
    const rs = p.choices[rec].filter(c => c.blocker === null), ms = p.choices[mag]?.filter(c => c.blocker === null) ?? [null];
    const alternatives = ['additive-percent', 'compound-percent'].map(h => {
        const candidates = rs.flatMap(r => ms.flatMap(m => { const v = evaluatePair(p, r, m, roll, h, e); return v ? [v] : []; })).sort((a, b) => b.sustainedDps - a.sustainedDps || a.receiver.localeCompare(b.receiver) || String(a.magazine).localeCompare(String(b.magazine)));
        const factory = candidates.find(c => c.receiver === p.defaults[rec] && c.magazine === (p.defaults[mag] ?? null)) ?? null;
        return { hypothesis: h, factory, bestEvaluatedCandidate: candidates[0] ?? null, candidates };
    });
    return { roll, alternatives, globalOptimum: null, definitiveGrade: null, installedGrade: null, productionEligible: false };
}
export function evaluateExpanded(e) {
    validate(e);
    const references = e.pistols.map(p => {
        const result = evaluateRoll(p, { effects: [], targetHealthFraction: 1 }, e);
        return { equipmentId: p.equipmentId, level: p.native.level, native: p.native, defaults: p.defaults, otherSlots: Object.entries(p.choices).filter(([s]) => s !== rec && s !== mag).map(([s, cs]) => ({ slot: s, roots: cs.length, traceSupported: cs.filter(c => c.blocker === null).length, defaultBlocker: cs.find(c => c.root === p.defaults[s])?.blocker ?? null, zeroImpactInScope: cs.filter(c => c.blocker === null && !c.operations.length).map(c => c.root) })), choices: p.choices, result };
    });
    // Independent of inventory, but mixed timing sensitivities do NOT qualify as a role benchmark.
    const peer = references.map(r => ({ equipmentId: r.equipmentId, level: r.level, factoryDps: r.result.alternatives[0].factory?.sustainedDps ?? null, bestDps: r.result.alternatives[0].bestEvaluatedCandidate?.sustainedDps ?? null, timing: r.result.alternatives[0].bestEvaluatedCandidate?.timing ?? null }));
    const values = peer.map(p => p.bestDps);
    const anchor = values.every(positive) ? Math.max(...values) : null;
    const pistol = e.pistols[0];
    const rolls = [{ effects: [E(1, 'quad')], targetHealthFraction: 1 }, { effects: [E(1, 'executioners'), E(2, 'vital')], targetHealthFraction: 1 }, { effects: [E(1, 'executioners'), E(2, 'vital')], targetHealthFraction: .25 }, { effects: [E(1, 'quad'), E(2, 'last-shot')], targetHealthFraction: 1 }, { effects: [E(2, 'rapid')], targetHealthFraction: 1 }, { effects: [E(3, 'swift')], targetHealthFraction: 1 }, { effects: [E(1, 'anti-armor')], targetHealthFraction: 1 }];
    const locked = rolls.map(r => evaluateRoll(pistol, r, e));
    const counterfactuals = rolls.flatMap((roll, i) => roll.effects.map(effect => { const other = evaluateRoll(pistol, { ...roll, effects: roll.effects.filter(x => x !== effect) }, e); return { roll, removedEffect: effect, comparisons: locked[i].alternatives.map((a, j) => { const current = a.bestEvaluatedCandidate?.sustainedDps ?? null, without = other?.alternatives[j].bestEvaluatedCandidate?.sustainedDps ?? null; return { hypothesis: a.hypothesis, withEffect: current, withoutEffect: without, delta: current === null || without === null ? null : current - without, percent: current === null || without === null || without === 0 ? null : 100 * (current - without) / without, legalMarginal: null }; }) }; }));
    return { schemaVersion: 1, status: 'expanded-sensitivity-candidate', snapshotVersion: e.version, sourceSha256: e.sourceSha256, archiveSha256: e.archiveSha256, archiveOverrideStatus: 'unverified', productionEligible: false, grade: null, assumptions: commonAssumptions, corroboration, rollEvidence: e.rollEvidence, enchantmentEvidence: e.enchantmentEvidence, references, locked, counterfactuals, peerBenchmark: { status: 'sensitivity-only-not-calibrated', population: peer, lower: 0, upper: anchor, unit: 'damage_per_second', candidatePositions: anchor === null ? [] : peer.map(p => ({ equipmentId: p.equipmentId, position: linearPosition(p.bestDps, 0, anchor, 'higher'), grade: null })), warning: 'Mixed timing hypotheses (rounded bolt rate; raw 10-second pipe and sequential reload fields) cannot certify cross-weapon rankings or grades.' }, blockers: ['COBJ/attachment dependency legality, ammo conversion/prime and other blocked roots, cross-slot stacking and factory-default verification for pipe grip.', 'Automatic 9.1 nominal rate extrapolated from historical source; bolt and sequential timing not resolved.', 'Capacity/reload stacking and ammo-health entry interaction unverified; two alternate hypotheses not exhaustive physical bounds. The compound hypothesis also uses a final-damage Last Shot bonus, so differences do not isolate a single mechanism.', 'Last Shot stacking unresolved; no live-patch verification, independent calibration or approved benchmark.'] };
}
/** General inventory is not bound to the acceptance cohort. Only exact canonical roll and level match, never inferred installed mods. */
export function expandedInventory(items, e, mode) {
    validate(e);
    const groups = new Map();
    for (const item of items.filter(i => i.category === 'weapon')) {
        const c = resolveConfiguration(item);
        const effects = c.effects.map(x => x.effectId);
        const key = JSON.stringify([c.equipmentId, c.level, effects]);
        const p = e.pistols.find(x => x.equipmentId === c.equipmentId && x.native.level === c.level);
        const valid = item.stars !== null && item.effects.length === effects.length && item.stars === effects.length && effects.every((id, i) => id !== null && c.effects[i].slot === i + 1 && id.startsWith(`effect:w:${i + 1}:`)) && !c.unresolved.some(x => x === 'invalid_or_duplicate_effect' || x === 'star_count' || x.startsWith('effect_slot_'));
        const old = groups.get(key + ':' + valid);
        if (old) {
            old.count++;
            continue;
        }
        const result = p && valid ? evaluateRoll(p, { effects: effects, targetHealthFraction: 1 }, e) : null;
        groups.set(key + ':' + valid, { equipmentId: c.equipmentId, level: c.level, effects, count: 1, result, reason: result && result.alternatives.some(a => a.candidates.length) ? null : !valid ? 'unresolved_or_incomplete_roll' : !p ? 'unsupported_exact_identity_or_level' : 'unsupported_complete_roll_or_timing' });
    }
    const rows = [...groups.values()].sort((a, b) => JSON.stringify([a.equipmentId, a.level, a.effects, a.reason]).localeCompare(JSON.stringify([b.equipmentId, b.level, b.effects, b.reason])));
    const total = sum(rows.map(r => r.count)), scoped = sum(rows.filter(r => r.reason === null).map(r => r.count));
    return { mode, weaponRows: total, rowsWithScopedCandidates: scoped, definitiveOptimizedPotentialGrades: 0, definitiveInstalledGrades: 0, provisionalFullGrades: 0, reviewedReferenceGrades: 0, unsupportedRows: total - scoped, target: mode === 'acceptance' ? 55 : null, productionEligible: false, groups: rows };
}
