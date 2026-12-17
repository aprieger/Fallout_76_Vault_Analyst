import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { initialize } from './database.js';
import { createApi, validHost, json } from './api.js';

const db = initialize(process.env.F76_DB_PATH ?? 'data/simulator.sqlite');
const api = createApi(db);
const dev = process.argv.includes('--dev');
const vite = dev ? await (await import('vite')).createServer({
  server: { middlewareMode: true, hmr: false }, appType: 'spa'
}) : undefined;
const root = resolve('dist');
const mime: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    if (!validHost(req.headers.host)) return json(res, 403, { error: { code: 'HOST', message: 'Invalid host' } });
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    if (pathname.startsWith('/api/')) return await api(req, res);
    if (vite) return vite.middlewares(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: { code: 'METHOD', message: 'Method not allowed' } });
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep)) return json(res, 403, { error: { code: 'PATH', message: 'Invalid path' } });
    let data: Buffer;
    try { data = await readFile(file); } catch { return json(res, 404, { error: { code: 'NOT_FOUND', message: 'File not found' } }); }
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    if (!res.headersSent) json(res, 500, { error: { code: 'INTERNAL', message: 'Request failed' } });
    else res.end();
  }
});
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT');
server.listen(port, '127.0.0.1', () => {
  const address = server.address();
  console.log('Simulator listening on http://127.0.0.1:' + (typeof address === 'object' && address ? address.port : port));
});
function shutdown() {
  server.close(() => { db.close(); void vite?.close(); });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
