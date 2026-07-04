-- GENERAL DANK — Command Center · D1 schema (idempotent)

-- Live content overrides (key='content' holds the CMS JSON document)
CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT,
  updated_at  INTEGER
);

-- Lead capture (contact form + contextual CTAs)
CREATE TABLE IF NOT EXISTS leads (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  ts       INTEGER,
  name     TEXT,
  email    TEXT,
  message  TEXT,
  intent   TEXT,
  source   TEXT
);

CREATE INDEX IF NOT EXISTS idx_leads_ts ON leads (ts);
