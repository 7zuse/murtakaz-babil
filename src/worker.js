// Entry point when the site runs as a Cloudflare *Worker* (Workers & Pages → Workers, with static assets).
// It reuses the exact same handlers as the Pages Functions in /functions, so both deploy styles behave the same.
import * as middleware from '../functions/_middleware.js';
import * as config from '../functions/api/config.js';
import * as register from '../functions/api/register.js';
import * as login from '../functions/api/login.js';
import * as login2fa from '../functions/api/login-2fa.js';
import * as me2fa from '../functions/api/me/2fa.js';
import * as logout from '../functions/api/logout.js';
import * as setup from '../functions/api/setup.js';
import * as me from '../functions/api/me/index.js';
import * as mePassword from '../functions/api/me/password.js';
import * as adminUsers from '../functions/api/admin/users/index.js';
import * as adminUser from '../functions/api/admin/users/[id].js';
import * as adminStats from '../functions/api/admin/stats.js';
import * as adminAudit from '../functions/api/admin/audit.js';
import * as adminExport from '../functions/api/admin/export.js';
import * as meAssessment from '../functions/api/me/assessment.js';
import * as meExport from '../functions/api/me/export.js';
import * as meDelete from '../functions/api/me/delete.js';
import * as mePhoto from '../functions/api/me/photo.js';
import * as adminUserPhoto from '../functions/api/admin/users/[id]/photo.js';
import * as adminUserPassword from '../functions/api/admin/users/[id]/password.js';
import * as pages from '../functions/api/pages.js';
import * as adminPages from '../functions/api/admin/pages/index.js';
import * as adminPage from '../functions/api/admin/pages/[id].js';
import * as pageView from '../functions/p/[slug].js';
import { error } from '../lib/http.js';
import { cleanup } from '../lib/cleanup.js';
import { notFoundPage } from '../lib/pages.js';

const ROUTES = [
  ['/api/config', config],
  ['/api/register', register],
  ['/api/login', login],
  ['/api/login-2fa', login2fa],
  ['/api/logout', logout],
  ['/api/setup', setup],
  ['/api/me', me],
  ['/api/me/password', mePassword],
  ['/api/me/2fa', me2fa],
  ['/api/admin/users', adminUsers],
  [/^\/api\/admin\/users\/([^/]+)\/photo$/, adminUserPhoto, ['id']],
  [/^\/api\/admin\/users\/([^/]+)\/password$/, adminUserPassword, ['id']],
  [/^\/api\/admin\/users\/([^/]+)$/, adminUser, ['id']],
  ['/api/admin/stats', adminStats],
  ['/api/admin/audit', adminAudit],
  ['/api/admin/export', adminExport],
  ['/api/me/assessment', meAssessment],
  ['/api/me/export', meExport],
  ['/api/me/delete', meDelete],
  ['/api/me/photo', mePhoto],
  ['/api/pages', pages],
  ['/api/admin/pages', adminPages],
  [/^\/api\/admin\/pages\/([^/]+)$/, adminPage, ['id']],
];

// Admin-made pages: /p/<slug>
const PAGE_VIEW = /^\/p\/([^/]+)\/?$/;

function match(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
  for (const [pattern, mod, names] of ROUTES) {
    if (typeof pattern === 'string' && pattern === path) return { mod, params: {} };
    if (pattern instanceof RegExp) {
      const m = path.match(pattern);
      if (m) return { mod, params: Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(m[i + 1])])) };
    }
  }
  return null;
}

function handlerFor(mod, method) {
  const name = 'onRequest' + method.charAt(0) + method.slice(1).toLowerCase();
  return mod[name] || mod.onRequest || null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const route = url.pathname.startsWith('/api/') ? match(url.pathname) : null;
    const data = {};

    const next = async () => {
      if (url.pathname.startsWith('/api/')) {
        if (!route) return error('غير موجود', 404);
        const h = handlerFor(route.mod, request.method === 'HEAD' ? 'GET' : request.method);
        if (!h) return error('الطريقة غير مسموحة', 405);
        return h({ request, env, params: route.params, data, waitUntil: ctx.waitUntil.bind(ctx) });
      }
      const pv = url.pathname.match(PAGE_VIEW);
      if (pv && (request.method === 'GET' || request.method === 'HEAD')) {
        return pageView.onRequestGet({ request, env, params: { slug: pv[1] }, data });
      }
      const res = await env.ASSETS.fetch(request);
      // unknown address: show the site's own "page not found" page instead of a blank error
      if (res.status === 404 && (request.method === 'GET' || request.method === 'HEAD')) {
        return new Response(notFoundPage(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
      }
      return res;
    };

    return middleware.onRequest({ request, env, params: {}, data, next, waitUntil: ctx.waitUntil.bind(ctx) });
  },

  // Daily cron (wrangler.jsonc → triggers): delete expired sessions, login tickets and old rate-limit rows.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(cleanup(env));
  },
};
