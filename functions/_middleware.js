// Runs before every request (pages and API): error handling, CSRF check, auth guard, security headers.
import { error, HttpError } from '../lib/http.js';
import { getSessionUser } from '../lib/session.js';
import { clientIp } from '../lib/http.js';
import { notFoundPage } from '../lib/pages.js';

const CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",      // Turnstile
  "frame-src https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

function withHeaders(response) {
  const r = new Response(response.body, response);
  const h = r.headers;
  h.set('Content-Security-Policy', CSP);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('X-Frame-Options', 'DENY');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  return r;
}

// Pages that need a signed-in user. Admin pages also need an admin/viewer role.
const USER_PAGES = ['/profile', '/profile.html', '/skills', '/skills.html', '/report', '/report.html'];
const ADMIN_PAGES = ['/admin', '/admin.html'];
const SETUP_PAGES = ['/setup', '/setup.html'];
const AUTH_APIS = ['/api/login', '/api/login-2fa', '/api/register', '/api/setup'];
const CHANGE_PAGES = ['/change-password', '/change-password.html'];
// While someone still has the temporary password an admin gave them, only these work:
const CHANGE_APIS = ['/api/me', '/api/me/password', '/api/logout', '/api/config', '/api/pages'];

// To anyone who isn't staff, admin pages and the admin API look like they don't exist.
function notFound(path) {
  if (path.startsWith('/api/')) return error('غير موجود', 404);
  return new Response(notFoundPage(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
const isStaff = (u) => !!u && (u.role === 'admin' || u.role === 'viewer');

// Cloudflare's built-in rate limiter (wrangler.jsonc → ratelimits). Counted per IP, costs no database writes.
// Skipped where the binding doesn't exist (Pages, local dev without it).
async function overLimit(binding, key) {
  if (!binding || typeof binding.limit !== 'function') return false;
  try { return !(await binding.limit({ key })).success; } catch { return false; }
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  try {
    if (!env.DB) return withHeaders(error('قاعدة البيانات غير مربوطة (D1 binding "DB")', 500));

    // CSRF: state-changing API calls must come from our own origin.
    // (The CSV export with a Bearer token is a GET, so Power BI is not affected.)
    if (url.pathname.startsWith('/api/') && !['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers.get('origin');
      if (!origin || origin !== url.origin) return withHeaders(error('طلب مرفوض', 403));
    }

    const path = url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : url.pathname;
    if (path.startsWith('/api/')) {
      const ip = clientIp(request);
      if (await overLimit(env.API_LIMITER, ip)
        || (AUTH_APIS.includes(path) && request.method === 'POST' && await overLimit(env.AUTH_LIMITER, ip))) {
        const r = error('محاولات كثيرة، يرجى المحاولة لاحقاً', 429);
        r.headers.set('retry-after', '60');
        return withHeaders(r);
      }
    }

    context.data.user = await getSessionUser(env, request);
    const u = context.data.user;

    // Admin API: staff only. The CSV export also accepts the Power BI token (checked in export.js).
    if (path.startsWith('/api/admin/') && !isStaff(u)) {
      const powerBi = path === '/api/admin/export' && (request.headers.get('authorization') || '').startsWith('Bearer ');
      if (!powerBi) return withHeaders(notFound(path));
    }
    // The first-admin setup page only exists while SETUP_TOKEN is set.
    if (SETUP_PAGES.includes(path) && !env.SETUP_TOKEN) return withHeaders(notFound(path));

    if (USER_PAGES.includes(path) && !context.data.user) {
      return withHeaders(Response.redirect(`${url.origin}/login.html?next=${encodeURIComponent(path)}`, 302));
    }
    if (ADMIN_PAGES.includes(path) && !isStaff(u)) return withHeaders(notFound(path));

    // An admin reset this password: send the person to choose their own before anything else.
    if (u && u.must_change_password) {
      if (USER_PAGES.includes(path) || ADMIN_PAGES.includes(path)) {
        return withHeaders(Response.redirect(`${url.origin}/change-password.html`, 302));
      }
      const allowed = CHANGE_APIS.includes(path) && !(path === '/api/me' && request.method !== 'GET');
      if (path.startsWith('/api/') && !allowed) {
        return withHeaders(error('يجب اختيار كلمة مرور جديدة أولاً', 403, { code: 'must_change_password' }));
      }
    }
    if (CHANGE_PAGES.includes(path) && !u) {
      return withHeaders(Response.redirect(`${url.origin}/login.html?next=/change-password.html`, 302));
    }

    const response = await context.next();
    return withHeaders(response);
  } catch (err) {
    if (err instanceof HttpError) {
      const headers = err.status === 429 && err.extra.retryAfter ? { 'retry-after': String(err.extra.retryAfter) } : {};
      const r = error(err.message, err.status, err.extra);
      for (const [k, v] of Object.entries(headers)) r.headers.set(k, v);
      return withHeaders(r);
    }
    console.error(err && err.stack || err);
    return withHeaders(error('حدث خطأ غير متوقع، حاول مرة أخرى', 500));
  }
}
