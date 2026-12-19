// Profile photos, kept in D1 (table user_photos, migration 0004).
// The browser shrinks the picture to a small square before upload, so each one is only a few dozen KB.
import { HttpError, nowIso } from './http.js';

export const MAX_PHOTO_BYTES = 300 * 1024;

function sniff(b) {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 12 && String.fromCharCode(...b.slice(0, 4)) === 'RIFF' && String.fromCharCode(...b.slice(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

// Reads the raw image body of a PUT request and checks it really is a small picture.
export async function readPhoto(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_PHOTO_BYTES) throw new HttpError('الصورة كبيرة جداً', 413);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) throw new HttpError('الصورة كبيرة جداً', 413);
  const mime = sniff(bytes);
  if (!mime) throw new HttpError('يجب أن تكون الصورة بصيغة JPG أو PNG أو WebP', 415);
  return { mime, data: toBase64(bytes) };
}

export async function savePhoto(env, userId, photo) {
  await env.DB.prepare(
    `INSERT INTO user_photos (user_id, mime, data, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET mime = excluded.mime, data = excluded.data, updated_at = excluded.updated_at`
  ).bind(userId, photo.mime, photo.data, nowIso()).run();
}

export async function deletePhoto(env, userId) {
  try { await env.DB.prepare('DELETE FROM user_photos WHERE user_id = ?').bind(userId).run(); } catch { /* table not created yet */ }
}

// true / false; false also when the 0004 migration hasn't been run yet
export async function hasPhoto(env, userId) {
  try { return !!(await env.DB.prepare('SELECT 1 AS x FROM user_photos WHERE user_id = ?').bind(userId).first()); } catch { return false; }
}

export async function photoResponse(env, userId) {
  let row = null;
  try { row = await env.DB.prepare('SELECT mime, data FROM user_photos WHERE user_id = ?').bind(userId).first(); } catch {}
  if (!row) throw new HttpError('لا توجد صورة', 404);
  return new Response(fromBase64(row.data), {
    headers: { 'content-type': row.mime, 'cache-control': 'private, no-store' },
  });
}
