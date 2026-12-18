-- Murtakaz Babil: two-step verification (authenticator app) for staff accounts.
-- Run this BEFORE merging the code that uses it.

ALTER TABLE users ADD COLUMN totp_secret    TEXT;                        -- base32 secret, NULL when off
ALTER TABLE users ADD COLUMN totp_enabled   INTEGER NOT NULL DEFAULT 0;  -- 1 = a code is needed at login
ALTER TABLE users ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0;  -- last used 30s step, stops code reuse

-- Short-lived "password was right, waiting for the code" tickets.
CREATE TABLE IF NOT EXISTS login_challenges (
  token_hash TEXT PRIMARY KEY,                     -- SHA-256 of the ticket, never the ticket itself
  user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  attempts   INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log (action);
