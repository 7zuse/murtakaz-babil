import { json } from '../../lib/http.js';
import { destroySession } from '../../lib/session.js';

export async function onRequestPost({ request, env }) {
  const cookie = await destroySession(env, request);
  return json({ ok: true }, 200, { 'set-cookie': cookie });
}
