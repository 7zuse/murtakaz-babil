import { json } from '../../../lib/http.js';
import { requireRole } from '../../../lib/auth.js';

export async function onRequestGet(context) {
  requireRole(context, 'admin');
  const url = new URL(context.request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const rows = await context.env.DB.prepare(
    `SELECT a.id, a.actor_email, a.action, a.target_user_id, u.full_name AS target_name, a.details, a.ip, a.created_at
       FROM audit_log a LEFT JOIN users u ON u.id = a.target_user_id
      ORDER BY a.id DESC LIMIT 50 OFFSET ?`
  ).bind((page - 1) * 50).all();
  return json({ ok: true, page, entries: rows.results });
}
