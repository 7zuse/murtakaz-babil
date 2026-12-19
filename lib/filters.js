// Builds the WHERE clause shared by the admin list and the CSV export.
import { STATUSES, FIELDS, ROLES } from './validate.js';
import { READINESS_LEVELS } from './assessment.js';

export function userFilters(url, { defaultRole = 'user' } = {}) {
  const p = url.searchParams;
  const where = [];
  const args = [];

  const role = p.get('role') ?? defaultRole;
  if (role && role !== 'all' && ROLES.includes(role)) { where.push('role = ?'); args.push(role); }

  const q = (p.get('q') || '').trim().slice(0, 100);
  if (q) {
    const like = `%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    where.push("(full_name LIKE ? ESCAPE '\\' OR email LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\')");
    args.push(like, like, like);
  }
  const status = p.get('status');
  if (status && STATUSES.includes(status)) { where.push('status = ?'); args.push(status); }
  const field = p.get('field');
  if (field && FIELDS.includes(field)) { where.push('field = ?'); args.push(field); }
  const from = p.get('from');
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) { where.push('created_at >= ?'); args.push(from); }
  const to = p.get('to');
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) { where.push('created_at < date(?, \'+1 day\')'); args.push(to); }

  // skills & readiness form: filled in or not, and the readiness level it gave
  const form = p.get('form');
  if (form === 'done') where.push('id IN (SELECT user_id FROM assessments)');
  if (form === 'missing') where.push('id NOT IN (SELECT user_id FROM assessments)');
  const level = p.get('readiness');
  if (level && READINESS_LEVELS.includes(level)) { where.push('id IN (SELECT user_id FROM assessments WHERE readiness_level = ?)'); args.push(level); }

  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', args };
}
