// Admin: list and create site pages.
import { json, readJson, HttpError } from '../../../../lib/http.js';
import { requireRole } from '../../../../lib/auth.js';
import { validatePage, publicPage } from '../../../../lib/pages.js';
import { audit } from '../../../../lib/audit.js';

export async function onRequestGet(context) {
  requireRole(context, 'admin');
  const rows = await context.env.DB.prepare('SELECT * FROM pages ORDER BY id DESC').all();
  return json({ ok: true, pages: rows.results.map(publicPage) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  const p = validatePage(await readJson(request, 64 * 1024));
  let row;
  try {
    row = await env.DB.prepare(
      'INSERT INTO pages (slug, title, body, show_in_footer, created_by) VALUES (?, ?, ?, ?, ?) RETURNING *'
    ).bind(p.slug, p.title, p.body, p.show_in_footer ?? 1, admin.id).first();
  } catch (err) {
    if (String(err && err.message).includes('UNIQUE')) throw new HttpError('هذا الرابط مستخدم لصفحة أخرى', 409, { fields: { slug: 'هذا الرابط مستخدم لصفحة أخرى' } });
    throw err;
  }
  await audit(env, request, admin, 'page.create', null, { slug: p.slug, title: p.title });
  return json({ ok: true, page: publicPage(row) }, 201);
}
