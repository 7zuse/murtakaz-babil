// Public list of admin-made pages shown in the footer.
import { json } from '../../lib/http.js';

export async function onRequestGet({ env }) {
  const rows = await env.DB.prepare('SELECT slug, title FROM pages WHERE show_in_footer = 1 ORDER BY id').all();
  return json({ ok: true, pages: rows.results });
}
