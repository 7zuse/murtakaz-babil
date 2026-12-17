import { json } from '../../lib/http.js';
import { minAge, STATUSES, FIELDS } from '../../lib/validate.js';

export function onRequestGet({ env }) {
  return json({ minAge: minAge(env), statuses: STATUSES, fields: FIELDS });
}
