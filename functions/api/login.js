import { json, readJson, clientIp, HttpError, nowIso } from '../../lib/http.js';
import { verifyPassword, dummyHash } from '../../lib/crypto.js';
import { createSession } from '../../lib/session.js';
import { enforce, hit, reset } from '../../lib/ratelimit.js';
import { audit } from '../../lib/audit.js';

const WRONG = 'البريد الإلكتروني أو كلمة المرور غير صحيحة';

export async function onRequestPost(context) {
  const { request, env } = context;
  const ip = clientIp(request);
  await enforce(env, `login:ip:${ip}`, 60, 900);            // 60 attempts per IP per 15 min (shared carrier IPs)

  const body = await readJson(request);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
  const password = String(body.password || '').slice(0, 128);
  if (!email || !password) throw new HttpError(WRONG, 401);

  // lock an account for 15 min after 8 failed attempts
  const failKey = `login:fail:${email}`;
  const fails = await env.DB.prepare('SELECT count, window_start FROM rate_limits WHERE key = ?').bind(failKey).first();
  const now = Math.floor(Date.now() / 1000);
  if (fails && fails.count >= 8 && now - fails.window_start < 900) {
    throw new HttpError('تم إيقاف الدخول مؤقتاً بسبب محاولات خاطئة كثيرة، حاول بعد 15 دقيقة', 429);
  }

  const user = await env.DB.prepare('SELECT id, email, role, password_hash FROM users WHERE email = ?').bind(email).first();
  const ok = await verifyPassword(password, user ? user.password_hash : dummyHash(env));
  if (!user || !ok) {
    await hit(env, failKey, 8, 900);
    if (user) await audit(env, request, null, 'login.fail', user.id);
    throw new HttpError(WRONG, 401);
  }

  await reset(env, failKey);
  await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(nowIso(), user.id).run();
  if (user.role !== 'user') await audit(env, request, user, 'login.staff', user.id);
  const cookie = await createSession(env, request, user.id);
  const redirect = user.role === 'user' ? '/profile.html' : '/admin.html';
  return json({ ok: true, role: user.role, redirect }, 200, { 'set-cookie': cookie });
}
