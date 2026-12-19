// Deletes a user and everything that identifies them. The audit log keeps that an action happened
// (needed for security), but the personal values stored in it are removed.
import { deletePhoto } from './photo.js';

export async function eraseUser(env, userId) {
  const db = env.DB;
  await deletePhoto(env, userId);
  await db.batch([
    db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId),
    db.prepare('DELETE FROM assessments WHERE user_id = ?').bind(userId),
    db.prepare('UPDATE audit_log SET details = NULL WHERE target_user_id = ?').bind(userId),
    db.prepare('UPDATE audit_log SET actor_email = NULL, ip = NULL WHERE actor_id = ?').bind(userId),
    db.prepare('DELETE FROM users WHERE id = ?').bind(userId),
  ]);
}
