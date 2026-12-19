// Input validation shared by registration, profile edits and admin edits.
import { HttpError } from './http.js';

export const STATUSES = ['طالب جامعي', 'طالب إعدادية', 'خريج باحث عن عمل', 'موظف يريد تطوير مهاراته'];
export const FIELDS = ['البرمجة والتقنية', 'التصميم والمحتوى', 'اللغات', 'المحاسبة والأعمال', 'التسويق الرقمي', 'مهارات التوظيف'];
export const ROLES = ['user', 'viewer', 'admin'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function toLatinDigits(text) {
  return String(text).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
}

// Accepts 07XXXXXXXXX, +9647XXXXXXXXX, 9647XXXXXXXXX, 009647XXXXXXXXX. Stores 07XXXXXXXXX.
export function normalisePhone(raw) {
  const n = toLatinDigits(String(raw || '').trim()).replace(/[\s()-]/g, '');
  let m = n.match(/^(?:\+|00)?964(7\d{9})$/);
  if (m) return '0' + m[1];
  m = n.match(/^(07\d{9})$/);
  return m ? m[1] : null;
}

export function minAge(env) {
  const v = parseInt(env.MIN_AGE ?? '16', 10);
  return Number.isFinite(v) && v >= 0 && v < 100 ? v : 16;
}

function ageOn(birth, today) {
  const [y, m, d] = birth.split('-').map(Number);
  let age = today.getUTCFullYear() - y;
  const mm = today.getUTCMonth() + 1, dd = today.getUTCDate();
  if (mm < m || (mm === m && dd < d)) age--;
  return age;
}

// Passwords that pass the letters+digits rule but are among the first ones attackers try.
const COMMON = new Set([
  'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', 'pass1234', 'pass12345', 'qwerty123', 'qwerty1234',
  'abc12345', 'abcd1234', 'abc123456', 'a1234567', 'a12345678', 'aa123456', 'asdf1234', 'zxcv1234', 'iloveyou1',
  'welcome1', 'welcome123', 'admin123', 'admin1234', 'test1234', 'user1234', 'iraq1234', 'baghdad1', 'babil123',
  'babylon1', 'murtakaz1', 'q1w2e3r4', '1q2w3e4r', '1qaz2wsx', 'letmein1', 'football1', 'monkey123', 'dragon123',
]);

export function validatePassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل';
  if (pw.length > 128) return 'كلمة المرور طويلة جداً';
  if (!/[A-Za-z\u0600-\u06FF]/.test(pw) || !/[0-9٠-٩]/.test(pw)) return 'كلمة المرور يجب أن تحتوي على حروف وأرقام';
  const lower = pw.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+(.)\2+$/.test(lower)) return 'كلمة المرور سهلة التخمين، اختر كلمة أخرى';
  return null;
}

// Validates profile fields. `partial` allows only a subset (for edits).
export function validateProfile(body, env, { partial = false } = {}) {
  const out = {};
  const errors = {};
  const has = (k) => body[k] !== undefined;

  if (!partial || has('fullName')) {
    const name = String(body.fullName ?? '').trim().replace(/\s+/g, ' ');
    if (name.split(' ').length < 2 || name.length < 5) errors.fullName = 'يرجى كتابة الاسم الأول والثاني على الأقل';
    else if (name.length > 100) errors.fullName = 'الاسم طويل جداً';
    else if (/[<>{}\\]/.test(name)) errors.fullName = 'الاسم يحتوي على رموز غير مسموحة';
    else out.full_name = name;
  }
  if (!partial || has('phone')) {
    const p = normalisePhone(body.phone);
    if (!p) errors.phone = 'أدخل رقماً عراقياً صحيحاً مثل 07701234567';
    else out.phone = p;
  }
  if (!partial || has('email')) {
    const e = String(body.email ?? '').trim().toLowerCase();
    if (!EMAIL_PATTERN.test(e) || e.length > 254) errors.email = 'أدخل بريداً إلكترونياً صحيحاً مثل name@example.com';
    else out.email = e;
  }
  if (!partial || has('birthDate')) {
    const b = String(body.birthDate ?? '');
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b) || isNaN(Date.parse(b)) || b < '1940-01-01' || b > todayStr) {
      errors.birthDate = 'أدخل تاريخ ميلاد صحيحاً';
    } else if (ageOn(b, today) < minAge(env)) {
      errors.birthDate = `يجب أن يكون عمرك ${minAge(env)} سنة على الأقل`;
    } else out.birth_date = b;
  }
  if (!partial || has('status')) {
    if (!STATUSES.includes(body.status)) errors.status = 'اختر حالة من القائمة';
    else out.status = body.status;
  }
  if (!partial || has('field')) {
    if (!FIELDS.includes(body.field)) errors.field = 'اختر مجالاً من القائمة';
    else out.field = body.field;
  }

  if (Object.keys(errors).length) throw new HttpError('يرجى تصحيح الحقول المؤشّرة', 422, { fields: errors });
  return out;
}

// Turns a UNIQUE constraint failure into a friendly field error.
export function duplicateError(err) {
  const msg = String(err && err.message || '');
  if (!msg.includes('UNIQUE')) return null;
  if (msg.includes('users.email')) return new HttpError('هذا البريد مسجّل مسبقاً', 409, { fields: { email: 'هذا البريد مسجّل مسبقاً' } });
  if (msg.includes('users.phone')) return new HttpError('رقم الهاتف مسجّل مسبقاً', 409, { fields: { phone: 'رقم الهاتف مسجّل مسبقاً' } });
  return new HttpError('البيانات مسجّلة مسبقاً', 409);
}
