// "Download my data": everything the site stores about the signed-in user, as a JSON file.
import { requireUser, publicUser, USER_COLUMNS } from '../../../lib/auth.js';
import { publicAssessment } from '../../../lib/assessment.js';
import { audit } from '../../../lib/audit.js';
import { hasPhoto } from '../../../lib/photo.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const me = requireUser(context);
  const [user, assessment, history, sessions] = await env.DB.batch([
    env.DB.prepare(`SELECT ${USER_COLUMNS}, consent_at, consent_version FROM users WHERE id = ?`).bind(me.id),
    env.DB.prepare('SELECT * FROM assessments WHERE user_id = ?').bind(me.id),
    env.DB.prepare('SELECT action, details, ip, created_at FROM audit_log WHERE target_user_id = ? OR actor_id = ? ORDER BY id').bind(me.id, me.id),
    env.DB.prepare('SELECT created_at, expires_at, ip, user_agent FROM sessions WHERE user_id = ? ORDER BY created_at').bind(me.id),
  ]);
  const u = user.results[0];
  await audit(env, request, me, 'user.data_export', me.id);
  const data = {
    exportedAt: new Date().toISOString(),
    site: 'مرتكز بابل — Murtakaz Babil',
    profile: { ...publicUser(u), consentAt: u.consent_at, consentVersion: u.consent_version },
    hasProfilePhoto: await hasPhoto(env, me.id),   // the picture itself: /api/me/photo
    skillsAndReadiness: publicAssessment(assessment.results[0]),
    activity: history.results,
    sessions: sessions.results,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': `attachment; filename="murtakaz-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      'cache-control': 'no-store',
    },
  });
}
