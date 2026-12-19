import test from 'node:test';
import assert from 'node:assert/strict';
import { requireHuman, turnstileSiteKey } from '../lib/turnstile.js';

const req = new Request('https://x.test/api/login', { headers: { 'CF-Connecting-IP': '1.2.3.4' } });
const on = { TURNSTILE_SITE_KEY: 'site', TURNSTILE_SECRET: 'secret' };
const fake = (body) => async (url, init) => { fake.last = { url, body: JSON.parse(init.body) }; return new Response(JSON.stringify(body)); };

test('off unless both keys are set', async () => {
  assert.equal(turnstileSiteKey({ TURNSTILE_SITE_KEY: 'site' }), null);
  await requireHuman({ TURNSTILE_SITE_KEY: 'site' }, req, '', () => { throw new Error('should not call'); });
});

test('missing token is refused without calling Cloudflare', async () => {
  await assert.rejects(requireHuman(on, req, '', () => { throw new Error('no'); }), (e) => e.status === 400);
});

test('passes on success, sends secret and IP', async () => {
  const f = fake({ success: true });
  await requireHuman(on, req, 'tok', f);
  assert.deepEqual(fake.last.body, { secret: 'secret', response: 'tok', remoteip: '1.2.3.4' });
});

test('fails on success=false, 503 when Cloudflare is unreachable', async () => {
  await assert.rejects(requireHuman(on, req, 'tok', fake({ success: false, 'error-codes': ['invalid-input-response'] })), (e) => e.status === 400);
  await assert.rejects(requireHuman(on, req, 'tok', async () => { throw new Error('down'); }), (e) => e.status === 503);
});
