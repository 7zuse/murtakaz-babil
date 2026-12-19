import { json, readJson, clientIp, HttpError, nowIso } from '../../lib/http.js';
import { verifyPassword, dummyHash, randomToken, sha256 } from '../../lib/crypto.js';
import { createSession } from '../../lib/session.js';
import { enforce, hit, reset } from '../../lib/ratelimit.js';
import { audit } from '../../lib/audit.js';
import { requireHuman } from '../../lib/turnstile.js';

const WRONG = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';
export const CHALLENGE_SECONDS = 300;

export async function onRequestPost(context) {
  const { request, env } = context;
  const ip = clientIp(request);
  await enforce(env, `login:ip:${ip}`, 30, 300);            // 30 attempts per IP per 5 min (shared carrier IPs)

  const body = await readJson(request);
  await requireHuman(env, request, body.turnstileToken);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
  const password = String(body.password || '').slice(0, 128);
  if (!email || !password) throw new HttpError(WRONG, 401);

  // lock an account for 5 min after 8 failed attempts
  const failKey = `login:fail:${email}`;
  const fails = await env.DB.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(failKey).first();
  const now = Math.floor(Date.now() / 1000);
  if (fails && fails.count >= 8 && now - fails.window_start < 300) {
    if (fails.count === 8) {                                   // log the lockout once, not every blocked try
      await hit(env, failKey, 8, 300);
      await audit(env, request, null, 'login.locked', null, { email });
    }
    throw new HttpError('تم إيقاف الدخول مؤقتاً بسبب محاولات خاطئة كثيرة، حاول بعد 5 دقائق', 429);
  }

  // SELECT * so this works before and after the 0003 (two-step verification) migration
  const user = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  const ok = await verifyPassword(password, user ? user.password_hash : dummyHash(env));
  if (!user || !ok) {
    await hit(env, failKey, 8, 300);
    await audit(env, request, null, 'login.fail', user ? user.id : null, user ? null : { email, unknown: true });
    throw new HttpError(WRONG, 401);
  }

  await reset(env, failKey);

  // Two-step verification: the password was right, now ask for the 6-digit code.
  if (user.totp_enabled) {
    const ticket = randomToken();
    await env.DB.prepare('INSERT INTO login_challenges (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .bind(await sha256(ticket), user.id, new Date(Date.now() + CHALLENGE_SECONDS * 1000).toISOString()).run();
    return json({ ok: true, need2fa: true, ticket });
  }

  return finishLogin(env, request, user);
}

export async function finishLogin(env, request, user, extra = {}) {
  await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(nowIso(), user.id).run();
  if (user.role !== 'user') await audit(env, request, user, 'login.staff', user.id, extra.twoFactor ? { twoFactor: true } : null);
  const cookie = await createSession(env, request, user.id, user.role);
  // after an admin reset the password, the person must choose their own before anything else
  const mustChange = !!user.must_change_password;
  const redirect = mustChange ? '/change-password.html' : user.role === 'user' ? '/profile.html' : '/admin.html';
  return json({ ok: true, role: user.role, redirect, mustChange }, 200, { 'set-cookie': cookie });
}
