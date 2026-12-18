// Admin: edit or delete one site page.
import { json, readJson, HttpError, nowIso } from '../../../../lib/http.js';
import { requireRole } from '../../../../lib/auth.js';
import { validatePage, publicPage } from '../../../../lib/pages.js';
import { audit } from '../../../../lib/audit.js';

async function load(env, id) {
  if (!/^\d+$/.test(String(id))) throw new HttpError('الصفحة غير موجودة', 404);
  const row = await env.DB.prepare('SELECT * FROM pages WHERE id = ?').bind(Number(id)).first();
  if (!row) throw new HttpError('الصفحة غير موجودة', 404);
  return row;
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  const before = await load(env, context.params.id);
  const p = validatePage(await readJson(request, 64 * 1024), { partial: true });
  const cols = Object.keys(p);
  if (cols.length) {
    try {
      await env.DB.prepare(`UPDATE pages SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ? WHERE id = ?`)
        .bind(...cols.map((c) => p[c]), nowIso(), before.id).run();
    } catch (err) {
      if (String(err && err.message).includes('UNIQUE')) throw new HttpError('هذا الرابط مستخدم لصفحة أخرى', 409, { fields: { slug: 'هذا الرابط مستخدم لصفحة أخرى' } });
      throw err;
    }
    await audit(env, request, admin, 'page.update', null, { slug: p.slug || before.slug, changed: cols });
  }
  return json({ ok: true, page: publicPage(await load(env, before.id)) });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  const before = await load(env, context.params.id);
  await env.DB.prepare('DELETE FROM pages WHERE id = ?').bind(before.id).run();
  await audit(env, request, admin, 'page.delete', null, { slug: before.slug, title: before.title });
  return json({ ok: true });
}
