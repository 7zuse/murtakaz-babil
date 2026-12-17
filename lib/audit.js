import { clientIp } from './http.js';

export async function audit(env, request, actor, action, targetUserId = null, details = null) {
  await env.DB.prepare(
    'INSERT INTO audit_log (actor_id, actor_email, action, target_user_id, details, ip) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(
    actor ? actor.id : null,
    actor ? actor.email : null,
    action,
    targetUserId,
    details ? JSON.stringify(details) : null,
    clientIp(request)
  ).run();
}

// Returns { column: [old, new] } for the columns that actually changed.
export function diff(before, after) {
  const changes = {};
  for (const [k, v] of Object.entries(after)) {
    if (before[k] !== v) changes[k] = [before[k], v];
  }
  return changes;
}
