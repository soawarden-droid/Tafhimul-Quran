// دارالحفاظ تفهیم القرآن — private device statistics (tq-v37).
// Readable ONLY with the shared manager code (Zain + his brother, whoever
// has the code) or Zain's own chat account (@zain / his email / pinned id).
// Students without the code get 401/403 and no numbers.
// Counting is anonymous: random device id from the phone, only its
// SHA-256 hash stored, with platform/browser labels + section + day and
// APPROXIMATE country/region/city from Vercel geo headers. No names, no
// GPS, no chat content. Full IP is never stored — only a masked form
// (103.27.x.x) shown to code holders. Bots/headless/test traffic is
// excluded (Plausible/GA style); ?notrack=1 opts a device out forever.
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
const clean = (v, n = 60) => { try { v = decodeURIComponent(String(v || '')); } catch (e) { v = String(v || ''); }
  return v.replace(/[<>"'\\]/g, '').trim().slice(0, n) || null; };
// Parse ONLY labels from the user-agent; the full UA string is not stored.
function uaLabels(ua) {
  ua = String(ua || '');
  let platform = 'other', device = 'دستگاه دیگر';
  if (/iphone/i.test(ua)) { platform = 'ios'; device = 'iPhone'; }
  else if (/ipad/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua))) { platform = 'ios'; device = 'iPad'; }
  else if (/android/i.test(ua)) {
    platform = 'android';
    // Real model from UA, e.g. SM-S901B, Pixel 8, Redmi Note 13.
    const m = /Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/|\))/i.exec(ua);
    let model = m ? m[1].trim().replace(/\s*wv$/i, '').trim() : '';
    if (!model || /^(linux|android|mobile)$/i.test(model) || model.length > 40) model = '';
    device = model || (/mobile/i.test(ua) ? 'Android phone' : 'Android tablet');
  }
  else if (/windows/i.test(ua)) { platform = 'desktop'; device = 'Windows computer'; }
  else if (/macintosh|mac os/i.test(ua)) { platform = 'desktop'; device = 'Mac'; }
  else if (/linux/i.test(ua)) { platform = 'desktop'; device = 'Linux computer'; }
  let browser = 'Browser دیگر', bv = null;
  const ver = re => { const m = re.exec(ua); return m ? m[1] : null; };
  if (/telegram/i.test(ua)) browser = 'Telegram';
  else if (/instagram/i.test(ua)) browser = 'Instagram';
  else if (/FBAN|FBAV/i.test(ua)) browser = 'Facebook';
  else if (/Edg/i.test(ua)) { browser = 'Edge'; bv = ver(/Edg\/(\d+)/); }
  else if (/SamsungBrowser/i.test(ua)) { browser = 'Samsung Browser'; bv = ver(/SamsungBrowser\/(\d+)/); }
  else if (/CriOS|Chrome/i.test(ua)) { browser = 'Chrome'; bv = ver(/(?:CriOS|Chrome)\/(\d+)/); }
  else if (/FxiOS|Firefox/i.test(ua)) { browser = 'Firefox'; bv = ver(/(?:FxiOS|Firefox)\/(\d+)/); }
  else if (/Safari/i.test(ua)) { browser = 'Safari'; bv = ver(/Version\/(\d+)/); }
  if (bv) browser += ' ' + bv;
  return { platform, device, browser };
}
// Bot / headless / test traffic never counts as a device.
function isBot(ua) {
  return /bot|crawl|spider|headless|phantom|selenium|puppeteer|playwright|webdriver|lighthouse|pagespeed|python|curl|wget|httpclient|axios|node-fetch|go-http|java\/|scrapy|preview|monitor|uptime/i.test(String(ua || ''));
}
// Masked IP only: 103.27.x.x / 2001:db8::x — full IP never stored.
function maskedIp(req) {
  const h = (req && req.headers) || {};
  const ip = String(h['x-forwarded-for'] || h['x-real-ip'] || '').split(',')[0].trim();
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(ip);
  if (v4) return v4[1] + '.' + v4[2] + '.x.x';
  if (ip.includes(':')) { const p = ip.split(':').filter(Boolean); if (p.length >= 2) return p[0] + ':' + p[1] + '::x'; }
  return null;
}
// Short stable public code per device, e.g. #K7F2 — same device, same code.
function deviceCode(deviceHash) {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) out += A[parseInt(String(deviceHash).slice(i * 4, i * 4 + 4), 16) % A.length];
  return out;
}
let ready = false;
async function ensure() {
  if (ready && !_sql) return;
  await sql(`CREATE TABLE IF NOT EXISTS tq_device_stats(
    device_hash TEXT NOT NULL, day DATE NOT NULL, platform TEXT NOT NULL,
    section TEXT NOT NULL, opens INT NOT NULL DEFAULT 1,
    PRIMARY KEY(device_hash, day, section))`);
  await sql(`CREATE TABLE IF NOT EXISTS tq_settings(k TEXT PRIMARY KEY,v TEXT)`);
  // v33 additive columns: approximate place + parsed labels. Nothing deleted.
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS browser TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS device_label TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS country TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS region TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS city TEXT`);
  // v37: masked IP, manager devices, per-session dedupe.
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS masked_ip TEXT`);
  await sql(`CREATE TABLE IF NOT EXISTS tq_manager_devices(device_hash TEXT PRIMARY KEY, since TIMESTAMPTZ NOT NULL DEFAULT now())`);
  await sql(`CREATE TABLE IF NOT EXISTS tq_ping_sessions(device_hash TEXT NOT NULL, session_hash TEXT NOT NULL,
    section TEXT NOT NULL, day DATE NOT NULL DEFAULT CURRENT_DATE,
    PRIMARY KEY(device_hash, session_hash, section))`);
  await purgeFakeOnce();
  ready = true;
}
// v37 one-time purge: our own verification browsers (fresh profiles on
// 2026-12-29, desktop Linux, San Jose / no country) minted fake devices.
// Real phones (Android Kabul) must survive. Result kept for the report.
async function purgeFakeOnce() {
  const done = await sql(`SELECT v FROM tq_settings WHERE k='stats_purge_v37'`);
  if (done[0]) return;
  const before = await sql(`SELECT COUNT(DISTINCT device_hash)::int AS n FROM tq_device_stats`);
  const del = await sql(`DELETE FROM tq_device_stats WHERE platform='desktop'
    AND day=DATE '2026-12-29' AND (city='San Jose' OR country IS NULL)
    RETURNING device_hash`);
  const after = await sql(`SELECT COUNT(DISTINCT device_hash)::int AS n FROM tq_device_stats`);
  const info = JSON.stringify({ before: (before[0] || {}).n ?? null,
    purged_rows: (del || []).length,
    purged_devices: new Set((del || []).map(r => r.device_hash)).size,
    after: (after[0] || {}).n ?? null });
  await sql(`INSERT INTO tq_settings(k,v) VALUES('stats_purge_v37',$1)
    ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, [info]);
}
async function markManager(device) {
  if (!/^[A-Za-z0-9-]{16,80}$/.test(String(device || ''))) return;
  await sql(`INSERT INTO tq_manager_devices(device_hash) VALUES($1) ON CONFLICT DO NOTHING`,
    [hash('tq-stats-v1:' + device)]);
}
async function authUser(req) {
  const t = String((req.headers && req.headers.authorization) || '').replace('Bearer ', '');
  if (!t) return null;
  const r = await sql(`SELECT u.id,u.email,u.username,u.name FROM tq_sessions s JOIN tq_users u ON u.id=s.user_id WHERE s.th=$1 AND s.expires>now()`, [hash(t)]);
  return r[0] || null;
}
// v35 (Zain's order): stats open with a REUSABLE shared code — Zain has
// it, his brother has it, whoever enters it sees the numbers. Same code
// as v34 (hash only here, verified unchanged), but no longer one-time:
// it is never burned. Entering it returns a signed unlock token kept on
// that device ~30 days; the token is HMAC-signed with the code hash, so
// changing the code revokes every unlocked device at once. No Chat
// sign-in needed. Zain's account remains an extra road in.
const ZAIN_EMAILS = ['soawarden@gmail.com', 'novazaynny@gmail.com'];
const CLAIM_HASH = 'b1c8475c0587e6f8f6d6e4bb5de90eb6f4f5507e20a40da90be73a1e87a883db';
const UNLOCK_MS = 30 * 24 * 3600e3;
function signUnlock(exp) {
  return crypto.createHmac('sha256', CLAIM_HASH).update('tq-stats-unlock:' + exp).digest('hex');
}
function makeUnlockToken(now = Date.now()) {
  const exp = now + UNLOCK_MS;
  return { token: 'v1.' + exp + '.' + signUnlock(exp), expires: exp };
}
function validUnlockToken(tok, now = Date.now()) {
  const m = /^v1\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(tok || '').trim());
  if (!m) return false;
  const exp = +m[1];
  if (!(exp > now && exp <= now + UNLOCK_MS + 3600e3)) return false; // expired or forged far-future
  const want = Buffer.from(signUnlock(exp)), got = Buffer.from(m[2]);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}
// Wrong-code rate limit: in-memory only, keyed by a hash of the caller
// (never stored/logged). 5 fails -> 1h lock for that caller only, so a
// student guessing cannot lock Zain/brother out on their own phones.
const _fails = new Map();
function callerKey(req) {
  const h = req.headers || {};
  const ip = String(h['x-forwarded-for'] || '').split(',')[0].trim();
  return hash('tq-unlock-rl:' + ip + '|' + String(h['user-agent'] || '')).slice(0, 32);
}
function unlockLocked(req, now = Date.now()) {
  const e = _fails.get(callerKey(req));
  return !!(e && e.lockedUntil > now);
}
function unlockFail(req, now = Date.now()) {
  const k = callerKey(req), e = _fails.get(k) || { n: 0, lockedUntil: 0 };
  if (e.lockedUntil && e.lockedUntil <= now) { e.n = 0; e.lockedUntil = 0; }
  e.n += 1;
  if (e.n >= 5) e.lockedUntil = now + 3600e3;
  _fails.set(k, e);
  return e;
}
async function isZain(me) {
  if (!me) return false;
  const pin = await sql(`SELECT v FROM tq_settings WHERE k='stats_user_id'`);
  if (pin[0] && pin[0].v && String(me.id) === String(pin[0].v)) return true;
  const wantUser = (process.env.TAFHIM_STATS_USERNAME || 'zain').trim().toLowerCase();
  const emails = (process.env.TAFHIM_STATS_EMAIL || ZAIN_EMAILS.join(',')).split(',').map(x => x.trim().toLowerCase());
  const ok = (me.username && String(me.username).toLowerCase() === wantUser) ||
             (me.email && emails.includes(String(me.email).toLowerCase()));
  if (ok) await sql(`INSERT INTO tq_settings(k,v) VALUES('stats_user_id',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, [String(me.id)]);
  return ok;
}
async function unlockStats(req, me, code, device) {
  if (unlockLocked(req)) return { error: 'claim-locked', status: 429 };
  const ok = hash(String(code || '').trim().toUpperCase()) === CLAIM_HASH;
  if (!ok) { unlockFail(req); return { error: 'bad-code', status: 403 }; }
  _fails.delete(callerKey(req));
  // Reset any v34 one-time claim state so the same code works repeatedly.
  await sql(`DELETE FROM tq_settings WHERE k IN ('stats_claim_burned','stats_claim_fails','stats_claim_lock')`);
  if (me) await sql(`INSERT INTO tq_settings(k,v) VALUES('stats_user_id',$1) ON CONFLICT(k) DO UPDATE SET v=EXCLUDED.v`, [String(me.id)]);
  await markManager(device); // this phone is a manager device (مدیر)
  const u = makeUnlockToken();
  return { ok: true, token: u.token, expires: u.expires };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'POST') {
      let b = req.body;
      if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      b = b || {};
      if (b.action === 'unlock' || b.action === 'claim') { // claim = v34 name, same road
        await ensure();
        const me = await authUser(req); // optional — code alone is enough
        const r = await unlockStats(req, me, b.code, b.device);
        if (!r.ok) return res.status(r.status).json({ error: r.error });
        return res.status(200).json({ ok: true, unlocked: true, token: r.token, expires: r.expires, username: (me && me.username) || null });
      }
      const device = String(b.device || '');
      const section = SECTIONS.includes(b.section) ? b.section : 'app';
      if (!/^[A-Za-z0-9-]{16,80}$/.test(device)) return res.status(400).json({ error: 'bad-device' });
      const h = req.headers || {};
      if (b.notrack === true || isBot(h['user-agent']))
        return res.status(200).json({ ok: true, ignored: 'bot-or-notrack' });
      const lab = uaLabels(h['user-agent']);
      const platform = lab.platform !== 'other' ? lab.platform
        : (PLATFORMS.includes(b.platform) ? b.platform : 'other');
      // Approximate place ONLY (city/country level) + masked IP.
      const country = clean(h['x-vercel-ip-country'], 4);
      const region = clean(h['x-vercel-ip-country-region']);
      const city = clean(h['x-vercel-ip-city']);
      const mip = maskedIp(req);
      await ensure();
      const dh = hash('tq-stats-v1:' + device);
      // Already-unlocked manager phone pinging = manager device.
      if (validUnlockToken(h['x-tq-stats-token'])) await markManager(device);
      // Honest opens: one count per session per section. A repeat ping in
      // the same session refreshes labels/place but never inflates opens.
      let countOpen = 1;
      const session = String(b.session || '');
      if (/^[A-Za-z0-9-]{8,80}$/.test(session)) {
        const ins = await sql(`INSERT INTO tq_ping_sessions(device_hash,session_hash,section)
          VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING device_hash`,
          [dh, hash('tq-session:' + session), section]);
        if (!ins || !ins.length) countOpen = 0;
      }
      await sql(`INSERT INTO tq_device_stats(device_hash,day,platform,section,opens,browser,device_label,country,region,city,masked_ip)
        VALUES($1,CURRENT_DATE,$2,$3,$9,$4,$5,$6,$7,$8,$10)
        ON CONFLICT(device_hash,day,section)
        DO UPDATE SET opens=tq_device_stats.opens+$9, platform=EXCLUDED.platform,
          browser=EXCLUDED.browser, device_label=EXCLUDED.device_label,
          country=COALESCE(EXCLUDED.country,tq_device_stats.country),
          region=COALESCE(EXCLUDED.region,tq_device_stats.region),
          city=COALESCE(EXCLUDED.city,tq_device_stats.city),
          masked_ip=COALESCE(EXCLUDED.masked_ip,tq_device_stats.masked_ip)`,
        [dh, platform, section, lab.browser, lab.device, country, region, city, countOpen, mip]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'GET') {
      await ensure();
      const me = await authUser(req);
      const byCode = validUnlockToken((req.headers || {})['x-tq-stats-token']);
      if (!me && !byCode) return res.status(401).json({ error: 'login-required' });
      const zain = byCode || await isZain(me);
      if (String((req.query && req.query.probe) || '') === '1')
        return res.status(200).json({ ok: true, probe: true, is_zain: zain, by_code: byCode, username: (me && me.username) || null });
      if (!zain) return res.status(403).json({ error: 'private' });
      const r = await sql(`SELECT
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats)::int AS total_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE day=CURRENT_DATE)::int AS today_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE day>=CURRENT_DATE-6)::int AS week_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE platform='ios')::int AS ios_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE platform='android')::int AS android_devices,
        (SELECT COUNT(DISTINCT device_hash) FROM tq_device_stats WHERE platform='desktop')::int AS desktop_devices,
        (SELECT COALESCE(SUM(opens),0) FROM tq_device_stats WHERE section='app')::int AS app_opens,
        (SELECT COALESCE(SUM(opens),0) FROM tq_device_stats WHERE section='app' AND day=CURRENT_DATE)::int AS opens_today,
        (SELECT MIN(day)::text FROM tq_device_stats) AS counting_since`);
      const secs = await sql(`SELECT section, COUNT(DISTINCT device_hash)::int AS devices, COALESCE(SUM(opens),0)::int AS opens
        FROM tq_device_stats GROUP BY section ORDER BY devices DESC`);
      // One row per anonymous device: latest labels/place + history summary.
      const devicesRaw = await sql(`WITH latest AS (
          SELECT DISTINCT ON (device_hash) device_hash, platform, browser, device_label, country, region, city, masked_ip
          FROM tq_device_stats ORDER BY device_hash, day DESC, (city IS NOT NULL) DESC),
        hist AS (
          SELECT device_hash, MIN(day)::text AS first_seen, MAX(day)::text AS last_seen,
            COUNT(DISTINCT day)::int AS days_active,
            COALESCE(SUM(CASE WHEN section='app' THEN opens ELSE 0 END),0)::int AS opens,
            ARRAY_AGG(DISTINCT section) AS sections
          FROM tq_device_stats GROUP BY device_hash)
        SELECT l.device_hash, l.platform, l.browser, l.device_label, l.country, l.region, l.city, l.masked_ip,
          h.first_seen, h.last_seen, h.days_active, h.opens, h.sections,
          (m.device_hash IS NOT NULL) AS manager
        FROM latest l JOIN hist h ON h.device_hash=l.device_hash
        LEFT JOIN tq_manager_devices m ON m.device_hash=l.device_hash
        ORDER BY manager DESC, h.last_seen DESC, h.opens DESC LIMIT 200`);
      const thisHash = /^[A-Za-z0-9-]{16,80}$/.test(String((req.headers || {})['x-tq-device'] || ''))
        ? hash('tq-stats-v1:' + String(req.headers['x-tq-device'])) : null;
      const devices = (devicesRaw || []).map(d => { const { device_hash, ...rest } = d;
        return { ...rest, code: deviceCode(device_hash),
          sections: (d.sections || []).filter(x => x !== 'app' && x !== 'today'),
          is_this: !!thisHash && device_hash === thisHash }; });
      const purgeRow = await sql(`SELECT v FROM tq_settings WHERE k='stats_purge_v37'`);
      let purge = null; try { purge = purgeRow[0] ? JSON.parse(purgeRow[0].v) : null; } catch (e) {}
      const byCountry = await sql(`WITH latest AS (
          SELECT DISTINCT ON (device_hash) device_hash, country, city, platform
          FROM tq_device_stats ORDER BY device_hash, day DESC, (city IS NOT NULL) DESC)
        SELECT COALESCE(country,'نامعلوم') AS country, COUNT(*)::int AS devices
        FROM latest GROUP BY country ORDER BY devices DESC`);
      const byCity = await sql(`WITH latest AS (
          SELECT DISTINCT ON (device_hash) device_hash, country, city, platform
          FROM tq_device_stats ORDER BY device_hash, day DESC, (city IS NOT NULL) DESC)
        SELECT COALESCE(city,'نامعلوم') AS city, COALESCE(country,'') AS country, COUNT(*)::int AS devices
        FROM latest GROUP BY city, country ORDER BY devices DESC LIMIT 30`);
      const byPlatform = await sql(`WITH latest AS (
          SELECT DISTINCT ON (device_hash) device_hash, country, city, platform
          FROM tq_device_stats ORDER BY device_hash, day DESC, (city IS NOT NULL) DESC)
        SELECT platform, COUNT(*)::int AS devices
        FROM latest GROUP BY platform ORDER BY devices DESC`);
      return res.status(200).json({ ok: true, stats: r[0] || {}, sections: secs,
        devices, by_country: byCountry, by_city: byCity, by_platform: byPlatform, purge });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'stats-unavailable' });
  }
};
module.exports._test = { setSql(fn) { _sql = fn; ready = false; }, hash, uaLabels, clean, isBot, maskedIp, deviceCode,
  makeUnlockToken, validUnlockToken, resetRate() { _fails.clear(); } };
