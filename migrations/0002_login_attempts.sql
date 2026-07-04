-- Login rate limiting (per-IP failed attempts). Idempotent.
CREATE TABLE IF NOT EXISTS login_attempts (
  id  INTEGER PRIMARY KEY AUTOINCREMENT,
  ip  TEXT,
  ts  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_login_ip_ts ON login_attempts (ip, ts);
