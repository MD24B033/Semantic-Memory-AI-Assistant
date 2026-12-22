-- Create the interaction history, memory provenance, and writing preferences.
CREATE TABLE IF NOT EXISTS interactions (
  id             TEXT PRIMARY KEY,
  raw_asr        TEXT NOT NULL,
  formatted_text TEXT,
  app_context    TEXT,
  mode           TEXT NOT NULL DEFAULT 'dictation',
  occurred_at    TEXT NOT NULL,
  metadata       TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_interactions_occurred_at ON interactions (occurred_at);
CREATE INDEX IF NOT EXISTS idx_interactions_app_context ON interactions (app_context);

CREATE TABLE IF NOT EXISTS memories (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL,
  content     TEXT NOT NULL,
  use_case    TEXT NOT NULL DEFAULT 'global',
  subject     TEXT,
  occurred_at TEXT,
  status      TEXT NOT NULL DEFAULT 'active',
  supersedes  TEXT REFERENCES memories(id),
  occurrences INTEGER NOT NULL DEFAULT 1,
  origin      TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_memories_status_type ON memories (status, type);

CREATE TABLE IF NOT EXISTS memory_provenance (
  memory_id      TEXT NOT NULL REFERENCES memories(id),
  interaction_id TEXT NOT NULL REFERENCES interactions(id),
  reason         TEXT,
  created_at     TEXT NOT NULL,
  PRIMARY KEY (memory_id, interaction_id)
);

CREATE TABLE IF NOT EXISTS styles (
  app_context      TEXT PRIMARY KEY,
  style_definition TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dictionary (
  word             TEXT PRIMARY KEY,
  transformed_word TEXT NOT NULL
);
