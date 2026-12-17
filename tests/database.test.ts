import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabase, migrate, seed, activeCatalog, transaction } from '../src/server/database.js';

test('migrations and seed are idempotent with foreign keys enabled', () => {
  const db = openDatabase(':memory:');
  try {
    migrate(db); seed(db); migrate(db); seed(db);
    assert.equal(db.prepare('PRAGMA foreign_keys').get()?.foreign_keys, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM data_revisions').get()?.n, 1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM mod_operations').get()?.n, 2);
    assert.equal(activeCatalog(db).baseline.damage, 100);
    assert.throws(() => db.prepare('INSERT INTO weapon_levels VALUES (?,?,?,?)').run('missing','demo',1,'{}'));
    assert.throws(() => db.prepare('INSERT INTO compatibility VALUES (?,?,?,?,?)')
      .run('synthetic-v1','demo','missing','allowed','fixture'));
  } finally { db.close(); }
});

test('failed migration rolls back its DDL and version record', () => {
  const dir = mkdtempSync(join(tmpdir(), 'f76-migration-'));
  const db = openDatabase(':memory:');
  try {
    writeFileSync(join(dir, '001_bad.sql'), 'CREATE TABLE temporary_test (id INTEGER); INSERT INTO missing VALUES (1);');
    assert.throws(() => migrate(db, dir));
    assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name = 'temporary_test'").get()?.n, 0);
    assert.equal(db.prepare('SELECT count(*) AS n FROM schema_migrations').get()?.n, 0);
    writeFileSync(join(dir, '001_bad.sql'), 'CREATE TABLE temporary_test (id INTEGER);');
    migrate(db, dir);
    writeFileSync(join(dir, '001_bad.sql'), 'CREATE TABLE changed (id INTEGER);');
    assert.throws(() => migrate(db, dir), /checksum/);
  } finally { db.close(); rmSync(dir, { recursive: true, force: true }); }
});

test('transaction rolls back partial writes', () => {
  const db = openDatabase(':memory:');
  try {
    migrate(db);
    assert.throws(() => transaction(db, () => {
      db.prepare('INSERT INTO data_revisions(revision_id,manifest_hash,status,active) VALUES (?,?,?,?)')
        .run('test','hash','synthetic',0);
      throw new Error('failure');
    }));
    assert.equal(db.prepare('SELECT count(*) AS n FROM data_revisions').get()?.n, 0);
  } finally { db.close(); }
});

test('relationships cannot cross revisions', () => {
  const db = openDatabase(':memory:');
  try {
    migrate(db); seed(db);
    db.prepare('INSERT INTO data_revisions(revision_id,manifest_hash,status,active) VALUES (?,?,?,?)')
      .run('other','other-hash','synthetic',0);
    assert.throws(() => db.prepare('INSERT INTO weapon_levels VALUES (?,?,?,?)').run('other','demo',1,'{}'));
  } finally { db.close(); }
});
