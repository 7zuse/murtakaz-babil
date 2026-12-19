-- Murtakaz Babil: profile photos. Small square JPEG/PNG/WebP (resized in the browser), stored as base64.
-- Safe to run before or after merging: the site works without this table (photos just stay off).

CREATE TABLE IF NOT EXISTS user_photos (
  user_id    INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  mime       TEXT NOT NULL,
  data       TEXT NOT NULL,                       -- base64
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
