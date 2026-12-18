// Second login step for accounts with two-step verification: the ticket from /api/login + a 6-digit code.
import { readJson, clientIp, HttpError } from '../../lib/http.js';
import { sha256 } from '../../lib/crypto.js';
import { verifyCode } from '../../lib/totp.js';
import { enforce } from '../../lib/ratelimit.js';
import { audit } from '../../lib/audit.js';
import { finishLogin } from './login.js';

const EXPIRED = 'انتهت مهلة التحقق، سجّل الدخول من جديد';

export async function onRequestPost(context) {
  const { request, env } = context;
  await enforce(env, `login2fa:ip:${clientIp(request)}`, 30, 300);
  const body = await readJson(request);
  const ticket = String(body.ticket || '');
  if (!/^[0-9a-f]{64}$/.test(ticket)) throw new HttpError(EXPIRED, 401);

  const hash = await sha256(ticket);
  const ch = await env.DB.prepare('SELECT user_id, expires_at, attempts FROM login_challenges WHERE token_hash = ?').bind(hash).first();
  if (!ch || ch.expires_at < new Date().toISOString() || ch.attempts >= 5) {
    if (ch) await env.DB.prepare('DELETE FROM login_challenges WHERE token_hash = ?').bind(hash).run();
    throw new HttpError(EXPIRED, 401);
  }
  const user = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(ch.user_id).first();
  if (!user || !user.totp_enabled || !user.totp_secret) throw new HttpError(EXPIRED, 401);

  const step = await verifyCode(user.totp_secret, body.code, user.totp_last_step || 0);
  if (step === null) {
    await env.DB.prepare('UPDATE login_challenges SET attempts = attempts + 1 WHERE token_hash = ?').bind(hash).run();
    await audit(env, request, null, 'login.2fa_fail', user.id);
    throw new HttpError('رمز التحقق غير صحيح', 401, { fields: { code: 'رمز التحقق غير صحيح' } });
  }

  await env.DB.prepare('DELETE FROM login_challenges WHERE token_hash = ?').bind(hash).run();
  await env.DB.prepare('UPDATE users SET totp_last_step = ? WHERE id = ?').bind(step, user.id).run();
  return finishLogin(env, request, user, { twoFactor: true });
}
