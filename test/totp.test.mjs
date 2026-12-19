// Unit tests that need no server:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { base32Encode, base32Decode, codeAt, verifyCode, newSecret } from '../lib/totp.js';
import { validatePassword } from '../lib/validate.js';

// RFC 6238 test secret "12345678901234567890" (SHA-1), last 6 digits of the published 8-digit codes
const SECRET = base32Encode(new TextEncoder().encode('12345678901234567890'));

test('base32 round trip', () => {
  const s = newSecret();
  assert.equal(s.length, 32);
  assert.equal(base32Encode(base32Decode(s)), s);
});

test('RFC 6238 vectors', async () => {
  assert.equal(await codeAt(SECRET, Math.floor(59 / 30)), '287082');
  assert.equal(await codeAt(SECRET, Math.floor(1111111109 / 30)), '081804');
  assert.equal(await codeAt(SECRET, Math.floor(1234567890 / 30)), '005924');
  assert.equal(await codeAt(SECRET, Math.floor(2000000000 / 30)), '279037');
});

test('verifyCode: drift window and replay protection', async () => {
  const now = 1234567890 * 1000;
  const step = Math.floor(1234567890 / 30);
  assert.equal(await verifyCode(SECRET, '005924', 0, now), step);
  assert.equal(await verifyCode(SECRET, '005924', step, now), null, 'same code twice is refused');
  assert.equal(await verifyCode(SECRET, await codeAt(SECRET, step - 1), 0, now), step - 1);
  assert.equal(await verifyCode(SECRET, await codeAt(SECRET, step - 3), 0, now), null);
  assert.equal(await verifyCode(SECRET, '٠٠٥٩٢٤', 0, now), step, 'Arabic digits accepted');
  assert.equal(await verifyCode(SECRET, 'abc', 0, now), null);
});

test('common passwords are refused', () => {
  assert.ok(validatePassword('password1'));
  assert.ok(validatePassword('Qwerty123'));
  assert.ok(validatePassword('aaaa1111'));
  assert.equal(validatePassword('babil-river-27'), null);
});
