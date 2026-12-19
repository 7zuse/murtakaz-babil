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
  }, raw: async function raw(method, path, bytes, type) {
    const res = await fetch(BASE + path, { method, headers: { origin: BASE, cookie, 'content-type': type }, body: bytes });
    return { status: res.status, type: res.headers.get('content-type'), bytes: new Uint8Array(await res.arrayBuffer()) };
  } };
}

const user = client();
const admin = client();
const anon = client();

const reg = {
  fullName: 'علي حسين كاظم', phone: '٠٧٧' + rnd.slice(0, 8), birthDate: '2001-05-04',
  email: `ali${rnd}@example.com`, password: 'nahrain2024x', status: 'طالب جامعي', field: 'اللغات', consent: true,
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
assert.equal(r.status, 404, 'admin API is hidden from normal users');
r = await user.call('GET', '/admin.html');
assert.equal(r.status, 404, 'admin page is hidden from normal users');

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
assert.equal(r.status, 404);

r = await anon.call('GET', '/admin.html');
assert.equal(r.status, 404, 'admin page hidden when signed out');

// skills & readiness form
r = await user.call('GET', '/api/me/assessment');
assert.equal(r.status, 200); assert.equal(r.data.assessment, null);
assert.equal(r.data.test.length, 6);
assert.ok(!JSON.stringify(r.data.test).includes('answer'), 'correct answers are not sent to the browser');
const form = {
  skills: [r.data.options.skills[0], r.data.options.skills[1]], otherSkills: 'Photoshop', experienceYears: r.data.options.experienceYears[2],
  experience: 'تدريب صيفي', goalJob: 'مطوّر ويب', goalField: r.data.options.fields[0], workType: r.data.options.workTypes[0],
  goalText: 'دورة متقدمة', selfRating: 4, answers: { q1: 'a', q2: 'b', q3: 'c', q4: 'a', q5: 'd', q6: 'a' },
};
r = await user.call('PUT', '/api/me/assessment', { ...form, answers: { q1: 'a' } });
assert.equal(r.status, 422); assert.ok(r.data.fields.test);
r = await user.call('PUT', '/api/me/assessment', { ...form, skills: ['<script>'] });
assert.equal(r.status, 422); assert.ok(r.data.fields.skills);
r = await user.call('PUT', '/api/me/assessment', form);
assert.equal(r.status, 200, JSON.stringify(r.data));
assert.equal(r.data.assessment.testScore, 5);
// 5/6*50 + 70/4 + 3/4*25 = 41.67 + 17.5 + 18.75 = 78
assert.equal(r.data.assessment.readiness, 78);
assert.equal(r.data.assessment.readinessLevel, 'جاهز لسوق العمل');
r = await admin.call('GET', '/api/admin/users/' + id);
assert.equal(r.data.assessment.goalJob, 'مطوّر ويب');
r = await admin.call('GET', '/api/admin/stats');
assert.ok(r.data.totals.assessed >= 1); assert.ok(r.data.perSkill.length >= 1);
r = await admin.call('GET', '/api/admin/export?q=' + encodeURIComponent(reg.email));
assert.ok(r.data.split('\r\n')[0].includes('readiness_level'));
assert.ok(r.data.includes('مطوّر ويب'));
r = await admin.call('GET', '/api/admin/stats');
assert.ok(r.data.totals.completionRate > 0 && r.data.totals.completionRate <= 100);

// filters: skills form done / missing, readiness level
r = await admin.call('GET', '/api/admin/users?form=done&q=' + encodeURIComponent(reg.email));
assert.equal(r.data.total, 1);
r = await admin.call('GET', '/api/admin/users?form=missing&q=' + encodeURIComponent(reg.email));
assert.equal(r.data.total, 0);
r = await admin.call('GET', '/api/admin/users?readiness=' + encodeURIComponent('جاهز لسوق العمل') + '&q=' + encodeURIComponent(reg.email));
assert.equal(r.data.total, 1);
r = await admin.call('GET', '/api/admin/export?readiness=' + encodeURIComponent('يحتاج إلى تأهيل') + '&q=' + encodeURIComponent(reg.email));
assert.equal(r.data.trim().split('\r\n').length, 1, 'export honours the readiness filter');

// profile photo
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]);
r = await user.raw('PUT', '/api/me/photo', new Uint8Array([60, 115, 118, 103, 62]), 'image/jpeg');
assert.equal(r.status, 415, 'non-image rejected');
r = await user.raw('PUT', '/api/me/photo', new Uint8Array(400 * 1024).fill(0xff), 'image/jpeg');
assert.equal(r.status, 413, 'big image rejected');
r = await user.raw('PUT', '/api/me/photo', jpeg, 'image/jpeg');
assert.equal(r.status, 200);
r = await user.call('GET', '/api/me');
assert.equal(r.data.user.hasPhoto, true);
r = await user.raw('GET', '/api/me/photo');
assert.equal(r.type, 'image/jpeg'); assert.deepEqual([...r.bytes], [...jpeg]);
r = await admin.raw('GET', '/api/admin/users/' + id + '/photo');
assert.equal(r.status, 200);
r = await user.raw('GET', '/api/admin/users/' + id + '/photo');
assert.equal(r.status, 404, 'admin photo route hidden from users');
r = await anon.raw('GET', '/api/me/photo');
assert.equal(r.status, 401);
r = await admin.call('GET', '/api/admin/stats');
assert.ok(r.data.totals.withPhoto >= 1);

// audit-log viewer filters
r = await admin.call('GET', '/api/admin/audit?action=user.photo');
assert.ok(r.data.total >= 1 && r.data.entries.every((e) => e.action === 'user.photo'));
assert.ok(r.data.actions.some((a) => a.action === 'user.photo'));
r = await admin.call('GET', '/api/admin/audit?q=' + encodeURIComponent(reg.email));
assert.ok(r.data.entries.length >= 1);
r = await admin.call('GET', '/api/admin/audit?from=2000-01-01&to=2000-01-02');
assert.equal(r.data.total, 0);

// pages: report needs login, unknown address gets the site's 404 page
r = await anon.call('GET', '/report.html');
assert.equal(r.status, 302);
r = await user.call('GET', '/report');
assert.equal(r.status, 200);
r = await anon.call('GET', '/no-such-page-' + rnd);
assert.equal(r.status, 404); assert.ok(String(r.data).includes('الصفحة غير موجودة'));

// admin pages
r = await user.call('POST', '/api/admin/pages', { title: 'x', slug: 'x', body: 'x' });
assert.equal(r.status, 404, 'normal users cannot create pages');
const slug = 'test-' + rnd;
r = await admin.call('POST', '/api/admin/pages', { title: 'تواصل معنا', slug: 'Bad Slug!', body: 'x' });
assert.equal(r.status, 422); assert.ok(r.data.fields.slug);
r = await admin.call('POST', '/api/admin/pages', { title: 'تواصل <معنا>', slug, body: '## عنوان\nفقرة <b>x</b> https://example.com/a?b=1&c=2\n\n- نقطة\n- <img src=x onerror=alert(1)>' });
assert.equal(r.status, 201, JSON.stringify(r.data));
const pageId = r.data.page.id;
r = await admin.call('POST', '/api/admin/pages', { title: 'dup', slug, body: 'x' });
assert.equal(r.status, 409);
r = await anon.call('GET', '/p/' + slug);
assert.equal(r.status, 200);
assert.ok(r.data.includes('<h2>عنوان</h2>'));
assert.ok(r.data.includes('&lt;img src=x onerror=alert(1)&gt;') && !r.data.includes('<img src=x'), 'page body is escaped');
assert.ok(r.data.includes('تواصل &lt;معنا&gt;'));
assert.ok(r.data.includes('href="https://example.com/a?b=1&amp;c=2"'));
assert.ok(r.headers.get('content-security-policy'), 'security headers on custom pages');
r = await anon.call('GET', '/api/pages');
assert.ok(r.data.pages.some((p) => p.slug === slug));
r = await admin.call('PUT', '/api/admin/pages/' + pageId, { title: 'تواصل معنا', showInFooter: false });
assert.equal(r.data.page.title, 'تواصل معنا');
r = await anon.call('GET', '/api/pages');
assert.ok(!r.data.pages.some((p) => p.slug === slug), 'hidden from footer');
r = await admin.call('DELETE', '/api/admin/pages/' + pageId);
assert.equal(r.status, 200);
r = await anon.call('GET', '/p/' + slug);
assert.equal(r.status, 404);

// download my data
r = await user.call('GET', '/api/me/export');
assert.equal(r.status, 200);
assert.equal(r.data.profile.email, reg.email);
assert.equal(r.data.skillsAndReadiness.goalJob, 'مطوّر ويب');
assert.ok(!JSON.stringify(r.data).includes('password_hash'));

// delete my account
r = await user.call('POST', '/api/me/delete', { password: 'wrong-pass1' });
assert.equal(r.status, 422);
r = await user.call('POST', '/api/me/delete', { password: reg.password }, { origin: 'https://evil.example' });
assert.equal(r.status, 403, 'CSRF check on delete');
r = await user.call('POST', '/api/me/delete', { password: reg.password });
assert.equal(r.status, 200);
r = await user.call('GET', '/api/me');
assert.equal(r.status, 401, 'signed out after delete');
r = await admin.call('GET', '/api/admin/users/' + id);
assert.equal(r.status, 404, 'user is gone');
r = await admin.call('GET', '/api/admin/audit');
assert.ok(!JSON.stringify(r.data.entries).includes(reg.email), 'no personal data left (audit details scrubbed)');

// admin deletes a user
const other = client();
r = await other.call('POST', '/api/register', { ...reg, email: `del${rnd}@example.com`, phone: '0750' + rnd.slice(0, 7) });
assert.equal(r.status, 201, JSON.stringify(r.data));
r = await admin.call('GET', '/api/admin/users?q=' + encodeURIComponent(`del${rnd}@example.com`));
const otherId = r.data.users[0].id;
r = await admin.call('DELETE', '/api/admin/users/' + otherId);
assert.equal(r.status, 200);
r = await other.call('GET', '/api/me');
assert.equal(r.status, 401);

// login lockout / rate limit
let last;
for (let i = 0; i < 9; i++) last = await anon.call('POST', '/api/login', { email: 'admin@example.com', password: 'wrong-pass1' });
assert.equal(last.status, 429, 'account locked after repeated failures');

console.log('smoke test passed');
