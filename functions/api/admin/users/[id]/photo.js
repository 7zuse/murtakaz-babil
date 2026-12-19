// Staff view of a user's profile photo.
import { HttpError } from '../../../../../lib/http.js';
import { requireRole } from '../../../../../lib/auth.js';
import { photoResponse } from '../../../../../lib/photo.js';

export async function onRequestGet(context) {
  requireRole(context, 'admin', 'viewer');
  const id = String(context.params.id || '');
  if (!/^\d+$/.test(id)) throw new HttpError('مستخدم غير موجود', 404);
  return photoResponse(context.env, Number(id));
}
