-- Track app settings, model usage, and extraction history.
CREATE TABLE IF NOT EXISTS app_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT OR IGNORE INTO app_settings (key, value) VALUES ('pattern_threshold', '2');
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('extraction_enabled', 'true');

CREATE TABLE IF NOT EXISTS model_calls (
  id            TEXT PRIMARY KEY,
  purpose       TEXT NOT NULL,
  input_tokens  INTEGER NOT NULL,
  output_tokens INTEGER NOT NULL,
  duration_ms   INTEGER NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_model_calls_created_at ON model_calls (created_at);

CREATE TABLE IF NOT EXISTS extraction_runs (
  id               TEXT PRIMARY KEY,
  interaction_id   TEXT NOT NULL REFERENCES interactions(id),
  created_count    INTEGER NOT NULL,
  reinforced_count INTEGER NOT NULL,
  superseded_count INTEGER NOT NULL,
  rejected_count   INTEGER NOT NULL,
  ran_at           TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_extraction_runs_ran_at ON extraction_runs (ran_at);
