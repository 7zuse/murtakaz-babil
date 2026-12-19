-- Murtakaz Babil: "must choose a new password at next login" flag, set when an admin resets a password.
-- The site keeps working before this is run (the flag is just skipped until then).
ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
