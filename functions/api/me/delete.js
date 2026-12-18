// "Delete my account": the user confirms with their password; the account and its data are removed for good.
import { json, readJson, HttpError, clientIp } from '../../../lib/http.js';
import { requireUser } from '../../../lib/auth.js';
import { verifyPassword } from '../../../lib/crypto.js';
import { enforce } from '../../../lib/ratelimit.js';
import { sessionCookie } from '../../../lib/session.js';
import { eraseUser } from '../../../lib/erase.js';
import { audit } from '../../../lib/audit.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const me = requireUser(context);
  await enforce(env, `delete:ip:${clientIp(request)}`, 10, 300);
  if (me.role !== 'user') throw new HttpError('حسابات الفريق تُحذف من لوحة التحكم بواسطة مدير آخر', 403);
  const body = await readJson(request);
  const row = await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(me.id).first();
  if (!row || !(await verifyPassword(String(body.password ?? ''), row.password_hash))) {
    throw new HttpError('كلمة المرور غير صحيحة', 422, { fields: { deletePassword: 'كلمة المرور غير صحيحة' } });
  }
  await eraseUser(env, me.id);
  await audit(env, request, null, 'user.self_delete', me.id);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(request, '', 0) });
}
