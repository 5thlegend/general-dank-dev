-- Marketplace orders. Idempotent.
CREATE TABLE IF NOT EXISTS orders (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no      TEXT UNIQUE,
  ts            INTEGER,
  status        TEXT,      -- pending | paid | demo | cancelled
  customer_name TEXT,
  customer_email TEXT,
  items         TEXT,      -- json
  addons        TEXT,      -- json
  subtotal      INTEGER,   -- cents
  total         INTEGER,   -- cents
  currency      TEXT,
  brief         TEXT,      -- json (checkout answers)
  timeline      TEXT,
  terms         INTEGER,   -- 0/1
  provider      TEXT,      -- paypal | demo
  provider_ref  TEXT,
  updated_at    INTEGER
);
CREATE INDEX IF NOT EXISTS idx_orders_ts ON orders (ts);
