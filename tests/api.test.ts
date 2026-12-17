import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { initialize } from '../src/server/database.js';
import { createApi } from '../src/server/api.js';

test('local API validates host, origin, token and configuration', async () => {
  const db = initialize(':memory:');
  const api = createApi(db);
  const server = createServer((req,res) => { void api(req,res); });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = 'http://127.0.0.1:' + address.port;
  try {
    assert.equal((await fetch(base + '/api/weapons', { headers: { origin: 'https://example.com' } })).status, 403);
    const token = (await (await fetch(base + '/api/session')).json() as { token: string }).token;
    const headers = { origin: base, 'x-session-token': token, 'content-type': 'application/json' };
    const config = { revisionId: 'synthetic-v1', weaponId: 'demo', modId: 'demo-upgrade' };
    const post = (body: unknown, h: Record<string,string> = headers) =>
      fetch(base + '/api/simulate', { method: 'POST', headers: h, body: JSON.stringify(body) });
    assert.equal((await post(config, { 'content-type': 'application/json' })).status, 403);
    assert.equal((await post(config, { ...headers, origin: 'http://evil.test' })).status, 403);
    assert.equal((await post({ ...config, sql: 'SELECT' })).status, 400);
    assert.equal((await post({ ...config, weaponId: '../file' })).status, 400);
    assert.equal((await post({ ...config, weaponId: 'missing' })).status, 404);
    assert.equal((await post({ ...config, modId: 'missing' })).status, 422);
    const response = await post(config);
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json() as { current: unknown }).current, { damage: 120, capacity: 15 });
  } finally {
    await new Promise<void>((resolve,reject) => server.close(err => err ? reject(err) : resolve()));
    db.close();
  }
});
