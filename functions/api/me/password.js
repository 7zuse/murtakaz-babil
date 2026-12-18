import { json, readJson, HttpError, clientIp, nowIso } from '../../../lib/http.js';
import { requireUser } from '../../../lib/auth.js';
import { validatePassword } from '../../../lib/validate.js';
import { hashPassword, verifyPassword } from '../../../lib/crypto.js';
import { destroyAllSessions, createSession } from '../../../lib/session.js';
import { enforce } from '../../../lib/ratelimit.js';
import { audit } from '../../../lib/audit.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const me = requireUser(context);
  await enforce(env, `pwchange:${me.id}`, 10, 300);
  const body = await readJson(request);
  const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(me.id).first();
  if (!(await verifyPassword(String(body.currentPassword || ''), row.password_hash))) {
    throw new HttpError('كلمة المرور الحالية غير صحيحة', 422, { fields: { currentPassword: 'كلمة المرور الحالية غير صحيحة' } });
  }
  const err = validatePassword(body.newPassword);
  if (err) throw new HttpError(err, 422, { fields: { newPassword: err } });

  await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
    .bind(await hashPassword(body.newPassword, env), nowIso(), me.id).run();
  await destroyAllSessions(env, me.id);             // sign out every other device
  await audit(env, request, me, 'user.password_change', me.id);
  const cookie = await createSession(env, request, me.id, me.role);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
