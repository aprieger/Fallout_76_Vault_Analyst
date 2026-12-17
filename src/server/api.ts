import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DatabaseSync } from 'node:sqlite';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { activeCatalog, getCatalog } from './database.js';
import { simulate } from '../domain/simulator.js';

const configuration = z.strictObject({
  revisionId: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  weaponId: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  modId: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/).nullable()
});
export function validHost(host: string | undefined): boolean {
  return !!host && /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(host);
}
export function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(body));
}
function failure(res: ServerResponse, status: number, code: string, message: string): void {
  json(res, status, { error: { code, message } });
}
async function readBody(req: IncomingMessage): Promise<unknown> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    const buf = Buffer.from(chunk);
    size += buf.length;
    if (size > 4096) throw new Error('Body too large');
    chunks.push(buf);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
export function createApi(db: DatabaseSync) {
  const token = randomBytes(32).toString('hex');
  return async function api(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (!validHost(req.headers.host)) return failure(res, 403, 'HOST', 'Invalid host');
    const origin = req.headers.origin;
    if (origin !== undefined && origin !== 'http://' + req.headers.host)
      return failure(res, 403, 'ORIGIN', 'Invalid origin');
    const path = (req.url ?? '').split('?')[0];
    if (req.method === 'GET' && path === '/api/session') return json(res, 200, { token });
    if (req.method === 'GET' && path === '/api/weapons') return json(res, 200, [activeCatalog(db)]);
    if (req.method === 'GET' && path === '/api/revisions') return json(res, 200,
      db.prepare('SELECT revision_id, status, active FROM data_revisions ORDER BY created_at DESC').all());
    if (req.method === 'POST' && path === '/api/simulate') {
      const supplied = req.headers['x-session-token'];
      if (!origin || typeof supplied !== 'string' || !/^[a-f0-9]{64}$/.test(supplied) ||
          !timingSafeEqual(Buffer.from(supplied), Buffer.from(token)))
        return failure(res, 403, 'SESSION', 'A local session token and origin are required');
      if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json')
        return failure(res, 415, 'CONTENT_TYPE', 'Expected application/json');
      let body: unknown;
      try { body = await readBody(req); } catch { return failure(res, 400, 'BODY', 'Invalid or oversized JSON'); }
      const parsed = configuration.safeParse(body);
      if (!parsed.success) return failure(res, 400, 'VALIDATION', 'Invalid configuration fields');
      const catalog = getCatalog(db, parsed.data.revisionId, parsed.data.weaponId);
      if (!catalog) return failure(res, 404, 'CATALOG', 'Unknown revision or weapon');
      try { return json(res, 200, simulate(parsed.data, catalog)); }
      catch { return failure(res, 422, 'CONFIGURATION', 'Mod is unavailable for this weapon'); }
    }
    failure(res, 404, 'NOT_FOUND', 'Endpoint not found');
  };
}
