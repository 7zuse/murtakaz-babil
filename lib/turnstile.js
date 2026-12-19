// Cloudflare Turnstile ("are you a person?" check) on login and registration.
// Off until BOTH are set in Cloudflare → Worker → Settings → Variables and Secrets:
//   TURNSTILE_SITE_KEY (text) and TURNSTILE_SECRET (secret), from Cloudflare → Turnstile → Add widget.
import { HttpError, clientIp } from './http.js';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export function turnstileSiteKey(env) {
  return env && env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET ? String(env.TURNSTILE_SITE_KEY) : null;
}

export async function requireHuman(env, request, token, fetchImpl = fetch) {
  if (!turnstileSiteKey(env)) return;
  const fail = () => new HttpError('لم يكتمل التحقق الأمني، انتظر ظهور علامة ✓ ثم حاول مجدداً', 400, { code: 'turnstile' });
  const t = String(token || '');
  if (!t || t.length > 2048) throw fail();
  let data;
  try {
    const res = await fetchImpl(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: t, remoteip: clientIp(request) }),
    });
    data = await res.json();
  } catch (err) {
    console.error('turnstile verify failed:', err && err.message);
    throw new HttpError('تعذّر التحقق الأمني، حاول بعد قليل', 503);
  }
  if (!data || data.success !== true) throw fail();
}
