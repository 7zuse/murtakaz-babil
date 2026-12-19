import { HttpError } from './http.js';

export function requireUser(context) {
  const u = context.data.user;
  if (!u) throw new HttpError('يجب تسجيل الدخول', 401);
  return u;
}

// viewer = read + export; admin = read + edit + roles.
// With STAFF_2FA_REQUIRED=1 set in Cloudflare, staff must turn on two-step verification
// (dashboard → الأمان) before they can open any admin data.
export function requireRole(context, ...roles) {
  const u = requireUser(context);
  if (!roles.includes(u.role)) throw new HttpError('ليست لديك صلاحية', 403);
  if (u.role !== 'user' && staff2faRequired(context.env) && !u.totp_enabled) {
    throw new HttpError('يجب تفعيل التحقق بخطوتين من تبويب الأمان أولاً', 403, { code: 'need_2fa' });
  }
  return u;
}

export function staff2faRequired(env) {
  return String((env && env.STAFF_2FA_REQUIRED) || '') === '1';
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
    twoFactor: !!row.totp_enabled,
    mustChangePassword: !!row.must_change_password,
  };
}

export const USER_COLUMNS = 'id, full_name, phone, email, birth_date, status, field, role, created_at, updated_at, last_login_at';
