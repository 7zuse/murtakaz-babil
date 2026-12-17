-- Murtakaz Babil: initial schema (Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT    NOT NULL,
  phone         TEXT    NOT NULL UNIQUE,          -- normalised: 07XXXXXXXXX
  email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  birth_date    TEXT    NOT NULL,                 -- YYYY-MM-DD
  status        TEXT    NOT NULL,
  field         TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,
  role          TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'viewer', 'admin')),
  consent_at    TEXT    NOT NULL,                 -- when the user accepted the privacy consent
  consent_version TEXT  NOT NULL DEFAULT 'v1',
  created_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  last_login_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_users_created ON users (created_at);
CREATE INDEX IF NOT EXISTS idx_users_field   ON users (field);
CREATE INDEX IF NOT EXISTS idx_users_status  ON users (status);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,                   -- SHA-256 of the cookie token, never the token itself
  user_id     INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  expires_at  TEXT NOT NULL,
  ip          TEXT,
  user_agent  TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS audit_log (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id       INTEGER,                         -- who did it (NULL = system / anonymous)
  actor_email    TEXT,
  action         TEXT NOT NULL,                   -- e.g. user.update, user.role, export.csv, login.fail
  target_user_id INTEGER,
  details        TEXT,                            -- JSON: { field: [old, new], ... }
  ip             TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log (created_at);
CREATE INDEX IF NOT EXISTS idx_audit_target  ON audit_log (target_user_id);

CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,                  -- e.g. login:ip:1.2.3.4
  window_start INTEGER NOT NULL,                  -- unix seconds
  count        INTEGER NOT NULL
);
