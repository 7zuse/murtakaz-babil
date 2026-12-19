import { json, readJson, HttpError } from '../../../lib/http.js';
import { requireUser } from '../../../lib/auth.js';
import { validatePassword } from '../../../lib/validate.js';
import { verifyPassword } from '../../../lib/crypto.js';
import { createSession } from '../../../lib/session.js';
import { setPassword } from '../../../lib/passwords.js';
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

  if (body.newPassword === body.currentPassword) {
    const same = 'اختر كلمة مرور مختلفة عن الحالية';
    throw new HttpError(same, 422, { fields: { newPassword: same } });
  }

  await setPassword(env, me.id, body.newPassword, false);   // also clears "must change" and signs out every device
  await audit(env, request, me, 'user.password_change', me.id, me.must_change_password ? { afterReset: true } : null);
  const cookie = await createSession(env, request, me.id, me.role);
  const redirect = me.role === 'user' ? '/profile.html' : '/admin.html';
  return json({ ok: true, redirect }, 200, { 'set-cookie': cookie });
}
