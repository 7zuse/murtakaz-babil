import { json, readJson, nowIso } from '../../../lib/http.js';
import { requireUser, publicUser, USER_COLUMNS } from '../../../lib/auth.js';
import { validateProfile, duplicateError } from '../../../lib/validate.js';
import { audit, diff } from '../../../lib/audit.js';
import { hasPhoto } from '../../../lib/photo.js';

export async function onRequestGet(context) {
  const me = requireUser(context);
  const row = await context.env.DB.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).bind(me.id).first();
  return json({ ok: true, user: { ...publicUser(row), twoFactor: !!me.totp_enabled, mustChangePassword: !!me.must_change_password, hasPhoto: await hasPhoto(context.env, me.id) } });
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const me = requireUser(context);
  const body = await readJson(request);
  const changes = validateProfile(body, env, { partial: true });
  const before = await env.DB.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).bind(me.id).first();
  const changed = diff(before, changes);
  if (Object.keys(changed).length) {
    const cols = Object.keys(changed);
    try {
      await env.DB.prepare(
        `UPDATE users SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ? WHERE id = ?`
      ).bind(...cols.map((c) => changes[c]), nowIso(), me.id).run();
    } catch (err) {
      throw duplicateError(err) || err;
    }
    await audit(env, request, me, 'user.self_update', me.id, changed);
  }
  const row = await env.DB.prepare(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`).bind(me.id).first();
  return json({ ok: true, user: publicUser(row) });
}
