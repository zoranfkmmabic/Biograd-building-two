-- Upiti kupaca (faza 3). Osobni podaci: samo ono što kupac sam upiše + hash IP adrese (nikad sirova IP).
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  name TEXT NOT NULL,
  contact TEXT NOT NULL,          -- e-pošta ili telefon, kako ga je kupac upisao
  email TEXT,
  phone TEXT,
  unit TEXT NOT NULL,             -- S4, S5, S6 ili "Nisam siguran"
  preferred_time TEXT,
  message TEXT,
  wants_viewing_a INTEGER NOT NULL DEFAULT 0,
  consent_at TEXT NOT NULL,       -- trenutak kad je kupac potvrdio privolu
  lang TEXT NOT NULL DEFAULT 'hr',
  ip_hash TEXT,                   -- SHA-256(IP + dnevna sol), nikad sirova IP
  user_agent TEXT,                -- skraćeno
  email_status TEXT NOT NULL DEFAULT 'pending'  -- pending | sent | failed | skipped
);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at);
