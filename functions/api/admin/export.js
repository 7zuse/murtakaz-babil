// CSV export for Power BI / Excel.
// Signed-in admins/viewers download it from the dashboard.
// Power BI can also pull it on a schedule with:  Authorization: Bearer <EXPORT_TOKEN>
import { requireRole } from '../../../lib/auth.js';
import { safeEqual } from '../../../lib/crypto.js';
import { userFilters } from '../../../lib/filters.js';
import { audit } from '../../../lib/audit.js';
import { enforce } from '../../../lib/ratelimit.js';
import { clientIp } from '../../../lib/http.js';

const COLUMNS = [
  ['id', 'id'], ['full_name', 'full_name'], ['phone', 'phone'], ['email', 'email'],
  ['birth_date', 'birth_date'], ['age', 'age'], ['status', 'status'], ['field', 'field'],
  ['created_at', 'registered_at'], ['last_login_at', 'last_login_at'], ['updated_at', 'updated_at'],
  // skills & readiness form (empty until the user fills it)
  ['skills', 'skills'], ['other_skills', 'other_skills'], ['experience_years', 'experience_years'], ['experience', 'experience'],
  ['goal_job', 'goal_job'], ['goal_field', 'goal_field'], ['work_type', 'work_type'], ['goal_text', 'goal_text'],
  ['self_rating', 'self_rating'], ['test_score', 'test_score'], ['test_total', 'test_total'],
  ['readiness', 'readiness'], ['readiness_level', 'readiness_level'], ['assessed_at', 'assessed_at'],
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
  if (auth.startsWith('Bearer ') && !viaToken) {
    // a wrong Power BI token: slow down guessing and leave a trace
    await enforce(env, `export:badtoken:${clientIp(request)}`, 10, 3600);
    await audit(env, request, null, 'export.token_fail', null);
  }
  if (!viaToken) actor = requireRole(context, 'admin', 'viewer');

  const { sql, args } = userFilters(new URL(request.url));
  const rows = await env.DB.prepare(
    `SELECT * FROM (
       SELECT u.id, u.full_name, u.phone, u.email, u.birth_date,
              CAST((julianday('now') - julianday(u.birth_date)) / 365.25 AS INTEGER) AS age,
              u.status, u.field, u.role, u.created_at, u.last_login_at, u.updated_at,
              a.skills, a.other_skills, a.experience_years, a.experience, a.goal_job, a.goal_field, a.work_type,
              a.goal_text, a.self_rating, a.test_score, a.test_total, a.readiness, a.readiness_level, a.updated_at AS assessed_at
         FROM users u LEFT JOIN assessments a ON a.user_id = u.id
     ) ${sql} ORDER BY id`
  ).bind(...args).all();
  for (const r of rows.results) {
    // "a | b | c" reads better in Excel / Power BI than a JSON array
    if (r.skills) { try { r.skills = JSON.parse(r.skills).join(' | '); } catch {} }
  }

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
