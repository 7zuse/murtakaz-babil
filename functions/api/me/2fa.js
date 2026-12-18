// Two-step verification (authenticator app) for the signed-in account.
//   GET                         → { enabled }
//   POST { action: 'setup' }    → new secret to type or scan into the app (not active yet)
//   POST { action: 'enable', code }             → turns it on once the app shows a matching code
//   POST { action: 'disable', password, code }  → turns it off
import { json, readJson, HttpError } from '../../../lib/http.js';
import { requireUser } from '../../../lib/auth.js';
import { verifyPassword } from '../../../lib/crypto.js';
import { newSecret, verifyCode, otpauthUri } from '../../../lib/totp.js';
import { enforce } from '../../../lib/ratelimit.js';
import { destroyAllSessions, createSession } from '../../../lib/session.js';
import { audit } from '../../../lib/audit.js';

const WRONG_CODE = 'رمز التحقق غير صحيح';

async function load(env, id) {
  const row = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
  if (!('totp_enabled' in row)) {
    throw new HttpError('التحقق بخطوتين غير جاهز بعد: يجب تشغيل ملف التحديث 0003 في قاعدة البيانات', 503);
  }
  return row;
}

export async function onRequestGet(context) {
  const me = requireUser(context);
  const row = await load(context.env, me.id);
  return json({ ok: true, enabled: !!row.totp_enabled });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const me = requireUser(context);
  await enforce(env, `2fa:${me.id}`, 10, 300);
  const body = await readJson(request);
  const row = await load(env, me.id);

  if (body.action === 'setup') {
    if (row.totp_enabled) throw new HttpError('التحقق بخطوتين مفعّل مسبقاً', 409);
    const secret = newSecret();
    await env.DB.prepare('UPDATE users SET totp_secret = ?, totp_last_step = 0 WHERE id = ?').bind(secret, me.id).run();
    return json({ ok: true, secret, uri: otpauthUri(secret, row.email) });
  }

  if (body.action === 'enable') {
    if (row.totp_enabled) throw new HttpError('التحقق بخطوتين مفعّل مسبقاً', 409);
    if (!row.totp_secret) throw new HttpError('ابدأ الإعداد أولاً', 409);
    const step = await verifyCode(row.totp_secret, body.code, 0);
    if (step === null) throw new HttpError(WRONG_CODE, 422, { fields: { code: WRONG_CODE } });
    await env.DB.prepare('UPDATE users SET totp_enabled = 1, totp_last_step = ? WHERE id = ?').bind(step, me.id).run();
    await destroyAllSessions(env, me.id);                       // other devices must sign in again with a code
    await audit(env, request, me, '2fa.enable', me.id);
    const cookie = await createSession(env, request, me.id, me.role);
    return json({ ok: true, enabled: true }, 200, { 'set-cookie': cookie });
  }

  if (body.action === 'disable') {
    if (!row.totp_enabled) return json({ ok: true, enabled: false });
    if (!(await verifyPassword(String(body.password || ''), row.password_hash))) {
      throw new HttpError('كلمة المرور غير صحيحة', 422, { fields: { password: 'كلمة المرور غير صحيحة' } });
    }
    const step = await verifyCode(row.totp_secret, body.code, row.totp_last_step || 0);
    if (step === null) throw new HttpError(WRONG_CODE, 422, { fields: { code: WRONG_CODE } });
    await env.DB.prepare('UPDATE users SET totp_enabled = 0, totp_secret = NULL, totp_last_step = 0 WHERE id = ?').bind(me.id).run();
    await audit(env, request, me, '2fa.disable', me.id);
    return json({ ok: true, enabled: false });
  }

  throw new HttpError('طلب غير معروف', 400);
}
