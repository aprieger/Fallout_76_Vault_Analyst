/** Scoped sensitivity only; shared magazine arithmetic, no grading or disposal paths. */
import { candidateCycleDps } from './weapon-models.js';
import { percentFactor } from './weapon-expanded.js';
import { assertSafeJson, requireValid, finite } from './foundation-validation.js';
import { resolveConfiguration } from './configuration.js';
const REC = '00024004', MAG = '0005D4D7';
const ids = ['railway-rifle', 'submachine-gun', '10mm-submachine-gun', 'light-machine-gun', 'hunting-rifle', 'lever-action-rifle'].map(x => 'weapon:' + x);
const forms = ['000FE268', '0015B043', '0010DB0F', '0007CAB1', '0004F46A', '00110E32'];
const sha = (s) => /^[0-9a-f]{64}$/.test(s), hex = (s) => /^[0-9A-F]{8}$/.test(s);
export const contexts = [{ healthFraction: 1, healthPoints: 300, targetHealth: 1, caps: 29000, addictions: 0, conditionRatio: 1, onslaughtStacks: 0 }, { healthFraction: .2, healthPoints: 60, targetHealth: .25, caps: 29000, addictions: 5, conditionRatio: 2, onslaughtStacks: 9 }];
const curveIds = { bloodied: '006C2D58', juggernauts: '006C2D59', aristocrats: '006C2D5A', junkies: '006C2D5B', polished: '008F159F' };
const inactiveReasons = { vital: 'no critical hits', lucky: 'no VATS critical charge', inertial: 'no kills or AP-limited attacks; native APViaKill and catalog description', intelligence: 'no SPECIAL-derived player perks/buffs', perception: 'no accuracy or VATS constraints', bashers: 'no bash attacks', ghosts: 'no sneak or defensive mechanics', stalkers: 'no sneak or accuracy constraints', nimble: 'stationary; no movement-dependent attacks', 'anti-armor': 'zero target resistance' };
const supported = new Set(['quad', 'rapid', 'swift', 'executioners', 'last-shot', 'two-shot', 'furious', ...Object.keys(inactiveReasons), ...Object.keys(curveIds)]);
const positive = (x) => finite(x) && x > 0;
export function curveSensitivity(points, x) {
    requireValid(finite(x) && points.length > 0 && points.every((p, i) => finite(p.x) && finite(p.y) && p.y >= 0 && (i === 0 || p.x > points[i - 1].x)), 'Invalid curve');
    const exact = points.find(p => p.x === x);
    if (exact)
        return exact.y;
    for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        if (x > a.x && x < b.x)
            return a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x);
    }
    return null; // no extrapolation or clamp assumption
}
export function validateBallistic(e) {
    assertSafeJson(e);
    requireValid(e.schemaVersion === 1 && e.version === '1.7.28.16' && e.sourceSha256 === 'd60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed' && e.archiveSha256 === 'e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606' && e.references.length === ids.length, 'Wrong snapshot scope');
    requireValid(e.locked.executioners.threshold.value === Math.fround(.4) && e.locked.executioners.bonus === .5 && e.locked.lastShot.chance.value === 25 && e.locked.lastShot.bonus === 1, 'Invalid conditional inputs');
    for (const [name, property, value] of [['quad', 12, 3], ['rapid', 0, .25], ['swift', 76, Math.fround(.15)], ['vital', 90, .5], ['two-shot', 106, .75], ['two-shot', 51, 1]]) {
        const f = e.effects[name];
        requireValid(f && !f.blockers.length && f.operations.filter(o => o.property === property && o.value === value).length === 1, 'Unexpected native effect parameter');
    }
    for (const [name, id] of Object.entries(curveIds)) {
        const f = e.effects[name];
        requireValid(f && !f.blockers.length && f.curves.length === 1 && f.curves[0].formId === id && sha(f.curves[0].curveSha256), 'Missing effect curve');
        curveSensitivity(f.curves[0].points, f.curves[0].points[0].x);
    }
    for (const [i, r] of e.references.entries()) {
        requireValid(r.equipmentId === ids[i] && r.weapon === forms[i] && sha(r.weaponSha256) && r.grade === null && r.productionEligible === false && r.channel.channel === 'CVT0' && positive(r.channel.point) && sha(r.channel.curveSha256) && r.raw.projectiles === 1 && r.raw.ammoUnitsPerAttack === 1 && Number.isSafeInteger(r.raw.capacityUnits) && positive(r.raw.capacityUnits) && positive(r.raw.speed) && positive(r.raw.reloadSpeed) && positive(r.raw.reloadAnimationSeconds) && positive(r.raw.attackDelaySeconds), 'Invalid reference');
        for (const [s, cs] of Object.entries(r.choices)) {
            requireValid(hex(s) && new Set(cs.map(c => c.root)).size === cs.length && cs.some(c => c.root === r.defaults[s]), 'Invalid roots');
            for (const c of cs) {
                requireValid(hex(c.root) && sha(c.rootHash) && c.slot === s, 'Invalid root');
                if (c.blocker !== null)
                    continue;
                requireValid(c.recordHashes[c.root] === c.rootHash && new Set(c.operations.map(o => o.record + ':' + o.offset)).size === c.operations.length && c.operations.every(o => sha(c.recordHashes[o.record]) && finite(o.value) && [0, 4, 12, 25, 28, 65, 76, 77, 94, 106].includes(o.property)), 'Invalid operations');
            }
        }
    }
}
function effectName(id) { return id.split(':').at(-1); }
function effectBonus(e, n, c) {
    const x = { bloodied: c.healthFraction, juggernauts: c.healthPoints, aristocrats: c.caps, junkies: c.addictions, polished: c.conditionRatio };
    if (n in curveIds) {
        const p = curveSensitivity(e.effects[n].curves[0].points, x[n]);
        return p === null ? null : p / 100;
    }
    if (n === 'two-shot')
        return .75; // aggregate bonus hypothesis, not a per-projectile multiplier
    if (n === 'furious')
        return c.onslaughtStacks * .05; // historical publisher fixed-stack sensitivity only
    return n === 'executioners' && c.targetHealth <= e.locked.executioners.threshold.value ? e.locked.executioners.bonus : 0;
}
function candidate(r, rc, mc, effects, c, h, e) {
    const ops = [...rc.operations, ...(mc?.operations ?? [])];
    const by = (k) => ops.filter(o => o.property === k).map(o => o.value);
    const has = (x) => effects.includes(x);
    const n = r.raw;
    if ([0, 4, 25, 28, 106].some(k => by(k).length > 1) || r.fixedBlockers.length || r.templateTraceBlockers.some(x => x !== 'keyword_null_operation_unresolved'))
        return null;
    const automatic = Boolean(n.flags & 32768) || by(25).length === 1, bolt = Boolean(n.flags & 4194304), seq = Boolean(n.flags & 33554432);
    const speedOp = ops.find(o => o.property === 0);
    let speed = n.speed, rate, timing;
    if (speedOp) {
        if (speedOp.function === 0)
            speed = speedOp.value;
        else if (speedOp.function === 2)
            speed += speedOp.value;
        else
            return null;
    }
    if (automatic) {
        if (bolt || seq || by(4).length)
            return null;
        rate = 9.1 * speed * (has('rapid') ? 1.25 : 1);
        timing = 'historical-auto-9.1-times-native-speed';
    }
    else if (bolt || seq) {
        if (speedOp || by(4).length || has('rapid'))
            return null;
        rate = r.equipmentId === ids[4] ? .3 : .5;
        timing = seq ? 'sequential-raw-reload-sensitivity' : 'bolt-rounded-rate-sensitivity';
    }
    else {
        if (speedOp || has('rapid'))
            return null;
        rate = 1 / (n.attackDelaySeconds * percentFactor(by(4), h));
        timing = 'manual-native-delay-sensitivity';
    }
    const rawCapacity = n.capacityUnits * percentFactor([...by(12), ...(has('quad') ? [3] : [])], h);
    if (!Number.isSafeInteger(rawCapacity) || rawCapacity <= 0 || !positive(rate))
        return null;
    const reload = n.reloadAnimationSeconds / (n.reloadSpeed * percentFactor([...by(76), ...(has('swift') ? [Math.fround(.15)] : [])], h));
    const base = r.channel.point * percentFactor(by(28), h);
    const bonuses = effects.map(x => effectBonus(e, x, c));
    if (bonuses.some(x => x === null))
        return null;
    const damage = base * (1 + by(106).reduce((a, b) => a + b, 0) + bonuses.reduce((a, b) => a + b, 0));
    const last = has('last-shot') ? .25 * (h === 'additive-percent' ? base : damage) : 0;
    const dps = candidateCycleDps({ kind: r.equipmentId === ids[3] ? 'heavy-magazine' : 'magazine', damagePerAttack: damage + last / rawCapacity, attacksPerSecond: rate, magazine: rawCapacity, reloadSeconds: reload, startupSeconds: 0 });
    return { receiver: rc.root, magazine: mc?.root ?? null, automatic, timing, capacity: rawCapacity, attacksPerSecond: rate, reloadSeconds: reload, damagePerAttack: damage, projectilesPerAttack: has('two-shot') ? 2 : 1, projectileDamageDistribution: has('two-shot') ? 'unresolved-aggregate-perfect-hits-only' : null, lastShotExpectedBonus: last, expectedDamagePerMagazine: damage * rawCapacity + last, sustainedDps: dps, grade: null, productionEligible: false };
}
export function evaluateBallisticRoll(r, roll, c, e) {
    requireValid(roll.length <= 4 && new Set(roll.map(x => x.split(':')[2])).size === roll.length && Object.values(c).every(finite) && c.healthFraction >= 0 && c.healthFraction <= 1 && c.targetHealth >= 0 && c.targetHealth <= 1 && c.healthPoints >= 0 && c.caps >= 0 && c.addictions >= 0 && c.conditionRatio >= 0 && Number.isSafeInteger(c.onslaughtStacks) && c.onslaughtStacks >= 0 && c.onslaughtStacks <= 9, 'Invalid scenario or roll');
    const names = roll.map(effectName);
    if (roll.some((id, i) => !r.effects.includes(id) || !supported.has(names[i])))
        return null;
    const rs = r.choices[REC].filter(x => x.blocker === null), ms = r.choices[MAG]?.filter(x => x.blocker === null) ?? [null];
    return { roll, scenario: c, inactiveEffects: names.filter(n => n in inactiveReasons).map(n => ({ effectId: e.effects[n].effectId, reason: inactiveReasons[n] })), alternatives: ['additive-percent', 'compound-percent'].map(h => { const candidates = rs.flatMap(rc => ms.flatMap(mc => { const v = candidate(r, rc, mc, names, c, h, e); return v ? [v] : []; })).sort((a, b) => b.sustainedDps - a.sustainedDps || a.receiver.localeCompare(b.receiver) || String(a.magazine).localeCompare(String(b.magazine))); return { hypothesis: h, factory: candidates.find(x => x.receiver === r.defaults[REC] && x.magazine === (r.defaults[MAG] ?? null)) ?? null, best: candidates[0] ?? null, candidates }; }), globalOptimum: null, grade: null, productionEligible: false };
}
export function evaluateBallistic(e, items = null, mode = 'general') {
    validateBallistic(e);
    const references = e.references.map(r => ({ equipmentId: r.equipmentId, level: r.level, ownedRecords: r.ownedRecords, native: r, result: evaluateBallisticRoll(r, [], contexts[0], e) }));
    const isolated = e.references.flatMap(r => ['bloodied', 'juggernauts', 'aristocrats', 'junkies', 'polished', 'quad', 'rapid', 'swift', 'executioners', 'last-shot', 'two-shot', 'furious'].flatMap(n => contexts.map(c => ({ equipmentId: r.equipmentId, effect: n, result: evaluateBallisticRoll(r, [e.effects[n].effectId], c, e) }))));
    const grouped = new Map();
    for (const item of items ?? []) {
        if (item.category !== 'weapon')
            continue;
        const c = resolveConfiguration(item);
        const effects = c.effects.map(x => x.effectId);
        const valid = item.stars !== null && item.effects.length === effects.length && item.stars === effects.length && effects.every((id, i) => id !== null && c.effects[i].slot === i + 1 && id.startsWith(`effect:w:${i + 1}:`)) && !c.unresolved.some(x => x === 'invalid_or_duplicate_effect' || x === 'star_count' || x.startsWith('effect_slot_'));
        const k = JSON.stringify([c.equipmentId, c.level, effects, valid]);
        const old = grouped.get(k);
        if (old) {
            old.count++;
            continue;
        }
        const r = e.references.find(x => x.equipmentId === c.equipmentId && x.level === c.level);
        const scenarios = r && valid ? contexts.map(ctx => evaluateBallisticRoll(r, effects, ctx, e)) : [];
        const ok = scenarios.some(v => v?.alternatives.some(a => a.candidates.length));
        grouped.set(k, { equipmentId: c.equipmentId, level: c.level, effects, count: 1, scenarios, reason: ok ? null : !valid ? 'unresolved_roll' : !r ? 'outside_exact_reference_scope' : 'unsupported_roll_or_timing' });
    }
    const groups = [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
    const total = groups.reduce((n, r) => n + r.count, 0), scoped = groups.filter(r => r.reason === null).reduce((n, r) => n + r.count, 0);
    const counterfactuals = groups.filter(g => g.reason === null).flatMap(g => { const r = e.references.find(x => x.equipmentId === g.equipmentId && x.level === g.level); return g.scenarios.flatMap(s => s ? s.roll.map(id => { const cf = evaluateBallisticRoll(r, s.roll.filter(x => x !== id), s.scenario, e); return { equipmentId: g.equipmentId, roll: s.roll, scenario: s.scenario, removedEffect: id, comparisons: s.alternatives.map((a, i) => { const withDps = a.best?.sustainedDps ?? null, withoutDps = cf?.alternatives[i].best?.sustainedDps ?? null; return { hypothesis: a.hypothesis, withDps, withoutDps, delta: withDps === null || withoutDps === null ? null : withDps - withoutDps, legalMarginal: null }; }) }; }) : []); });
    return { schemaVersion: 1, status: 'primary-channel-sensitivity-only', productionEligible: false, grade: null, snapshotVersion: e.version, sourceSha256: e.sourceSha256, archiveSha256: e.archiveSha256, assumptions: ['Fixed factory other slots, primary ballistic channel only, stationary ideal hits on fixed-health target, no kills, resistance, criticals, VATS, sneak, bash, player buffs, falloff or startup; no claim of full attack damage. Railway intrinsic stagger not decoded; SMG null keyword operation unverified. Inactive effects excluded only in this declared sensitivity.', 'Auto 9.1 times native speed is a historical hypothesis (rounded secondary rates corroborate); hunting .3/s and lever .5/s are secondary rounded inputs, full reload sequence unverified.', 'Additive versus compound capacity/reload and Last Shot hypotheses retained; no extra core-health capacity applied. Noninteger capacity candidates abstain.', 'Health points, fraction, caps, addictions and condition are declared hypothetical actor values, not owned state; curve interpolation linear sensitivity only. Damage bonuses additive once; conditional activation and runtime stacking not approved. Polished assumes equipped on player and matching worn keyword (native conditions 828 GetIsPlayer and 682 WornHasKeyword). No condition degradation during the cycle.', 'Static target/slot checks and child-slot differences are not COBJ crafting legality. Furious uses fixed 0/9 stacks at historical 5% per stack; no accumulation, decay or reset model. Two Shot uses aggregate +75% once and reports two projectiles; hit distribution and mitigation remain unknown. Crippling common perk includes an attack-damage entry and remains unsupported.'], references, isolated, counterfactuals, effectEvidence: e.effects, corroboration: [{ url: 'https://fallout.bethesda.net/en-US/news/fallout-76-ghoul-within-release-notes', scope: 'Historical Furious 5% per stack and +9 max stacks; native entry 190 is 9, raw entry 189 parameter 0.01 is not itself a 5% runtime coefficient.' }, { url: 'https://fallout.fandom.com/wiki/Fallout_76_legendary_weapon_effects', scope: 'Secondary Two Shot +75% and extra projectile; aggregate primary-channel hypothesis only.' }, { url: 'https://nukesdragons.com/fallout-76/db/weapons', scope: 'Rounded timing corroboration, not pinned runtime evidence.' }, { url: 'https://github.com/TES5Edit/TES5Edit/blob/063dd7521543617a84bfb998fe2664d6ed3aa59a/Core/wbDefinitionsFO76.pas', scope: 'Pinned property, condition and perk-entry labels.' }], cohort: items ? { mode, weaponRows: total, rowsWithScopedPrimaryChannelCandidates: scoped, unsupportedRows: total - scoped, definitiveOptimizedPotentialGrades: 0, definitiveInstalledGrades: 0, productionEligible: false, groups } : null };
}
