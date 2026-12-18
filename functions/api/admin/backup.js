// Admin: download a full backup of the data (.sql). Contains personal data and password hashes:
// keep the file somewhere private.
import { requireRole } from '../../../lib/auth.js';
import { buildBackup } from '../../../lib/backup.js';
import { audit } from '../../../lib/audit.js';

export async function onRequestGet(context) {
  const { request, env } = context;
  const admin = requireRole(context, 'admin');
  const { sql, counts } = await buildBackup(env.DB);
  await audit(env, request, admin, 'backup.download', null, counts);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return new Response(sql, {
    headers: {
      'content-type': 'application/sql; charset=utf-8',
      'content-disposition': `attachment; filename="murtakaz-backup-${stamp}.sql"`,
      'cache-control': 'no-store',
    },
  });
}
