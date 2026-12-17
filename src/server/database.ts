import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import type { Catalog, StatKey, Stats } from '../domain/simulator.js';

export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  return db;
}
export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try { const result = fn(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
export function migrate(db: DatabaseSync, directory = resolve('db/migrations')): void {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, checksum TEXT NOT NULL, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
  const files = readdirSync(directory).filter(f => /^\d+.*\.sql$/.test(f)).sort();
  const versions = new Set<number>();
  for (const file of files) {
    const version = Number(file.split('_')[0]);
    if (!Number.isSafeInteger(version) || versions.has(version)) throw new Error('Invalid migration version');
    versions.add(version);
    const sql = readFileSync(resolve(directory, file), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    transaction(db, () => {
      const prior = db.prepare('SELECT checksum FROM schema_migrations WHERE version = ?').get(version);
      if (prior) {
        if (prior.checksum !== checksum) throw new Error('Applied migration checksum changed');
        return;
      }
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations(version, checksum) VALUES (?, ?)').run(version, checksum);
    });
  }
}
export const SYNTHETIC_REVISION = 'synthetic-v1';
export function seed(db: DatabaseSync): void {
  transaction(db, () => {
    if (db.prepare('SELECT 1 FROM data_revisions WHERE revision_id = ?').get(SYNTHETIC_REVISION)) return;
    const r = SYNTHETIC_REVISION;
    db.prepare('INSERT INTO data_revisions(revision_id,manifest_hash,status,active) VALUES (?,?,?,?)')
      .run(r, 'synthetic-fixture-v1', 'synthetic', 1);
    db.prepare('INSERT INTO evidence VALUES (?,?,?,?,?,?)').run(r, 'fixture', 'Local synthetic fixture', 'synthetic', 'Demo only', 'No game mechanics verified');
    const stat = db.prepare('INSERT INTO stat_definitions VALUES (?,?,?,?,?,?)');
    stat.run(r, 'damage', 'Damage per shot', 'points', 0, 'higher');
    stat.run(r, 'capacity', 'Magazine capacity', 'rounds', 0, 'higher');
    db.prepare('INSERT INTO weapons VALUES (?,?,?,?,?,?)').run(r, 'demo', 'Training Prototype', 'Synthetic', 'Standard', 'fixture');
    db.prepare('INSERT INTO weapon_levels VALUES (?,?,?,?)').run(r, 'demo', 1, JSON.stringify({ damage: 100, capacity: 20 }));
    db.prepare('INSERT INTO mods VALUES (?,?,?,?,?,?)').run(r, 'demo-upgrade', 'Training Upgrade', 'ordinary', 'ordinary', 'fixture');
    const op = db.prepare('INSERT INTO mod_operations VALUES (?,?,?,?,?,?,?,?)');
    op.run(r, 'demo-upgrade', 0, 'damage', 'add', 20, 'card', null);
    op.run(r, 'demo-upgrade', 1, 'capacity', 'add', -5, 'card', null);
    db.prepare('INSERT INTO compatibility VALUES (?,?,?,?,?)').run(r, 'demo', 'demo-upgrade', 'allowed', 'fixture');
  });
}
export function getCatalog(db: DatabaseSync, revisionId: string, weaponId: string): Catalog | undefined {
  const row = db.prepare(`SELECT w.name, l.level, l.stats_json, r.status FROM weapons w
    JOIN weapon_levels l USING(revision_id, weapon_id)
    JOIN data_revisions r USING(revision_id)
    WHERE w.revision_id = ? AND w.weapon_id = ? ORDER BY l.level LIMIT 1`).get(revisionId, weaponId);
  if (!row || row.status !== 'synthetic') return undefined;
  const mods = db.prepare(`SELECT m.mod_id, m.name, c.decision FROM mods m JOIN compatibility c
    USING(revision_id,mod_id) WHERE c.revision_id = ? AND c.weapon_id = ? AND m.kind = 'ordinary' ORDER BY m.mod_id`)
    .all(revisionId, weaponId);
  const operations = db.prepare(`SELECT o.stat_key,o.operation,o.value,m.name FROM mod_operations o
    JOIN mods m USING(revision_id,mod_id) WHERE o.revision_id = ? AND o.mod_id = ? ORDER BY o.ordinal`);
  return {
    revisionId, weaponId, status: 'synthetic', name: String(row.name), level: Number(row.level),
    baseline: JSON.parse(String(row.stats_json)) as Stats,
    mods: mods.map(m => ({
      id: String(m.mod_id), name: String(m.name), decision: m.decision as 'allowed' | 'denied' | 'unknown',
      operations: operations.all(revisionId, String(m.mod_id)).map(o => ({
        stat: o.stat_key as StatKey, operation: 'add', value: Number(o.value), source: String(o.name)
      }))
    }))
  };
}
export function activeCatalog(db: DatabaseSync): Catalog {
  const row = db.prepare(`SELECT w.revision_id,w.weapon_id FROM weapons w JOIN data_revisions r USING(revision_id)
    WHERE r.active = 1 ORDER BY w.weapon_id LIMIT 1`).get();
  const catalog = row && getCatalog(db, String(row.revision_id), String(row.weapon_id));
  if (!catalog) throw new Error('No active synthetic catalog');
  return catalog;
}
export function initialize(path: string): DatabaseSync {
  const db = openDatabase(path);
  try { migrate(db); seed(db); return db; } catch (error) { db.close(); throw error; }
}
