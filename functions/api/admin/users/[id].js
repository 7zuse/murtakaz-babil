import { json, readJson, HttpError, nowIso } from '../../../../lib/http.js';
import { requireRole, publicUser } from '../../../../lib/auth.js';
import { validateProfile, validatePassword, duplicateError, ROLES } from '../../../../lib/validate.js';
import { hashPassword } from '../../../../lib/crypto.js';
import { destroyAllSessions } from '../../../../lib/session.js';
import { audit, diff } from '../../../../lib/audit.js';
import { publicAssessment } from '../../../../lib/assessment.js';
import { eraseUser } from '../../../../lib/erase.js';

async function load(env, id) {
  if (!/^\d+$/.test(String(id))) throw new HttpError('مستخدم غير موجود', 404);
  // SELECT * so two-step status shows after the 0003 migration; publicUser() drops the secrets
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(Number(id)).first();
  if (!row) throw new HttpError('مستخدم غير موجود', 404);
  return row;
}

export async function onRequestGet(context) {
  const actor = requireRole(context, 'admin', 'viewer');
  const row = await load(context.env, context.params.id);
  // record who opened whose personal data (staff opening a record, not normal users)
  await audit(context.env, context.request, actor, 'admin.user_view', row.id);
  const history = await context.env.DB.prepare(
    'SELECT id, actor_email, action, details, created_at FROM audit_log WHERE target_user_id = ? ORDER BY id DESC LIMIT 50'
  ).bind(row.id).all();
  const assessment = await context.env.DB.prepare('SELECT * FROM assessments WHERE user_id = ?').bind(row.id).first();
  return json({ ok: true, user: publicUser(row), assessment: publicAssessment(assessment), history: history.results });
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  const before = await load(env, context.params.id);
  const body = await readJson(request);

  // Staff accounts were created without real profile data, so only validate fields that were sent.
  const changes = validateProfile(body, env, { partial: true });

  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) throw new HttpError('دور غير صالح', 422, { fields: { role: 'دور غير صالح' } });
    if (before.id === admin.id && body.role !== 'admin') throw new HttpError('لا يمكنك إزالة صلاحية المدير عن نفسك', 422);
    changes.role = body.role;
  }

  const changed = diff(before, changes);
  const cols = Object.keys(changed);
  if (cols.length) {
    try {
      await env.DB.prepare(`UPDATE users SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
        .bind(...cols.map((c) => changes[c]), nowIso(), before.id).run();
    } catch (err) {
      throw duplicateError(err) || err;
    }
    await audit(env, request, admin, changed.role ? 'admin.user_update_role' : 'admin.user_update', before.id, changed);
    if (changed.role) await destroyAllSessions(env, before.id);   // new role takes effect at next login
  }

  if (body.newPassword) {
    const err = validatePassword(body.newPassword);
    if (err) throw new HttpError(err, 422, { fields: { newPassword: err } });
    await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .bind(await hashPassword(body.newPassword, env), nowIso(), before.id).run();
    await destroyAllSessions(env, before.id);
    await audit(env, request, admin, 'admin.password_reset', before.id);
  }

  // the user lost their phone: turn two-step verification off so they can sign in and set it up again
  if (body.reset2fa === true && before.totp_enabled) {
    await env.DB.prepare('UPDATE users SET totp_enabled = 0, totp_secret = NULL, totp_last_step = 0, updated_at = ? WHERE id = ?')
      .bind(nowIso(), before.id).run();
    await destroyAllSessions(env, before.id);
    await audit(env, request, admin, 'admin.2fa_reset', before.id);
  }

  return json({ ok: true, user: publicUser(await load(env, before.id)) });
}

// Permanently delete a user and their data (for example when they ask by phone or email).
export async function onRequestDelete(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  const before = await load(env, context.params.id);
  if (before.id === admin.id) throw new HttpError('لا يمكنك حذف حسابك من هنا', 422);
  await eraseUser(env, before.id);
  await audit(env, request, admin, 'admin.user_delete', before.id, { id: before.id, role: before.role });
  return json({ ok: true });
}
