import { json } from '../../../lib/http.js';
import { requireRole } from '../../../lib/auth.js';

// Audit-log viewer: 50 rows a page, newest first, with optional filters
//   action=<exact action>  q=<text in actor email or user name>  from/to=YYYY-MM-DD  user=<id>
export async function onRequestGet(context) {
  requireRole(context, 'admin');
  const url = new URL(context.request.url);
  const p = url.searchParams;
  const page = Math.max(1, parseInt(p.get('page') || '1', 10) || 1);
  const where = [];
  const args = [];
  const action = (p.get('action') || '').trim();
  if (/^[a-z0-9_.]{1,40}$/.test(action)) { where.push('a.action = ?'); args.push(action); }
  else if (/^[a-z0-9_]{1,20}\.\*$/.test(action)) { where.push('a.action LIKE ?'); args.push(action.slice(0, -1) + '%'); }
  const q = (p.get('q') || '').trim().slice(0, 100);
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    where.push("(a.actor_email LIKE ? ESCAPE '\\' OR u.full_name LIKE ? ESCAPE '\\' OR a.ip LIKE ? ESCAPE '\\')");
    args.push(like, like, like);
  }
  const user = p.get('user');
  if (user && /^\d+$/.test(user)) { where.push('a.target_user_id = ?'); args.push(Number(user)); }
  const from = p.get('from');
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { where.push('a.created_at >= ?'); args.push(from); }
  const to = p.get('to');
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { where.push("a.created_at < date(?, '+1 day')"); args.push(to); }
  const sql = where.length ? 'WHERE ' + where.join(' AND ') : '';

  const db = context.env.DB;
  const [total, rows, actions] = await db.batch([
    db.prepare(`SELECT COUNT(*) AS n FROM audit_log a LEFT JOIN users u ON u.id = a.target_user_id ${sql}`).bind(...args),
    db.prepare(
      `SELECT a.id, a.actor_email, a.action, a.target_user_id, u.full_name AS target_name, a.details, a.ip, a.created_at
         FROM audit_log a LEFT JOIN users u ON u.id = a.target_user_id
        ${sql} ORDER BY a.id DESC LIMIT 50 OFFSET ?`
    ).bind(...args, (page - 1) * 50),
    db.prepare('SELECT action, COUNT(*) AS n FROM audit_log GROUP BY action ORDER BY action'),
  ]);
  return json({ ok: true, page, total: total.results[0].n, entries: rows.results, actions: actions.results });
}
