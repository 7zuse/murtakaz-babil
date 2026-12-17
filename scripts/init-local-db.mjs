// Applies migrations/0001_init.sql to the local D1 created by `npm run dev` (.wrangler/state).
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
const sql = readFileSync('migrations/0001_init.sql', 'utf8');
for (const f of files) {
  new DatabaseSync(`${dir}/${f}`).exec(sql);
  console.log('schema applied to', f);
}
