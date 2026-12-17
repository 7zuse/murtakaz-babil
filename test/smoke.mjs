// End-to-end smoke test against a running dev server:
//   npm run dev   (in another terminal, after npm run db:local)
//   BASE=http://localhost:8788 SETUP_TOKEN=local-setup-token-123 node test/smoke.mjs
import assert from 'node:assert/strict';

const BASE = process.env.BASE || 'http://localhost:8788';
const SETUP = process.env.SETUP_TOKEN || 'local-setup-token-123';
const rnd = Math.floor(Math.random() * 1e9).toString().padStart(9, '0');

function client() {
  let cookie = '';
  return { call: async function call(method, path, body, headers = {}) {
    const res = await fetch(BASE + path, {
      method,
      redirect: 'manual',
      headers: { origin: BASE, cookie, ...(body ? { 'content-type': 'application/json' } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const set = res.headers.get('set-cookie');
    if (set) cookie = set.split(';')[0];
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, headers: res.headers };
  } };
}

const user = client();
const admin = client();
const anon = client();

const reg = {
  fullName: 'علي حسين كاظم', phone: '٠٧٧' + rnd.slice(0, 8), birthDate: '2001-05-04',
  email: `ali${rnd}@example.com`, password: 'pass1234', status: 'طالب جامعي', field: 'اللغات', consent: true,
};

let r = await anon.call('GET', '/api/config');
assert.equal(r.status, 200); assert.equal(r.data.minAge, 16);
assert.ok(r.headers.get('content-security-policy'));

r = await user.call('POST', '/api/register', { ...reg, consent: false });
assert.equal(r.status, 422); assert.ok(r.data.fields.consent);

r = await user.call('POST', '/api/register', { ...reg, birthDate: new Date().toISOString().slice(0, 10) });
assert.equal(r.status, 422); assert.ok(r.data.fields.birthDate);

r = await user.call('POST', '/api/register', reg);
assert.equal(r.status, 201, JSON.stringify(r.data));

r = await anon.call('POST', '/api/register', { ...reg, email: `x${rnd}@example.com` });
assert.equal(r.status, 409); assert.ok(r.data.fields.phone, 'duplicate phone rejected');

r = await anon.call('POST', '/api/register', { ...reg, phone: '+96479' + rnd.slice(0, 8), email: reg.email.toUpperCase() });
assert.equal(r.status, 409); assert.ok(r.data.fields.email, 'duplicate email rejected (case-insensitive)');

r = await user.call('GET', '/api/me');
assert.equal(r.data.user.phone, '077' + rnd.slice(0, 8));
r = await user.call('PUT', '/api/me', { field: 'البرمجة والتقنية' });
assert.equal(r.data.user.field, 'البرمجة والتقنية');
r = await user.call('GET', '/api/admin/users');
assert.equal(r.status, 403, 'normal users cannot reach admin API');

// CSRF: cross-origin POST is refused
r = await user.call('PUT', '/api/me', { field: 'اللغات' }, { origin: 'https://evil.example' });
assert.equal(r.status, 403);

// admin
r = await admin.call('POST', '/api/setup', { token: SETUP, fullName: 'Admin', email: 'admin@example.com', phone: '07800000000', password: 'adminpass12345' });
assert.ok([201, 409].includes(r.status), JSON.stringify(r.data));
r = await admin.call('POST', '/api/login', { email: 'admin@example.com', password: 'adminpass12345' });
assert.equal(r.status, 200); assert.equal(r.data.redirect, '/admin.html');

r = await admin.call('GET', '/api/admin/users?q=' + encodeURIComponent(reg.email));
assert.equal(r.data.total, 1);
const id = r.data.users[0].id;
r = await admin.call('PUT', '/api/admin/users/' + id, { status: 'خريج باحث عن عمل' });
assert.equal(r.data.user.status, 'خريج باحث عن عمل');
r = await admin.call('GET', '/api/admin/users/' + id);
assert.ok(r.data.history.some((h) => h.action === 'admin.user_update'), 'admin edit is in audit log');

r = await admin.call('GET', '/api/admin/stats');
assert.ok(r.data.totals.total >= 1);

r = await admin.call('GET', '/api/admin/export');
assert.equal(r.status, 200);
assert.ok(r.data.replace(/^\uFEFF/, '').startsWith('id,full_name'));
assert.ok(r.data.includes(reg.email));

r = await anon.call('GET', '/api/admin/export');
assert.equal(r.status, 401);

r = await anon.call('GET', '/admin.html');
assert.equal(r.status, 302);

// login lockout / rate limit
let last;
for (let i = 0; i < 9; i++) last = await anon.call('POST', '/api/login', { email: reg.email, password: 'wrong-pass1' });
assert.equal(last.status, 429, 'account locked after repeated failures');

console.log('smoke test passed');
