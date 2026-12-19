import { json } from '../../lib/http.js';
import { staff2faRequired } from '../../lib/auth.js';
import { turnstileSiteKey } from '../../lib/turnstile.js';
import { READINESS_LEVELS } from '../../lib/assessment.js';
import { minAge, STATUSES, FIELDS } from '../../lib/validate.js';

export function onRequestGet({ env }) {
  return json({ minAge: minAge(env), statuses: STATUSES, fields: FIELDS, readinessLevels: READINESS_LEVELS, staff2faRequired: staff2faRequired(env), turnstileSiteKey: turnstileSiteKey(env) });
}
