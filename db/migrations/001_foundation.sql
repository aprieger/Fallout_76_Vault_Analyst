CREATE TABLE data_revisions (
  revision_id TEXT PRIMARY KEY,
  manifest_hash TEXT NOT NULL UNIQUE,
  game_build TEXT,
  tool_revision TEXT,
  status TEXT NOT NULL CHECK(status IN ('synthetic','reviewed')),
  active INTEGER NOT NULL CHECK(active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX one_active_revision ON data_revisions(active) WHERE active = 1;
CREATE TABLE evidence (
  revision_id TEXT NOT NULL REFERENCES data_revisions(revision_id),
  evidence_id TEXT NOT NULL, source TEXT NOT NULL, status TEXT NOT NULL,
  scope TEXT NOT NULL, limitations TEXT NOT NULL,
  PRIMARY KEY(revision_id,evidence_id)
);
CREATE TABLE source_records (
  revision_id TEXT NOT NULL REFERENCES data_revisions(revision_id),
  source_id TEXT NOT NULL, record_type TEXT NOT NULL, permitted_json TEXT NOT NULL CHECK(json_valid(permitted_json)),
  PRIMARY KEY(revision_id,source_id)
);
CREATE TABLE stat_definitions (
  revision_id TEXT NOT NULL REFERENCES data_revisions(revision_id),
  stat_key TEXT NOT NULL, label TEXT NOT NULL, unit TEXT NOT NULL, precision INTEGER NOT NULL,
  direction TEXT NOT NULL CHECK(direction IN ('higher','lower','neutral')),
  PRIMARY KEY(revision_id,stat_key)
);
CREATE TABLE weapons (
  revision_id TEXT NOT NULL REFERENCES data_revisions(revision_id),
  weapon_id TEXT NOT NULL, name TEXT NOT NULL, family TEXT NOT NULL, variant TEXT NOT NULL,
  evidence_id TEXT NOT NULL,
  PRIMARY KEY(revision_id,weapon_id),
  FOREIGN KEY(revision_id,evidence_id) REFERENCES evidence(revision_id,evidence_id)
);
CREATE TABLE weapon_levels (
  revision_id TEXT NOT NULL, weapon_id TEXT NOT NULL, level INTEGER NOT NULL CHECK(level > 0),
  stats_json TEXT NOT NULL CHECK(json_valid(stats_json)),
  PRIMARY KEY(revision_id,weapon_id,level),
  FOREIGN KEY(revision_id,weapon_id) REFERENCES weapons(revision_id,weapon_id)
);
CREATE TABLE mods (
  revision_id TEXT NOT NULL REFERENCES data_revisions(revision_id),
  mod_id TEXT NOT NULL, name TEXT NOT NULL, slot TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('ordinary','legendary')), evidence_id TEXT NOT NULL,
  PRIMARY KEY(revision_id,mod_id),
  FOREIGN KEY(revision_id,evidence_id) REFERENCES evidence(revision_id,evidence_id)
);
CREATE TABLE mod_operations (
  revision_id TEXT NOT NULL, mod_id TEXT NOT NULL, ordinal INTEGER NOT NULL,
  stat_key TEXT NOT NULL, operation TEXT NOT NULL CHECK(operation = 'add'),
  value REAL NOT NULL, scope TEXT NOT NULL, condition TEXT,
  PRIMARY KEY(revision_id,mod_id,ordinal),
  FOREIGN KEY(revision_id,mod_id) REFERENCES mods(revision_id,mod_id),
  FOREIGN KEY(revision_id,stat_key) REFERENCES stat_definitions(revision_id,stat_key)
);
CREATE TABLE compatibility (
  revision_id TEXT NOT NULL, weapon_id TEXT NOT NULL, mod_id TEXT NOT NULL,
  decision TEXT NOT NULL CHECK(decision IN ('allowed','denied','unknown')),
  evidence_id TEXT NOT NULL,
  PRIMARY KEY(revision_id,weapon_id,mod_id),
  FOREIGN KEY(revision_id,weapon_id) REFERENCES weapons(revision_id,weapon_id),
  FOREIGN KEY(revision_id,mod_id) REFERENCES mods(revision_id,mod_id),
  FOREIGN KEY(revision_id,evidence_id) REFERENCES evidence(revision_id,evidence_id)
);
CREATE INDEX weapon_name_lookup ON weapons(revision_id,name);
