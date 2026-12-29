// دارالحفاظ تفهیم القرآن — private device statistics (tq-v31).
// ONLY Zain may read them: a valid chat session whose account is Zain's
// (@zain / his email / pinned user id). The madrasa owner account and
// students get 403 — owner transfer to his brother does not move stats.
// Counting is anonymous: random device id from the phone, only its
// SHA-256 hash stored, with platform + section + day. No names, no GPS,
// no chat content, no IP address stored.
const crypto = require('crypto');
const DB = () => (process.env.TAFHIM_DB_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.NEON_DATABASE_URL || '').replace(/^psql\s+/, '').replace(/^['"]|['"]$/g, '');
let _sql = null; // test injection
async function sql(q, p = []) {
  if (_sql) return _sql(q, p);
  const u = DB(); if (!u) throw Object.assign(new Error('db-not-set'), { code: 'DB_NOT_SET' });
  const url = new URL(u); const host = url.hostname.replace('-pooler', ''); url.searchParams.delete('channel_binding');
  const r = await fetch('https://' + host + '/sql', { method: 'POST', headers: { 'Neon-Connection-String': url.toString(), 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, params: p }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('db ' + r.status);
  return j.rows || [];
}
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const PLATFORMS = ['ios', 'android', 'desktop', 'other'];
const SECTIONS = ['app', 'today', 'quran', 'hadith', 'aqeedah', 'book', 'science', 'seerah', 'dua', 'exam', 'library', 'siraj', 'chat'];
let ready = false;
async function ensure() {
  if (ready && !_sql) return;
  await sql(`CREATE TABLE IF NOT EXISTS tq_device_stats(
    device_hash TEXT NOT NULL, day DATE NOT NULL, platform TEXT NOT NULL,
    section TEXT NOT NULL, opens INT NOT NULL DEFAULT 1,
    PRIMARY KEY(device_hash, day, section))`);
  await sql(`CREATE TABLE IF NOT EXISTS tq_settings(k TEXT PRIMARY KEY,v TEXT)`);
  ready = true;
}
async function authUser(req) {
  const t = String((req.headers && req.headers.authorization) || '').replace('Bearer ', '');
  if (!t) return null;
  const r = await sql(`SELECT u.id,u.email,u.username,u.name FROM tq_sessions s JOIN tq_users u ON u.id=s.user_id WHERE s.th=$1 AND s.expires>now()`, [hash(t)]);
  return r[0] || null;
}
async function isZain(me) {
  if (!me) return false;
  const pin = await sql(`SELECT v FROM tq_settings WHERE k='stats_user_id'`);
  if (pin[0] && pin[0].v) return String(me.id) === String(pin[0].v);
  const wantUser = (process.env.TAFHIM_STATS_USERNAME || 'zain').trim().toLowerCase();
  const wantEmail = (process.env.TAFHIM_STATS_EMAIL || 'soawarden@gmail.com').trim().toLowerCase();
  const ok = (me.username && String(me.username).toLowerCase() === wantUser) ||
             (me.email && String(me.email).toLowerCase() === wantEmail);
  if (ok) await sql(`INSERT INTO tq_settings(k,v) VALUES('stats_user_id',$1) ON CONFLICT(k) DO NOTHING`, [String(me.id)]);
  return ok;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      let b = req.body;
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      b = b || {};
      const device = String(b.device || '');
      const platform = PLATFORMS.includes(b.platform) ? b.platform : 'other';
      const section = SECTIONS.includes(b.section) ? b.section : 'app';
      if (!/^[A-Za-z0-9-]{16,80}$/.test(device)) return res.status(400).json({ error: 'bad-device' });
      await ensure();
      await sql(`INSERT INTO tq_device_stats(device_hash,day,platform,section,opens)
        VALUES($1,CURRENT_DATE,$2,$3,1)
        ON CONFLICT(device_hash,day,section)
        DO UPDATE SET opens=tq_device_stats.opens+1, platform=EXCLUDED.platform`,
        [hash('tq-stats-v1:' + device), platform, section]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'GET') {
      await ensure();
      const me = await authUser(req);
      if (!me) return res.status(401).json({ error: 'login-required' });
      if (!(await isZain(me))) return res.status(403).json({ error: 'private' });
      const r = await sql(`SELECT
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats)::int AS total_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE day=CURRENT_DATE)::int AS today_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE day>=CURRENT_DATE-6)::int AS week_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE platform='ios')::int AS ios_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE platform='android')::int AS android_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE platform='desktop')::int AS desktop_devices,
        (SELECT COALESCE(SUM(opens),0) FROM tq_device_stats WHERE section='app')::int AS app_opens,
        (SELECT MIN(day)::text FROM tq_device_stats) AS counting_since`);
      const secs = await sql(`SELECT section, COUNT(DISTINCT device_hash)::int AS devices, COALESCE(SUM(opens),0)::int AS opens
        FROM tq_device_stats GROUP BY section ORDER BY devices DESC`);
      return res.status(200).json({ ok: true, stats: r[0] || {}, sections: secs });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'stats-unavailable' });
  }
};
module.exports._test = { setSql(fn) { _sql = fn; ready = false; }, hash };
