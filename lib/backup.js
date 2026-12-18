// Builds a .sql backup of the site's data: one INSERT per line, no comments, so it can be pasted into
// the D1 console or run with `wrangler d1 execute <db> --remote --file backup.sql` after the schema.
export const BACKUP_TABLES = ['users', 'assessments', 'pages', 'audit_log'];

function hex(s) {
  return [...new TextEncoder().encode(s)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sqlValue(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  const s = String(v);
  // text with line breaks is stored as hex so that pasting into the console cannot break it
  if (/[\r\n]/.test(s)) return `CAST(X'${hex(s)}' AS TEXT)`;
  return `'${s.replace(/'/g, "''")}'`;
}

export async function buildBackup(db) {
  const lines = [];
  const counts = {};
  for (const table of BACKUP_TABLES) {
    const rows = (await db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()).results;
    counts[table] = rows.length;
    for (const r of rows) {
      const cols = Object.keys(r);
      lines.push(`INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((c) => sqlValue(r[c])).join(', ')});`);
    }
  }
  return { sql: lines.join('\n') + '\n', counts };
}
