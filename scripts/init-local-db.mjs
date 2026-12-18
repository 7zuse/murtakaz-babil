// Applies every migrations/*.sql (except the _console copies) to the local D1 created by `npm run dev` (.wrangler/state).
// Needs `npm run dev` to have answered at least one API request first, so the file exists.
import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const dir = '.wrangler/state/v3/d1/miniflare-D1DatabaseObject';
let files = [];
try { files = readdirSync(dir).filter((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite'); } catch {}
if (!files.length) {
  console.error('No local D1 yet. Run `npm run dev`, open http://localhost:8788/api/me once, then retry.');
  process.exit(1);
}
const migrations = readdirSync('migrations').filter((f) => f.endsWith('.sql') && !f.includes('_console')).sort();
for (const f of files) {
  const db = new DatabaseSync(`${dir}/${f}`);
  for (const m of migrations) db.exec(readFileSync(`migrations/${m}`, 'utf8'));
  console.log('schema applied to', f, migrations.join(', '));
}
