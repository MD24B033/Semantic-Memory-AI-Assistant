-- Store reusable text expansions separately from dictionary corrections.
CREATE TABLE IF NOT EXISTS shortcuts (
  phrase    TEXT PRIMARY KEY,
  expansion TEXT NOT NULL
);
