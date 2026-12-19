// One-time creation of the first admin account.
// Works only while SETUP_TOKEN is set in Cloudflare AND no admin exists yet.
import { json, readJson, HttpError, clientIp, nowIso } from '../../lib/http.js';
import { safeEqual, hashPassword } from '../../lib/crypto.js';
import { setPassword } from '../../lib/passwords.js';
import { validatePassword, normalisePhone, duplicateError } from '../../lib/validate.js';
import { enforce } from '../../lib/ratelimit.js';
import { audit } from '../../lib/audit.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  await enforce(env, `setup:ip:${clientIp(request)}`, 10, 300);   // 10 attempts per 5 min
  if (!env.SETUP_TOKEN || env.SETUP_TOKEN.length < 16) throw new HttpError('الإعداد غير مفعّل', 404);

  const body = await readJson(request);
  if (!safeEqual(String(body.token || ''), env.SETUP_TOKEN)) throw new HttpError('رمز الإعداد غير صحيح', 403);

  const existing = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").first();
  if (body.mode === 'recover') return recoverAdmin(env, request, body);
  if (existing.n > 0) throw new HttpError('يوجد مدير مسبقاً. احذف SETUP_TOKEN من إعدادات Cloudflare.', 409);

  const name = String(body.fullName || '').trim().replace(/\s+/g, ' ').slice(0, 100);
  const email = String(body.email || '').trim().toLowerCase();
  const phone = normalisePhone(body.phone);
  if (name.length < 3) throw new HttpError('أدخل الاسم', 422);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError('أدخل بريداً صحيحاً', 422);
  if (!phone) throw new HttpError('أدخل رقم هاتف عراقياً صحيحاً', 422);
  const pwErr = validatePassword(body.password);
  if (pwErr) throw new HttpError(pwErr, 422);
  if (String(body.password).length < 12) throw new HttpError('كلمة مرور المدير يجب أن تكون 12 حرفاً على الأقل', 422);

  let row;
  try {
    row = await env.DB.prepare(
      `INSERT INTO users (full_name, phone, email, birth_date, status, field, password_hash, role, consent_at)
       VALUES (?, ?, ?, '1970-01-01', '-', '-', ?, 'admin', ?) RETURNING id, email`
    ).bind(name, phone, email, await hashPassword(body.password, env), nowIso()).first();
  } catch (err) {
    throw duplicateError(err) || err;
  }
  await audit(env, request, row, 'admin.setup', row.id);
  return json({ ok: true }, 201);
}

// The admin forgot their password (or lost the phone for two-step verification).
// Works only with SETUP_TOKEN, which only someone with the Cloudflare account can set.
async function recoverAdmin(env, request, body) {
  const email = String(body.email || '').trim().toLowerCase();
  const admin = await env.DB.prepare("SELECT * FROM users WHERE email = ? AND role = 'admin'").bind(email).first();
  if (!admin) throw new HttpError('لا يوجد حساب مدير بهذا البريد', 404, { fields: { email: 'لا يوجد حساب مدير بهذا البريد' } });
  const pwErr = validatePassword(body.password);
  if (pwErr) throw new HttpError(pwErr, 422);
  if (String(body.password).length < 12) throw new HttpError('كلمة مرور المدير يجب أن تكون 12 حرفاً على الأقل', 422);

  await setPassword(env, admin.id, body.password, false);
  const off2fa = body.reset2fa === true && !!admin.totp_enabled;
  if (off2fa) {
    await env.DB.prepare('UPDATE users SET totp_enabled = 0, totp_secret = NULL, totp_last_step = 0 WHERE id = ?').bind(admin.id).run();
  }
  await audit(env, request, admin, 'admin.recover', admin.id, off2fa ? { twoFactorOff: true } : null);
  return json({ ok: true });
}
