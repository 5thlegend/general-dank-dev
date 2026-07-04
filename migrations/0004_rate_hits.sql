-- Generic per-IP rate limiting (contact, checkout, etc.). Idempotent.
CREATE TABLE IF NOT EXISTS rate_hits (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket TEXT,
  ip     TEXT,
  ts     INTEGER
);
CREATE INDEX IF NOT EXISTS idx_rate ON rate_hits (bucket, ip, ts);
