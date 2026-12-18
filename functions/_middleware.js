// Runs before every request (pages and API): error handling, CSRF check, auth guard, security headers.
import { error, HttpError } from '../lib/http.js';
import { getSessionUser } from '../lib/session.js';

const CSP = [
  "default-src 'self'",
  "script-src 'self'",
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
const USER_PAGES = ['/profile', '/profile.html', '/skills', '/skills.html'];
const ADMIN_PAGES = ['/admin', '/admin.html'];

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

    context.data.user = await getSessionUser(env, request);

    const path = url.pathname;
    if (USER_PAGES.includes(path) && !context.data.user) {
      return withHeaders(Response.redirect(`${url.origin}/login.html?next=${encodeURIComponent(path)}`, 302));
    }
    if (ADMIN_PAGES.includes(path)) {
      const u = context.data.user;
      if (!u) return withHeaders(Response.redirect(`${url.origin}/login.html?next=/admin.html`, 302));
      if (u.role !== 'admin' && u.role !== 'viewer') return withHeaders(Response.redirect(`${url.origin}/profile.html`, 302));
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
