// Public view of an admin-made page: /p/<slug>
import { renderPage, notFoundPage, SLUG_PATTERN } from '../../lib/pages.js';

export async function onRequestGet(context) {
  const slug = String(context.params.slug || '').toLowerCase();
  const row = SLUG_PATTERN.test(slug)
    ? await context.env.DB.prepare('SELECT title, body FROM pages WHERE slug = ?').bind(slug).first()
    : null;
  return new Response(row ? renderPage(row) : notFoundPage(), {
    status: row ? 200 : 404,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' },
  });
}
