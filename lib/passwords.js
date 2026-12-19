// Admin password resets: temporary passwords and the "choose a new password at next login" flag.
import { hashPassword } from './crypto.js';
import { destroyAllSessions } from './session.js';
import { nowIso } from './http.js';

// No look-alike characters (0/o, 1/l/i) so it can be read out over the phone.
const LETTERS = 'abcdefghjkmnpqrstuvwxyz';
const DIGITS = '23456789';

function pick(chars, n) {
  const out = [];
  const limit = 256 - (256 % chars.length);              // skip values that would bias the result
  while (out.length < n) {
    for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) {
      if (b < limit && out.length < n) out.push(chars[b % chars.length]);
    }
  }
  return out;
}

// e.g. "k7mp-x3qa-9tfw": 12 random characters, always letters and digits.
export function tempPassword() {
  const all = LETTERS + DIGITS;
  for (;;) {
    const c = pick(all, 12);
    const s = c.join('');
    if (/[a-z]/.test(s) && /[0-9]/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
  }
}

// Set a new password for someone, sign them out everywhere, and (after migration 0005) make them
// pick their own password at next login. Returns whether the "must change" flag could be saved.
export async function setPassword(env, userId, password, mustChange) {
  const hash = await hashPassword(password, env);
  let flagSaved = true;
  try {
    await env.DB.prepare('UPDATE users SET password_hash = ?, must_change_password = ?, updated_at = ? WHERE id = ?')
      .bind(hash, mustChange ? 1 : 0, nowIso(), userId).run();
  } catch (err) {
    if (!/must_change_password/.test(String(err && err.message))) throw err;
    flagSaved = false;                                    // migration 0005 not run yet
    await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .bind(hash, nowIso(), userId).run();
  }
  await destroyAllSessions(env, userId);
  return flagSaved;
}
