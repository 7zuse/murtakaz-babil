// Admin "Reset password" panel: give someone a new password (random or typed) without email.
import { json, readJson, HttpError } from '../../../../../lib/http.js';
import { requireRole } from '../../../../../lib/auth.js';
import { validatePassword } from '../../../../../lib/validate.js';
import { verifyPassword } from '../../../../../lib/crypto.js';
import { enforce } from '../../../../../lib/ratelimit.js';
import { audit } from '../../../../../lib/audit.js';
import { tempPassword, setPassword } from '../../../../../lib/passwords.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  await enforce(env, `pwreset:${admin.id}`, 20, 3600);          // 20 resets per admin per hour

  const id = String(context.params.id || '');
  if (!/^\d+$/.test(id)) throw new HttpError('مستخدم غير موجود', 404);
  const target = await env.DB.prepare('SELECT id, email, role FROM users WHERE id = ?').bind(Number(id)).first();
  if (!target) throw new HttpError('مستخدم غير موجود', 404);
  if (target.id === admin.id) throw new HttpError('لتغيير كلمة مرورك استخدم «تغيير كلمة المرور» من تبويب الأمان', 422);

  const body = await readJson(request);

  // the admin confirms with their own password, so an unattended open screen can't be used
  const me = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(admin.id).first();
  if (!(await verifyPassword(String(body.adminPassword || '').slice(0, 128), me && me.password_hash))) {
    await audit(env, request, admin, 'admin.password_reset_fail', target.id);
    throw new HttpError('كلمة مرورك غير صحيحة', 422, { fields: { adminPassword: 'كلمة مرورك غير صحيحة' } });
  }

  const generated = body.mode !== 'set';
  let password;
  if (generated) {
    password = tempPassword();
  } else {
    password = body.newPassword;
    const err = validatePassword(password);
    if (err) throw new HttpError(err, 422, { fields: { resetPassword: err } });
  }
  const mustChange = body.mustChange !== false;

  const flagSaved = await setPassword(env, target.id, password, mustChange);
  await audit(env, request, admin, 'admin.password_reset', target.id, {
    generated, mustChange: mustChange && flagSaved, role: target.role,
  });

  return json({
    ok: true,
    // shown once to the admin; never stored in plain text and never written to the log
    password: generated ? password : undefined,
    mustChange: mustChange && flagSaved,
    needsMigration: mustChange && !flagSaved,
  });
}
