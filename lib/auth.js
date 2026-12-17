import { HttpError } from './http.js';

export function requireUser(context) {
  const u = context.data.user;
  if (!u) throw new HttpError('يجب تسجيل الدخول', 401);
  return u;
}

// viewer = read + export; admin = read + edit + roles.
export function requireRole(context, ...roles) {
  const u = requireUser(context);
  if (!roles.includes(u.role)) throw new HttpError('ليست لديك صلاحية', 403);
  return u;
}

export function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    birthDate: row.birth_date,
    status: row.status,
    field: row.field,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at,
  };
}

export const USER_COLUMNS = 'id, full_name, phone, email, birth_date, status, field, role, created_at, updated_at, last_login_at';
