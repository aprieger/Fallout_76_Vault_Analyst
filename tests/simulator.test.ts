import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/domain/simulator.js';
import { initialize, activeCatalog } from '../src/server/database.js';
const config = { revisionId: 'synthetic-v1', weaponId: 'demo', modId: null as string | null };

test('selection, trace, reset and rejection', () => {
  const db = initialize(':memory:');
  try {
    const catalog = activeCatalog(db);
    const baseline = simulate(config, catalog);
    const changed = simulate({ ...config, modId: 'demo-upgrade' }, catalog);
    assert.deepEqual(changed.current, { damage: 120, capacity: 15 });
    assert.deepEqual(changed.delta, { damage: 20, capacity: -5 });
    assert.deepEqual(changed.trace.map(t => [t.before,t.after]), [[100,120],[20,15]]);
    assert.deepEqual(simulate(config, catalog), baseline);
    assert.throws(() => simulate({ ...config, modId: 'invalid' }, catalog));
    assert.throws(() => simulate({ ...config, revisionId: 'other' }, catalog));
    const unknown = simulate({ ...config, modId: 'demo-upgrade' }, { ...catalog, baseline: { damage: null, capacity: 20 } });
    assert.equal(unknown.current.damage, null);
    assert.equal(unknown.delta.damage, null);
  } finally { db.close(); }
});
