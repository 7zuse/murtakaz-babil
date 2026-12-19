// The signed-in user's profile photo: GET shows it, PUT (raw image body) replaces it, DELETE removes it.
import { json } from '../../../lib/http.js';
import { requireUser } from '../../../lib/auth.js';
import { audit } from '../../../lib/audit.js';
import { readPhoto, savePhoto, deletePhoto, photoResponse } from '../../../lib/photo.js';

export async function onRequestGet(context) {
  const me = requireUser(context);
  return photoResponse(context.env, me.id);
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const me = requireUser(context);
  const photo = await readPhoto(request);
  await savePhoto(env, me.id, photo);
  await audit(env, request, me, 'user.photo', me.id);
  return json({ ok: true });
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const me = requireUser(context);
  await deletePhoto(env, me.id);
  await audit(env, request, me, 'user.photo_delete', me.id);
  return json({ ok: true });
}
