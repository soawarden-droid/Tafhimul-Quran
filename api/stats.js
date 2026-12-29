// دارالحفاظ تفهیم القرآن — private device statistics (tq-v40).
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
  const idf = identifyDevice(ua);
  return { platform: idf.platform !== 'other' ? idf.platform : platform, device: idf.name, browser, identify: idf };
}

// ---- Exact phone identification (tq-v40) ----
// Client Hints model (Android Chrome high-entropy) wins; UA parse is the
// fallback. Codes map to marketing names; unknown code = brand + code,
// never a fake name. Apple exposes no iPhone model: iPhone + iOS version.
const MODEL_NAMES = {
  // Samsung Galaxy S / Note / Z
  'SM-S901':'Galaxy S22','SM-S906':'Galaxy S22+','SM-S908':'Galaxy S22 Ultra',
  'SM-S911':'Galaxy S23','SM-S916':'Galaxy S23+','SM-S918':'Galaxy S23 Ultra',
  'SM-S921':'Galaxy S24','SM-S926':'Galaxy S24+','SM-S928':'Galaxy S24 Ultra',
  'SM-S931':'Galaxy S25','SM-S936':'Galaxy S25+','SM-S938':'Galaxy S25 Ultra',
  'SM-S941':'Galaxy S25 Edge','SM-G991':'Galaxy S21','SM-G996':'Galaxy S21+',
  'SM-G998':'Galaxy S21 Ultra','SM-G990':'Galaxy S21 FE','SM-G981':'Galaxy S20',
  'SM-G986':'Galaxy S20+','SM-G988':'Galaxy S20 Ultra','SM-G973':'Galaxy S10',
  'SM-G975':'Galaxy S10+','SM-G970':'Galaxy S10e','SM-G960':'Galaxy S9',
  'SM-G965':'Galaxy S9+','SM-G950':'Galaxy S8','SM-G955':'Galaxy S8+',
  'SM-N986':'Galaxy Note20 Ultra','SM-N981':'Galaxy Note20',
  'SM-N975':'Galaxy Note10+','SM-N970':'Galaxy Note10','SM-N960':'Galaxy Note9',
  'SM-F936':'Galaxy Z Fold4','SM-F946':'Galaxy Z Fold5','SM-F956':'Galaxy Z Fold6',
  'SM-F721':'Galaxy Z Flip4','SM-F731':'Galaxy Z Flip5','SM-F741':'Galaxy Z Flip6',
  'SM-X710':'Galaxy Tab S9','SM-X810':'Galaxy Tab S9+','SM-X910':'Galaxy Tab S9 Ultra',
  'SM-X610':'Galaxy Tab S9 FE','SM-T870':'Galaxy Tab S7','SM-T970':'Galaxy Tab S7+',
  // Sony Xperia (SO- = Japanese carrier, XQ- = global)
  'SO-05K':'Xperia XZ2 Compact','SO-03K':'Xperia XZ2','SO-04K':'Xperia XZ2 Premium',
  'SO-01K':'Xperia XZ1','SO-02K':'Xperia XZ1 Compact','SO-01J':'Xperia XZ',
  'SO-02J':'Xperia X Compact','SO-01L':'Xperia XZ3','SO-03L':'Xperia 1',
  'SO-01M':'Xperia 5','SO-02M':'Xperia 10','SO-04H':'Xperia X Performance',
  'SO-03G':'Xperia Z4','SO-01G':'Xperia Z3','SO-02G':'Xperia Z3 Compact',
  'XQ-AT52':'Xperia 1 II','XQ-AS52':'Xperia 5 II','XQ-BC52':'Xperia 1 III',
  'XQ-BQ52':'Xperia 5 III','XQ-CT54':'Xperia 1 IV','XQ-CQ54':'Xperia 5 IV',
  'XQ-DQ54':'Xperia 1 V','XQ-DC54':'Xperia 5 V','XQ-EC54':'Xperia 1 VI',
  'XQ-EX54':'Xperia 10 VI','XQ-ES54':'Xperia 10 VI',
  // Nokia (TA- codes)
  'TA-1012':'Nokia 8','TA-1000':'Nokia 8','TA-1021':'Nokia 6','TA-1053':'Nokia 5',
  'TA-1062':'Nokia 7 Plus','TA-1043':'Nokia 6.1','TA-1055':'Nokia 7.1',
  'TA-1083':'Nokia 8.1','TA-1109':'Nokia 9 PureView','TA-1179':'Nokia 7.2',
  'TA-1198':'Nokia 6.2','TA-1234':'Nokia 5.3','TA-1258':'Nokia 8.3 5G',
  'TA-1270':'Nokia 5.4','TA-1322':'Nokia G10','TA-1333':'Nokia G20',
  'TA-1372':'Nokia G21','TA-1418':'Nokia G11','TA-1445':'Nokia G60',
  'TA-1479':'Nokia X30','TA-1533':'Nokia G42','TA-1508':'Nokia G22',
  'TA-1029':'Nokia 2','TA-1032':'Nokia 3','TA-1046':'Nokia 1',
  'TA-1165':'Nokia 4.2','TA-1157':'Nokia 3.2','TA-1204':'Nokia 2.3',
  // Xiaomi / Redmi / Poco (numeric codes)
  '21091116AC':'Redmi Note 11 5G','2201117':'Redmi Note 11','2201116':'Redmi Note 11 Pro','22101316':'Redmi Note 12 Pro',
  '23021RAA2Y':'Redmi Note 12','23129RAA4G':'Redmi Note 13','2311DRK48G':'Redmi Note 13 Pro',
  '23117RA68G':'Redmi 13C','23049PCD8G':'Poco X5 Pro','22101320':'Poco X5',
  '22021211':'Poco F4','23013PC75G':'Poco F5','23113RKC6G':'Poco X6',
  '2311FPC3DG':'Poco X6 Pro','2211133':'Xiaomi 13','2304FPN6DG':'Xiaomi 13 Ultra',
  '23127PN0CG':'Xiaomi 14','22111317':'Redmi Note 12','22041216':'Poco X4 GT',
  '2109119':'Xiaomi 11T','2107113':'Xiaomi 11T Pro','2112123':'Xiaomi 12',
  '2201123':'Xiaomi 12 Pro','M2007J20':'Poco X3','M2010J19':'Poco M3',
  'M2101K6':'Redmi Note 10 Pro','M2101K7':'Redmi Note 10','21061119':'Redmi 10',
  // Huawei / Honor
  'ELS':'Huawei P40 Pro','ANA':'Huawei P40','JNY':'Huawei P40 lite',
  'VOG':'Huawei P30 Pro','ELE':'Huawei P30','MAR':'Huawei P30 lite',
  'LYA':'Huawei Mate 20 Pro','HMA':'Huawei Mate 20','TAS':'Huawei Mate 30 Pro',
  'NOH':'Huawei Mate 40 Pro','STK':'Huawei Y9s','JKM':'Huawei Y9 2019',
  'DRA':'Huawei Y5','CDY':'Huawei Y7a','PPA':'Huawei Y7a','DNN':'Huawei Y6p',
  'REA':'Honor 50','ANY':'Honor 90','ELI':'Honor 90 Lite','RKY':'Honor X9a',
  // Oppo / OnePlus (CPH codes)
  'CPH2321':'Oppo A53s 5G','CPH2173':'Oppo Reno5','CPH2211':'Oppo Reno6','CPH2371':'Oppo Reno7',
  'CPH2385':'Oppo Reno8','CPH2447':'Oppo Reno9','CPH2581':'Oppo Reno11',
  'CPH2207':'Oppo A54','CPH2239':'Oppo A16','CPH2269':'Oppo A76',
  'CPH2375':'Oppo A57','CPH2477':'Oppo A78','CPH2579':'Oppo A58',
  'CPH2467':'Oppo A17','CPH2333':'Oppo A77','CPH2483':'Oppo A38',
  'LE2121':'OnePlus 9 Pro','LE2111':'OnePlus 9','NE2211':'OnePlus 10 Pro',
  'CPH2449':'OnePlus 11','IN2023':'OnePlus 8 Pro','KB2001':'OnePlus 8T',
  'AC2003':'OnePlus Nord','DN2103':'OnePlus Nord 2','IV2201':'OnePlus 10T',
  // Vivo (V codes)
  'V2027':'Vivo Y20','V2032':'Vivo Y12s','V2109':'Vivo Y33s','V2204':'Vivo Y16',
  'V2230':'Vivo Y22','V2310':'Vivo Y27','V2324':'Vivo Y17s','V2111':'Vivo V23e',
  'V2207':'Vivo V25','V2247':'Vivo V27','V2312':'Vivo V29','V2029':'Vivo V20',
  'V2123':'Vivo V21','V2307':'Vivo Y36','V2332':'Vivo Y100',
  // Realme (RMX codes)
  'RMX2040':'Realme 6i','RMX3261':'Realme C25Y','RMX3471':'Realme 9i','RMX3511':'Realme C31',
  'RMX3581':'Realme C33','RMX3630':'Realme C55','RMX3710':'Realme C53',
  'RMX3760':'Realme 11','RMX3842':'Realme C67','RMX3241':'Realme C21Y',
  'RMX3195':'Realme C20','RMX3430':'Realme 9','RMX3561':'Realme 9 Pro',
  'RMX3612':'Realme 10','RMX3750':'Realme 11 Pro','RMX3941':'Realme C65',
  // Tecno / Infinix common codes
  'KI5':'Tecno Spark 10','KI7':'Tecno Spark 10 Pro','BF7':'Tecno Spark 8C',
  'KG5':'Tecno Spark 9','CK6':'Tecno Camon 19','CI6':'Tecno Camon 20',
  'X6525':'Infinix Smart 8','X665':'Infinix Hot 30i','X683':'Infinix Hot 30','X671':'Infinix Note 30',
  'X652':'Infinix Hot 20','X663':'Infinix Hot 20s','X681':'Infinix Hot 11',
};
const BRAND_WORDS = [
  [/samsung|galaxy/i,'Samsung'],[/sony|xperia/i,'Sony'],[/nokia/i,'Nokia'],
  [/redmi/i,'Redmi'],[/poco/i,'Poco'],[/xiaomi|\bmi\b/i,'Xiaomi'],
  [/huawei/i,'Huawei'],[/honor/i,'Honor'],[/oppo/i,'Oppo'],
  [/oneplus/i,'OnePlus'],[/vivo/i,'Vivo'],[/realme/i,'Realme'],
  [/tecno/i,'Tecno'],[/infinix/i,'Infinix'],[/itel/i,'Itel'],
  [/pixel/i,'Google'],[/motorola|moto/i,'Motorola'],[/\blg\b/i,'LG'],
  [/iphone|ipad/i,'Apple'],[/nothing/i,'Nothing'],[/asus/i,'Asus'],
];
function brandOf(name) {
  for (const [re, b] of BRAND_WORDS) if (re.test(name || '')) return b;
  return null;
}
function lookupModel(code) {
  if (!code) return null;
  const c = String(code).trim().toUpperCase().replace(/^(INFINIX|TECNO|SAMSUNG|SONY|NOKIA|OPPO|REALME|XIAOMI|REDMI|POCO|VIVO|HUAWEI|HONOR)\s+/, '');
  if (MODEL_NAMES[c]) return MODEL_NAMES[c];
  // Samsung region suffix: SM-S901B -> SM-S901, SM-A145F -> SM-A145
  const base = c.replace(/^((?:SM|GT)-[A-Z]\d{3})[A-Z0-9]*$/, '$1');
  if (base !== c && MODEL_NAMES[base]) return MODEL_NAMES[base];
  // Samsung A/M series pattern is regular: SM-A145 = Galaxy A14
  let m = /^SM-([AM])(\d{2})\d/.exec(c);
  if (m) return 'Galaxy ' + m[1] + m[2];
  // Huawei/Honor 3-letter prefix codes: ELS-NX9 -> ELS
  m = /^([A-Z]{3})-/.exec(c);
  if (m && MODEL_NAMES[m[1]]) return MODEL_NAMES[m[1]];
  // Xiaomi numeric prefix
  for (const k of Object.keys(MODEL_NAMES))
    if (/^\d{6}/.test(k) && c.startsWith(k)) return MODEL_NAMES[k];
  return null;
}
function brandFromCode(code) {
  const c = String(code || '').toUpperCase();
  if (/^(SM|GT)-/.test(c)) return 'Samsung';
  if (/^(SO|XQ)-/.test(c)) return 'Sony';
  if (/^TA-/.test(c)) return 'Nokia';
  if (/^CPH/.test(c)) return 'Oppo';
  if (/^RMX/.test(c)) return 'Realme';
  if (/^V\d{4}/.test(c)) return 'Vivo';
  if (/^X6\d{2}/.test(c)) return 'Infinix';
  if (/^\d{6}/.test(c) || /^M\d{4}/.test(c)) return 'Xiaomi';
  return null;
}
// hints: {model, platform, platformVersion} from userAgentData (client).
function identifyDevice(ua, hints) {
  ua = String(ua || ''); hints = hints || {};
  const hintModel = clean(hints.model, 40);
  let os = null;
  const am = /Android\s+([\d.]+)/i.exec(ua);
  if (am) os = 'Android ' + am[1];
  if (hints.platformVersion && /android/i.test(hints.platform || ''))
    os = 'Android ' + String(hints.platformVersion).split('.')[0];
  const im = /(?:iPhone|CPU) OS\s+([\d_]+)/i.exec(ua);
  if (/iphone/i.test(ua)) {
    const v = im ? im[1].replace(/_/g, '.') : null;
    return { platform:'ios', brand:'Apple', model_code:null,
      model_name:'iPhone', os: v ? 'iOS ' + v : null,
      name:'iPhone' + (v ? ' · iOS ' + v : '') };
  }
  if (/ipad/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua))) {
    const v = im ? im[1].replace(/_/g, '.') : null;
    return { platform:'ios', brand:'Apple', model_code:null,
      model_name:'iPad', os: v ? 'iPadOS ' + v : null,
      name:'iPad' + (v ? ' · iPadOS ' + v : '') };
  }
  if (/android/i.test(ua) || /android/i.test(hints.platform || '') || hintModel) {
    let code = hintModel || null;
    if (!code) {
      const m = /Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/|\))/i.exec(ua);
      let raw = m ? m[1].trim().replace(/\s*wv$/i, '').trim() : '';
      if (!raw || /^(linux|android|mobile)$/i.test(raw) || raw.length > 40) raw = '';
      code = raw || null;
    }
    if (code && (code.length < 3 || /^k$/i.test(code))) code = null; // reduced UA 'K' is not a model
    if (!code) return { platform:'android', brand:null, model_code:null,
      model_name:null, os, name:/mobile/i.test(ua) ? 'Android phone' : 'Android tablet' };
    const named = lookupModel(code);
    if (named) {
      const brand = brandOf(named) || brandFromCode(code);
      const full = brand && !named.toLowerCase().startsWith(brand.toLowerCase())
        && !/^(galaxy|xperia)/i.test(named) ? brand + ' ' + named
        : (/^galaxy/i.test(named) ? 'Samsung ' + named
          : /^xperia/i.test(named) ? 'Sony ' + named : named);
      return { platform:'android', brand, model_code:code, model_name:full, os, name:full };
    }
    // Readable name already (Pixel 8, Redmi Note 13, TECNO SPARK 10...):
    if (/[a-z]/i.test(code) && /\s/.test(code) && !/^[A-Z]{2,}-/.test(code)) {
      const pretty = code.replace(/\bTECNO\b/i, 'Tecno').replace(/\bPOCO\b/i, 'Poco')
        .replace(/\bINFINIX\b/i, 'Infinix');
      return { platform:'android', brand:brandOf(pretty), model_code:code,
        model_name:pretty, os, name:pretty };
    }
    const brand = brandFromCode(code) || brandOf(code);
    const name = brand ? brand + ' ' + code : code;
    return { platform:'android', brand, model_code:code, model_name:name, os, name };
  }
  if (/windows/i.test(ua)) return { platform:'desktop', brand:null, model_code:null, model_name:'Windows computer', os:'Windows', name:'Windows computer' };
  if (/macintosh|mac os/i.test(ua)) return { platform:'desktop', brand:'Apple', model_code:null, model_name:'Mac', os:'macOS', name:'Mac' };
  if (/linux/i.test(ua)) return { platform:'desktop', brand:null, model_code:null, model_name:'Linux computer', os:'Linux', name:'Linux computer' };
  return { platform:'other', brand:null, model_code:null, model_name:null, os:null, name:'دستگاه دیگر' };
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

// ---- v40 VPN / real-place verdict (honest signals, never certain) ----
// Three signals: (1) IP intelligence proxy/hosting flags from ip-api.com
// (free, no key; 2s timeout, fail-open unknown; verdict cached 24h by
// hashed IP, full IP never stored), (2) phone timezone vs IP country,
// (3) Vercel IP country/city. Behind a VPN the real place CANNOT be
// known without GPS, and we never ask GPS: verdict is only
// vpn-likely / looks-real / unknown.
const TZ_COUNTRY = {
  'Asia/Kabul':'AF','Asia/Tehran':'IR','Asia/Karachi':'PK','Asia/Dushanbe':'TJ',
  'Asia/Tashkent':'UZ','Asia/Ashgabat':'TM','Asia/Dubai':'AE','Asia/Riyadh':'SA',
  'Asia/Qatar':'QA','Asia/Kuwait':'KW','Asia/Baghdad':'IQ','Asia/Istanbul':'TR',
  'Europe/Istanbul':'TR','Asia/Kolkata':'IN','Asia/Calcutta':'IN','Asia/Dhaka':'BD',
  'Asia/Almaty':'KZ','Asia/Bishkek':'KG','Asia/Baku':'AZ','Asia/Yerevan':'AM',
  'Asia/Tbilisi':'GE','Europe/London':'GB','Europe/Dublin':'IE','Europe/Berlin':'DE',
  'Europe/Paris':'FR','Europe/Madrid':'ES','Europe/Rome':'IT','Europe/Amsterdam':'NL',
  'Europe/Brussels':'BE','Europe/Vienna':'AT','Europe/Zurich':'CH','Europe/Stockholm':'SE',
  'Europe/Oslo':'NO','Europe/Copenhagen':'DK','Europe/Helsinki':'FI','Europe/Warsaw':'PL',
  'Europe/Prague':'CZ','Europe/Budapest':'HU','Europe/Bucharest':'RO','Europe/Sofia':'BG',
  'Europe/Athens':'GR','Europe/Lisbon':'PT','Europe/Moscow':'RU','Europe/Kyiv':'UA',
  'Europe/Kiev':'UA','America/New_York':'US','America/Chicago':'US','America/Denver':'US',
  'America/Phoenix':'US','America/Los_Angeles':'US','America/Anchorage':'US',
  'Pacific/Honolulu':'US','America/Toronto':'CA','America/Vancouver':'CA',
  'America/Winnipeg':'CA','America/Montreal':'CA','Australia/Sydney':'AU',
  'Australia/Melbourne':'AU','Australia/Perth':'AU','Australia/Brisbane':'AU',
  'Pacific/Auckland':'NZ','Asia/Tokyo':'JP','Asia/Seoul':'KR','Asia/Shanghai':'CN',
  'Asia/Hong_Kong':'HK','Asia/Singapore':'SG','Asia/Kuala_Lumpur':'MY',
  'Asia/Jakarta':'ID','Asia/Bangkok':'TH','Asia/Manila':'PH',
};
function vpnVerdict({ country, tz, intel } = {}) {
  const signals = [];
  const tzCountry = TZ_COUNTRY[String(tz || '')] || null;
  if (intel && intel.proxy) signals.push('ip-proxy');
  if (intel && intel.hosting) signals.push('ip-hosting');
  if (country && tzCountry && tzCountry !== country) signals.push('tz-mismatch');
  if (signals.length) return { verdict: 'vpn', signals };
  if (country && tzCountry && tzCountry === country) {
    signals.push('tz-match');
    if (intel) signals.push('no-vpn-flags');
    return { verdict: 'real', signals };
  }
  return { verdict: 'unknown', signals: ['missing-signals'] };
}
let _intel = null; // test injection
async function ipIntel(ip) {
  if (!ip || !/^[\d.:a-fA-F]+$/.test(ip)) return null;
  if (_intel) { try { return await _intel(ip); } catch (e) { return null; } }
  const ih = hash('tq-ip:' + ip);
  try {
    const cached = await sql(`SELECT proxy,hosting,mobile FROM tq_ip_cache
      WHERE ip_hash=$1 AND checked_at>now()-interval '24 hours'`, [ih]);
    if (cached[0]) return { proxy: !!cached[0].proxy, hosting: !!cached[0].hosting, mobile: !!cached[0].mobile };
  } catch (e) { /* cache is best-effort */ }
  let intel = null;
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2000);
    const r = await fetch('http://ip-api.com/json/' + encodeURIComponent(ip) +
      '?fields=status,proxy,hosting,mobile', { signal: ctl.signal });
    clearTimeout(timer);
    const j = await r.json().catch(() => null);
    if (j && j.status === 'success')
      intel = { proxy: !!j.proxy, hosting: !!j.hosting, mobile: !!j.mobile };
  } catch (e) { intel = null; } // fail-open: unknown, never block the ping
  if (intel) try {
    await sql(`INSERT INTO tq_ip_cache(ip_hash,proxy,hosting,mobile,checked_at)
      VALUES($1,$2,$3,$4,now()) ON CONFLICT(ip_hash) DO UPDATE SET
      proxy=EXCLUDED.proxy,hosting=EXCLUDED.hosting,mobile=EXCLUDED.mobile,checked_at=now()`,
      [ih, intel.proxy, intel.hosting, intel.mobile]);
  } catch (e) {}
  return intel;
}
function rawIp(req) {
  const h = (req && req.headers) || {};
  return String(h['x-forwarded-for'] || h['x-real-ip'] || '').split(',')[0].trim() || null;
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
  // v38 exact phone: brand + model code + marketing name + OS label.
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS brand TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS model_code TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS model_name TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS os_label TEXT`);
  // v40 VPN verdict: phone timezone + verdict + signal labels only.
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS tz TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS vpn_verdict TEXT`);
  await sql(`ALTER TABLE tq_device_stats ADD COLUMN IF NOT EXISTS vpn_signals TEXT`);
  await sql(`CREATE TABLE IF NOT EXISTS tq_ip_cache(ip_hash TEXT PRIMARY KEY,
    proxy BOOLEAN, hosting BOOLEAN, mobile BOOLEAN,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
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
      const idf = identifyDevice(h['user-agent'], b.hints || {});
      const platform = idf.platform !== 'other' ? idf.platform
        : (PLATFORMS.includes(b.platform) ? b.platform : 'other');
      // Approximate place ONLY (city/country level) + masked IP.
      const country = clean(h['x-vercel-ip-country'], 4);
      const region = clean(h['x-vercel-ip-country-region']);
      const city = clean(h['x-vercel-ip-city']);
      const mip = maskedIp(req);
      const tz = /^[A-Za-z_]+\/[A-Za-z_+-]+$/.test(String(b.tz || '')) ? String(b.tz) : null;
      await ensure();
      // VPN verdict on app-open only (cache makes repeats cheap anyway).
      let vv = { verdict: null, signals: null };
      if (section === 'app') {
        const intel = await ipIntel(rawIp(req));
        const v = vpnVerdict({ country, tz, intel });
        vv = { verdict: v.verdict, signals: v.signals.join(',') };
      }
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
      await sql(`INSERT INTO tq_device_stats(device_hash,day,platform,section,opens,browser,device_label,country,region,city,masked_ip,brand,model_code,model_name,os_label,tz,vpn_verdict,vpn_signals)
        VALUES($1,CURRENT_DATE,$2,$3,$9,$4,$5,$6,$7,$8,$10,$11,$12,$13,$14,$15,$16,$17)
        ON CONFLICT(device_hash,day,section)
        DO UPDATE SET opens=tq_device_stats.opens+$9, platform=EXCLUDED.platform,
          browser=EXCLUDED.browser, device_label=EXCLUDED.device_label,
          country=COALESCE(EXCLUDED.country,tq_device_stats.country),
          region=COALESCE(EXCLUDED.region,tq_device_stats.region),
          city=COALESCE(EXCLUDED.city,tq_device_stats.city),
          masked_ip=COALESCE(EXCLUDED.masked_ip,tq_device_stats.masked_ip),
          brand=COALESCE(EXCLUDED.brand,tq_device_stats.brand),
          model_code=COALESCE(EXCLUDED.model_code,tq_device_stats.model_code),
          model_name=COALESCE(EXCLUDED.model_name,tq_device_stats.model_name),
          os_label=COALESCE(EXCLUDED.os_label,tq_device_stats.os_label),
          tz=COALESCE(EXCLUDED.tz,tq_device_stats.tz),
          vpn_verdict=COALESCE(EXCLUDED.vpn_verdict,tq_device_stats.vpn_verdict),
          vpn_signals=COALESCE(EXCLUDED.vpn_signals,tq_device_stats.vpn_signals)`,
        [dh, platform, section, lab.browser, idf.name, country, region, city, countOpen, mip,
         idf.brand, idf.model_code, idf.model_name, idf.os, tz, vv.verdict, vv.signals]);
      return res.status(200).json({ ok: true });
    }
    if (req.method === 'GET') {
      await ensure();
      const me = await authUser(req);
      const byCode = validUnlockToken((req.headers || {})['x-tq-stats-token']);
      if (!me && !byCode) return res.status(401).json({ error: 'login-required' });
      const zain = byCode || await isZain(me);
      // v39: already-unlocked phone opening stats = manager device.
      // (Zain unlocked before manager table existed; flag on stats-open.)
      if (byCode) await markManager(String((req.headers || {})['x-tq-device'] || ''));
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
          SELECT DISTINCT ON (device_hash) device_hash, platform, browser, device_label, country, region, city, masked_ip, brand, model_code, model_name, os_label, tz, vpn_verdict, vpn_signals
          FROM tq_device_stats ORDER BY device_hash, day DESC, (model_name IS NOT NULL) DESC, (city IS NOT NULL) DESC),
        hist AS (
          SELECT device_hash, MIN(day)::text AS first_seen, MAX(day)::text AS last_seen,
            COUNT(DISTINCT day)::int AS days_active,
            COALESCE(SUM(CASE WHEN section='app' THEN opens ELSE 0 END),0)::int AS opens,
            ARRAY_AGG(DISTINCT section) AS sections
          FROM tq_device_stats GROUP BY device_hash)
        SELECT l.device_hash, l.platform, l.browser, l.device_label, l.country, l.region, l.city, l.masked_ip, l.brand, l.model_code, l.model_name, l.os_label, l.tz, l.vpn_verdict, l.vpn_signals,
          h.first_seen, h.last_seen, h.days_active, h.opens, h.sections,
          (m.device_hash IS NOT NULL) AS manager
        FROM latest l JOIN hist h ON h.device_hash=l.device_hash
        LEFT JOIN tq_manager_devices m ON m.device_hash=l.device_hash
        ORDER BY manager DESC, h.last_seen DESC, h.opens DESC LIMIT 200`);
      const thisHash = /^[A-Za-z0-9-]{16,80}$/.test(String((req.headers || {})['x-tq-device'] || ''))
        ? hash('tq-stats-v1:' + String(req.headers['x-tq-device'])) : null;
      const devices = (devicesRaw || []).map(d => { const { device_hash, ...rest } = d;
        if (!rest.model_name && rest.device_label) {
          const old = identifyDevice('Mozilla/5.0 (Linux; Android 14; ' + rest.device_label + ') Mobile');
          if (old.model_name && old.name !== 'Android phone') {
            rest.brand = rest.brand || old.brand; rest.model_code = rest.model_code || old.model_code;
            rest.model_name = old.model_name; rest.device_label = old.name;
          }
        }
        // v39: remap stored codes to names; reduced-UA 'K' is not a model.
        const storedCode = rest.model_code || rest.device_label;
        const remapped = storedCode ? lookupModel(storedCode) : null;
        if (remapped) { const id2 = identifyDevice('Mozilla/5.0 (Linux; Android 14; ' + storedCode + ') Mobile');
          rest.brand = rest.brand || id2.brand; rest.model_name = id2.model_name; rest.device_label = id2.name; }
        if (/^k$/i.test(String(rest.model_name || '')) || /^k$/i.test(String(rest.device_label || ''))) {
          rest.model_name = null; rest.model_code = null; rest.device_label = 'Android phone'; }
        rest.name = rest.model_name || rest.device_label;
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
      const statsOut = r[0] || {};
      statsOut.vpn_devices = devices.filter(d => d.vpn_verdict === 'vpn').length;
      return res.status(200).json({ ok: true, stats: statsOut, sections: secs,
        devices, by_country: byCountry, by_city: byCity, by_platform: byPlatform, purge });
    }
    return res.status(405).json({ error: 'method' });
  } catch (e) {
    return res.status(500).json({ error: 'stats-unavailable' });
  }
};
module.exports._test = { setSql(fn) { _sql = fn; ready = false; }, hash, uaLabels, clean, isBot, maskedIp, deviceCode, identifyDevice, lookupModel,
  makeUnlockToken, validUnlockToken, resetRate() { _fails.clear(); },
  vpnVerdict, TZ_COUNTRY, setIntel(fn) { _intel = fn; } };
