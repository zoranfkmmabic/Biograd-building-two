-- Ograničenje broja upita po IP-u (hash). Stare retke briše sam API.
CREATE TABLE IF NOT EXISTS rate_limit (
  ip_hash TEXT NOT NULL,
  ts INTEGER NOT NULL             -- Unix vrijeme u sekundama
);
CREATE INDEX IF NOT EXISTS idx_rate_limit ON rate_limit (ip_hash, ts);
