// The signed-in user's skills & readiness form.
import { json, readJson, nowIso } from '../../../lib/http.js';
import { requireUser } from '../../../lib/auth.js';
import { FIELDS } from '../../../lib/validate.js';
import { SKILLS, EXPERIENCE_YEARS, WORK_TYPES, publicTest, validateAssessment, publicAssessment } from '../../../lib/assessment.js';
import { audit } from '../../../lib/audit.js';

const COLS = ['skills', 'other_skills', 'experience_years', 'experience', 'goal_job', 'goal_field', 'work_type', 'goal_text',
  'self_rating', 'test_answers', 'test_score', 'test_total', 'readiness', 'readiness_level'];

export async function onRequestGet(context) {
  const me = requireUser(context);
  const row = await context.env.DB.prepare('SELECT * FROM assessments WHERE user_id = ?').bind(me.id).first();
  return json({
    ok: true,
    options: { skills: SKILLS, experienceYears: EXPERIENCE_YEARS, workTypes: WORK_TYPES, fields: FIELDS },
    test: publicTest(),
    assessment: publicAssessment(row),
  });
}

export async function onRequestPut(context) {
  const { request, env } = context;
  const me = requireUser(context);
  const a = validateAssessment(await readJson(request, 32 * 1024));
  const now = nowIso();
  await env.DB.prepare(
    `INSERT INTO assessments (user_id, ${COLS.join(', ')}, created_at, updated_at)
     VALUES (?, ${COLS.map(() => '?').join(', ')}, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET ${COLS.map((c) => `${c} = excluded.${c}`).join(', ')}, updated_at = excluded.updated_at`
  ).bind(me.id, ...COLS.map((c) => a[c]), now, now).run();
  await audit(env, request, me, 'user.assessment', me.id, { readiness: a.readiness, test: `${a.test_score}/${a.test_total}` });
  const row = await env.DB.prepare('SELECT * FROM assessments WHERE user_id = ?').bind(me.id).first();
  return json({ ok: true, assessment: publicAssessment(row) });
}
