// CSV export for Power BI / Excel.
// Signed-in admins/viewers download it from the dashboard.
// Power BI can also pull it on a schedule with:  Authorization: Bearer <EXPORT_TOKEN>
import { requireRole } from '../../../lib/auth.js';
import { safeEqual } from '../../../lib/crypto.js';
import { userFilters } from '../../../lib/filters.js';
import { audit } from '../../../lib/audit.js';

const COLUMNS = [
  ['id', 'id'], ['full_name', 'full_name'], ['phone', 'phone'], ['email', 'email'],
  ['birth_date', 'birth_date'], ['age', 'age'], ['status', 'status'], ['field', 'field'],
  ['created_at', 'registered_at'], ['last_login_at', 'last_login_at'], ['updated_at', 'updated_at'],
];

function cell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;           // stop spreadsheet formula injection
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  let actor = context.data.user;
  const auth = request.headers.get('authorization') || '';
  const viaToken = auth.startsWith('Bearer ') && env.EXPORT_TOKEN && env.EXPORT_TOKEN.length >= 32
    && safeEqual(auth.slice(7).trim(), env.EXPORT_TOKEN);
  if (!viaToken) actor = requireRole(context, 'admin', 'viewer');

  const { sql, args } = userFilters(new URL(request.url));
  const rows = await env.DB.prepare(
    `SELECT id, full_name, phone, email, birth_date,
            CAST((julianday('now') - julianday(birth_date)) / 365.25 AS INTEGER) AS age,
            status, field, created_at, last_login_at, updated_at
       FROM users ${sql} ORDER BY id`
  ).bind(...args).all();

  const lines = [COLUMNS.map((c) => c[1]).join(',')];
  for (const r of rows.results) lines.push(COLUMNS.map(([k]) => cell(r[k])).join(','));
  // BOM so Excel / Power BI read Arabic text as UTF-8
  const body = '\uFEFF' + lines.join('\r\n') + '\r\n';

  await audit(env, request, viaToken ? { id: null, email: 'powerbi-token' } : actor, 'export.csv', null, { rows: rows.results.length });
  const day = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="murtakaz-users-${day}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
