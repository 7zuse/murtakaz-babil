import { json, readJson, clientIp, HttpError, nowIso } from '../../lib/http.js';
import { validateProfile, validatePassword, duplicateError } from '../../lib/validate.js';
import { hashPassword } from '../../lib/crypto.js';
import { createSession } from '../../lib/session.js';
import { enforce } from '../../lib/ratelimit.js';
import { audit } from '../../lib/audit.js';
import { requireHuman } from '../../lib/turnstile.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  // generous per IP: many Iraqi mobile users share one carrier IP
  await enforce(env, `register:ip:${clientIp(request)}`, 15, 300);   // 15 attempts per IP per 5 min

  const body = await readJson(request);
  // honeypot field: real people never see it
  if (body.website) throw new HttpError('طلب مرفوض', 400);
  await requireHuman(env, request, body.turnstileToken);

  const profile = validateProfile(body, env);
  const pwError = validatePassword(body.password);
  if (pwError) throw new HttpError(pwError, 422, { fields: { password: pwError } });
  if (body.consent !== true) {
    throw new HttpError('يجب الموافقة على سياسة الخصوصية', 422, { fields: { consent: 'يجب الموافقة على سياسة الخصوصية' } });
  }

  const hash = await hashPassword(body.password, env);
  let row;
  try {
    row = await env.DB.prepare(
      `INSERT INTO users (full_name, phone, email, birth_date, status, field, password_hash, consent_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id, email`
    ).bind(profile.full_name, profile.phone, profile.email, profile.birth_date, profile.status, profile.field, hash, nowIso()).first();
  } catch (err) {
    throw duplicateError(err) || err;
  }

  await audit(env, request, row, 'user.register', row.id);
  const cookie = await createSession(env, request, row.id);
  return json({ ok: true, firstName: profile.full_name.split(' ')[0], field: profile.field }, 201, { 'set-cookie': cookie });
}
