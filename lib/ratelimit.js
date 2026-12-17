// Fixed-window rate limiting kept in D1 (good enough for this traffic level).
import { HttpError } from './http.js';

export async function hit(env, key, limit, windowSeconds) {
  const now = Math.floor(Date.now() / 1000);
  const start = now - (now % windowSeconds);
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN window_start = ?2 THEN count + 1 ELSE 1 END,
       window_start = ?2
     RETURNING count`
  ).bind(key, start).first();
  return { count: row.count, retryAfter: start + windowSeconds - now, over: row.count > limit };
}

export async function enforce(env, key, limit, windowSeconds) {
  const r = await hit(env, key, limit, windowSeconds);
  if (r.over) {
    throw new HttpError('محاولات كثيرة، يرجى المحاولة لاحقاً', 429, { retryAfter: r.retryAfter });
  }
  return r;
}

export async function reset(env, key) {
  await env.DB.prepare('DELETE FROM rate_limits WHERE key = ?').bind(key).run();
}
