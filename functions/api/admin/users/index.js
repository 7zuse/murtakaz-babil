import { json } from '../../../../lib/http.js';
import { requireRole, publicUser, USER_COLUMNS } from '../../../../lib/auth.js';
import { userFilters } from '../../../../lib/filters.js';

const SORTS = { newest: 'created_at DESC', oldest: 'created_at ASC', name: 'full_name ASC' };

export async function onRequestGet(context) {
  requireRole(context, 'admin', 'viewer');
  const url = new URL(context.request.url);
  const { sql, args } = userFilters(url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const size = Math.min(100, Math.max(1, parseInt(url.searchParams.get('pageSize') || '25', 10) || 25));
  const order = SORTS[url.searchParams.get('sort')] || SORTS.newest;

  const db = context.env.DB;
  const [total, rows] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS n FROM users ${sql}`).bind(...args).first(),
    db.prepare(`SELECT ${USER_COLUMNS} FROM users ${sql} ORDER BY ${order} LIMIT ? OFFSET ?`)
      .bind(...args, size, (page - 1) * size).all(),
  ]);
  return json({ ok: true, total: total.n, page, pageSize: size, users: rows.results.map(publicUser) });
}
