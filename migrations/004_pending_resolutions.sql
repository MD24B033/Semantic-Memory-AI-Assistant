CREATE TABLE IF NOT EXISTS pending_resolutions (
  id                 TEXT PRIMARY KEY,
  memory_id          TEXT NOT NULL REFERENCES memories(id),
  interaction_id     TEXT NOT NULL REFERENCES interactions(id),
  candidate_type     TEXT NOT NULL,
  candidate_content  TEXT NOT NULL,
  candidate_subject  TEXT,
  candidate_use_case TEXT NOT NULL,
  candidate_reason   TEXT,
  status             TEXT NOT NULL DEFAULT 'pending',
  resolved_at        TEXT,
  created_at         TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pending_resolutions_status ON pending_resolutions (status);

-- extraction no longer supersedes automatically (see Part A), so this bucket
-- is now "contradictions left pending" rather than "memories superseded".
ALTER TABLE extraction_runs RENAME COLUMN superseded_count TO pending_count;
