// Password hashing (PBKDF2-SHA256 via WebCrypto) and random tokens.
// 100,000 iterations is the maximum the Workers runtime allows for PBKDF2.
// It can be lowered with the PBKDF2_ITERATIONS variable if the free plan's CPU limit is hit
// (each hash stores its own iteration count, so old passwords keep working).

const MAX_ITERATIONS = 100000;
function iterations(env) {
  const n = parseInt(env && env.PBKDF2_ITERATIONS, 10);
  return Number.isFinite(n) && n >= 10000 && n <= MAX_ITERATIONS ? n : MAX_ITERATIONS;
}
const enc = new TextEncoder();

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

async function derive(password, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
}

export async function hashPassword(password, env) {
  const it = iterations(env);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await derive(password, salt, it);
  return `pbkdf2$${it}$${toHex(salt)}$${toHex(bits)}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, iter, saltHex, hashHex] = String(stored || '').split('$');
  const n = Number(iter);
  if (scheme !== 'pbkdf2' || !saltHex || !hashHex || !(n >= 1000 && n <= MAX_ITERATIONS)) return false;
  const bits = new Uint8Array(await derive(password, fromHex(saltHex), n));
  const expected = fromHex(hashHex);
  if (bits.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ expected[i];
  return diff === 0;
}

// A fixed hash used to spend the same time when the email does not exist.
export const dummyHash = (env) => `pbkdf2$${iterations(env)}$00000000000000000000000000000000$${'0'.repeat(64)}`;

export function randomToken(bytes = 32) {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(text) {
  return toHex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

export function safeEqual(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
