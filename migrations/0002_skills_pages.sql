-- Murtakaz Babil: skills & readiness form, admin-managed pages.

CREATE TABLE IF NOT EXISTS assessments (
  user_id          INTEGER PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  skills           TEXT    NOT NULL DEFAULT '[]',   -- JSON array of skills from the fixed list
  other_skills     TEXT,                            -- free text, optional
  experience_years TEXT    NOT NULL,                -- one of EXPERIENCE_YEARS
  experience       TEXT,                            -- free text, optional
  goal_job         TEXT    NOT NULL,                -- the job they want
  goal_field       TEXT    NOT NULL,                -- one of FIELDS
  work_type        TEXT    NOT NULL,                -- one of WORK_TYPES
  goal_text        TEXT,                            -- free text, optional
  self_rating      INTEGER NOT NULL,                -- 1..5, how ready they feel
  test_answers     TEXT    NOT NULL,                -- JSON { questionId: optionId }
  test_score       INTEGER NOT NULL,
  test_total       INTEGER NOT NULL,
  readiness        INTEGER NOT NULL,                -- 0..100
  readiness_level  TEXT    NOT NULL,
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS pages (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  slug           TEXT    NOT NULL UNIQUE,           -- the page lives at /p/<slug>
  title          TEXT    NOT NULL,
  body           TEXT    NOT NULL,                  -- plain text: "## " heading, "- " list item, blank line = new paragraph
  show_in_footer INTEGER NOT NULL DEFAULT 1,
  created_by     INTEGER,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
