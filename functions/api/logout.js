import { json } from '../../lib/http.js';
import { destroySession } from '../../lib/session.js';
import { audit } from '../../lib/audit.js';

export async function onRequestPost(context) {
  const { request, env } = context;
  const u = context.data.user;
  const cookie = await destroySession(env, request);
  if (u && u.role !== 'user') await audit(env, request, u, 'logout.staff', u.id);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
