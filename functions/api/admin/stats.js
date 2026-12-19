import { json } from '../../../lib/http.js';
import { requireRole } from '../../../lib/auth.js';

export async function onRequestGet(context) {
  requireRole(context, 'admin', 'viewer');
  const db = context.env.DB;
  const U = "FROM users WHERE role = 'user'";
  const A = "FROM assessments a JOIN users u ON u.id = a.user_id WHERE u.role = 'user'";
  const [totals, perDay, perField, perStatus, ages, assess, perReadiness, perSkill] = await db.batch([
    db.prepare(`SELECT COUNT(*) AS total,
                       SUM(created_at >= date('now', '-6 days')) AS last7,
                       SUM(created_at >= date('now', '-29 days')) AS last30,
                       SUM(created_at >= date('now')) AS today,
                       SUM(last_login_at IS NOT NULL) AS loggedIn
                ${U}`),
    db.prepare(`SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS n ${U} AND created_at >= date('now', '-29 days') GROUP BY day ORDER BY day`),
    db.prepare(`SELECT field AS label, COUNT(*) AS n ${U} GROUP BY field ORDER BY n DESC`),
    db.prepare(`SELECT status AS label, COUNT(*) AS n ${U} GROUP BY status ORDER BY n DESC`),
    db.prepare(`SELECT CASE
                  WHEN age < 18 THEN 'أقل من 18'
                  WHEN age <= 22 THEN '18–22'
                  WHEN age <= 26 THEN '23–26'
                  WHEN age <= 30 THEN '27–30'
                  ELSE 'أكثر من 30' END AS label, COUNT(*) AS n
                FROM (SELECT CAST((julianday('now') - julianday(birth_date)) / 365.25 AS INTEGER) AS age ${U})
                GROUP BY label ORDER BY MIN(age)`),
    db.prepare(`SELECT COUNT(*) AS n, ROUND(AVG(a.readiness)) AS avgReadiness ${A}`),
    db.prepare(`SELECT a.readiness_level AS label, COUNT(*) AS n ${A} GROUP BY label ORDER BY MIN(a.readiness) DESC`),
    db.prepare(`SELECT j.value AS label, COUNT(*) AS n ${A.replace('FROM assessments a', 'FROM assessments a, json_each(a.skills) j')} GROUP BY label ORDER BY n DESC LIMIT 12`),
  ]);
  const as = assess.results[0];
  const t = totals.results[0];
  // profile photos live in their own table (migration 0004); count 0 until it exists
  let withPhoto = 0, complete = 0;
  try {
    const ph = await db.prepare(`SELECT COUNT(*) AS n, SUM(p.user_id IN (SELECT user_id FROM assessments)) AS complete
                                   FROM user_photos p JOIN users u ON u.id = p.user_id WHERE u.role = 'user'`).first();
    withPhoto = ph.n || 0; complete = ph.complete || 0;
  } catch {}
  const pct = (n) => (t.total ? Math.round((n / t.total) * 100) : null);
  return json({
    ok: true,
    totals: { total: t.total || 0, last7: t.last7 || 0, last30: t.last30 || 0, today: t.today || 0, loggedIn: t.loggedIn || 0,
              assessed: as.n || 0, avgReadiness: as.avgReadiness ?? null,
              // completion rate = share of registered users who filled in the skills & readiness form
              completionRate: pct(as.n || 0), withPhoto, fullProfileRate: pct(complete) },
    perDay: perDay.results,
    perField: perField.results,
    perStatus: perStatus.results,
    perAge: ages.results,
    perReadiness: perReadiness.results,
    perSkill: perSkill.results,
  });
}
