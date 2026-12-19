// Cookie sessions stored in D1. The cookie holds a random token; D1 holds only its SHA-256.
import { randomToken, sha256 } from './crypto.js';
import { clientIp } from './http.js';

export const COOKIE = '__Host-mb_session';
const DEV_COOKIE = 'mb_session';           // plain http://localhost can't use __Host- cookies
const USER_TTL = 7 * 86400;               // normal users: 7 days
const STAFF_TTL = 12 * 3600;               // admins and viewers see everyone's data: 12 hours

function cookieName(request) {
  return new URL(request.url).protocol === 'https:' ? COOKIE : DEV_COOKIE;
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export async function createSession(env, request, userId, role = 'user') {
  const ttl = role === 'user' ? USER_TTL : STAFF_TTL;
  const token = randomToken();
  const expires = new Date(Date.now() + ttl * 1000).toISOString();
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?)'
  ).bind(await sha256(token), userId, expires, clientIp(request), (request.headers.get('user-agent') || '').slice(0, 200)).run();
  // keep the table small: drop this user's expired sessions
  await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND expires_at < ?").bind(userId, new Date().toISOString()).run();
  return sessionCookie(request, token, ttl);
}

export function sessionCookie(request, token, maxAge) {
  const https = new URL(request.url).protocol === 'https:';
  return `${cookieName(request)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${https ? '; Secure' : ''}`;
}

export async function getSessionUser(env, request) {
  const token = readCookie(request, cookieName(request));
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const row = await env.DB.prepare(
    `SELECT u.*, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  ).bind(await sha256(token)).first();
  if (!row || row.expires_at < new Date().toISOString()) return null;
  // u.* so this keeps working before and after the 0003 migration; never keep secrets on the request
  return {
    id: row.id, full_name: row.full_name, email: row.email, role: row.role,
    totp_enabled: row.totp_enabled ? 1 : 0, must_change_password: row.must_change_password ? 1 : 0,
    expires_at: row.expires_at,
  };
}

export async function destroySession(env, request) {
  const token = readCookie(request, cookieName(request));
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return sessionCookie(request, '', 0);
}

export async function destroyAllSessions(env, userId) {
  await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
}
