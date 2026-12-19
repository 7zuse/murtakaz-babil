// Keeps the security tables small. The audit log is never deleted here.
export async function cleanup(env) {
  const now = new Date().toISOString();
  const dayAgo = Math.floor(Date.now() / 1000) - 86400;
  const jobs = [
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(dayAgo),
    env.DB.prepare('DELETE FROM login_challenges WHERE expires_at < ?').bind(now),
  ];
  for (const job of jobs) {
    try { await job.run(); } catch (err) { console.error('cleanup:', err && err.message); }
  }
}
