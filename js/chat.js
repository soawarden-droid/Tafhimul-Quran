// دارالحفاظ تفهیم القرآن — Chat, rebuilt clean (tq-v58 compact professional design; v57 auth/session kept).
// One small file: auth, private chat, مدیر مدرسه inbox, channel, groups.
// Backend: api/group.js (unchanged). Token key 'tq-token' (existing
// accounts like @snow keep working). No inline onclick, no alert().
(function () {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MGR = 'مدیر مدرسه · عزت الله متواضع';
const EMOJIS = '😀😁😂🤣😊😍😘😎🤔😴😢😭😡👍👎👏🙏🤲❤️💛💚💙🤍✨⭐🌙☀️🌸🌹🍀🔥🎉🎊🏆📚📖🕌🕋☪️✅❌❓💡📌📎📷🎤👋💪🤝🌱🍎☕🚀'.match(/./gu) || [];
/* ---------- v79 Islamic gifts (light, v78 art made deterministic): original glowing SVG art, drawn here ----------
   Sent as kind='gift', body=gift id (server validates the id) in private
   DM + مدیر مدرسه thread only. No Qur'an text art anywhere. */
const GIFTS = [
  { id: 'rose', emoji: '🌹',     name: 'گل سرخ',        rare: 1, hue: '#ff5d7e' },
  { id: 'tulip', emoji: '🌷',    name: 'گل لاله',       rare: 1, hue: '#ffb04d' },
  { id: 'dates', emoji: '🌴',    name: 'کاسهٔ خرما',    rare: 1, hue: '#d99a4e' },
  { id: 'mirror', emoji: '🪞',   name: 'آیینهٔ طلایی',  rare: 2, hue: '#7fd4ff' },
  { id: 'tasbih', emoji: '📿',   name: 'تسبیح',         rare: 2, hue: '#5fe3b3' },
  { id: 'lantern', emoji: '🏮',  name: 'فانوس رمضان',   rare: 3, hue: '#ffd76a' },
  { id: 'crescent', emoji: '🌙', name: 'هلال ماه',      rare: 3, hue: '#ffe9a8' },
  { id: 'rehal', emoji: '📖',    name: 'رحل قرآن',      rare: 4, hue: '#c9a45c' },
  { id: 'dome', emoji: '🕌',     name: 'گنبد مسجد',     rare: 4, hue: '#8fd0ff' }
];
const RARE = ['', 'معمولی', 'کمیاب', 'درخشان', 'افسانوی'];
const giftOf = id => GIFTS.find(g => g.id === id) || GIFTS[0];
const giftName = id => giftOf(id).name;
/* v79 LIGHT art: deterministic ids + one cached string per gift, so the
   same gift renders byte-identical every time (v78 unique ids broke the
   msgSig check -> whole thread re-rendered on every stream/poll tick).
   No SMIL <animate>, no blur <filter>, 3 gradients, rounded coords. */
const _giftSvgCache = {};
function giftSvg(id) {
  if (_giftSvgCache[id]) return _giftSvgCache[id];
  const u = 'g' + id, g = giftOf(id), R = n => Math.round(n * 10) / 10;
  const P = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const stars = P(8, i => `<circle cx="${(i * 53 + 17) % 196 + 2}" cy="${(i * 37 + 11) % 150 + 4}" r="${1 + (i % 3) * .6}" fill="#fff" opacity="${.3 + (i % 4) * .15}"/>`);
  const defs = `<defs>
    <radialGradient id="${u}bg" cx="50%" cy="34%" r="85%"><stop offset="0%" stop-color="#1d5c3a"/><stop offset="100%" stop-color="#05140e"/></radialGradient>
    <radialGradient id="${u}glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="${g.hue}" stop-opacity=".8"/><stop offset="100%" stop-color="${g.hue}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff0c0"/><stop offset="55%" stop-color="#e3c47c"/><stop offset="100%" stop-color="#b98f3e"/></linearGradient>
  </defs>`;
  const frame = inner => `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(g.name)}">${defs}
    <rect width="200" height="200" fill="url(#${u}bg)"/>${stars}
    <circle cx="100" cy="96" r="78" fill="url(#${u}glow)"/>
    <ellipse cx="100" cy="176" rx="52" ry="9" fill="#000" opacity=".4"/>
    ${inner}</svg>`;
  const petal = (cx, cy, rx, ry, rot, fill) =>
    `<ellipse cx="${R(cx)}" cy="${R(cy)}" rx="${rx}" ry="${ry}" fill="${fill}" transform="rotate(${rot} ${R(cx)} ${R(cy)})"/>`;
  const LEAF = '#2e9e63', WOOD = '#7a4f24', BULB = '#ffe9a8';
  let art = '';
  switch (id) {
    case 'rose': art = `
      <path d="M100 108 C96 138 104 156 98 180" stroke="${LEAF}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M99 142 C76 130 62 136 54 152 C72 158 90 156 99 142Z" fill="${LEAF}"/>
      <path d="M101 156 C124 144 140 150 148 166 C128 172 110 170 101 156Z" fill="${LEAF}"/>
      ${P(8, i => petal(100 + Math.cos(i * .785) * 27, 76 + Math.sin(i * .785) * 24, 24, 15, i * 45, i % 2 ? '#c9184a' : '#e5385f'))}
      ${P(6, i => petal(100 + Math.cos(i * 1.047 + .5) * 16, 76 + Math.sin(i * 1.047 + .5) * 14, 17, 11, i * 60, i % 2 ? '#ff5d7e' : '#ff7d9c'))}
      <circle cx="100" cy="76" r="15" fill="#a4133c"/>
      <path d="M92 76 a8 8 0 1 1 8 8 a5 5 0 1 0 -5 -5" fill="none" stroke="#ffb3c6" stroke-width="3" stroke-linecap="round"/>
      <g transform="translate(100 168)"><path d="M0 0 C-22 -14 -34 2 -18 10 C-8 14 0 6 0 0Z" fill="url(#${u}gold)"/><path d="M0 0 C22 -14 34 2 18 10 C8 14 0 6 0 0Z" fill="url(#${u}gold)"/><circle r="5" fill="#8a5a2b"/></g>`; break;
    case 'tulip': {
      const tulip = (x, y, sc, c1, c2) => `<g transform="translate(${x} ${y}) scale(${sc})">
        <path d="M0 8 C-3 34 2 52 0 74" stroke="${LEAF}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M-17 -26 C-17 4 -8 14 0 14 C8 14 17 4 17 -26 L8 -14 L0 -28 L-8 -14Z" fill="${c1}"/>
        <path d="M-8 -20 C-8 2 -4 10 0 12 C4 10 8 2 8 -20 L0 -10Z" fill="${c2}" opacity=".85"/></g>`;
      art = `
        <path d="M62 128 L138 128 L112 186 L88 186Z" fill="url(#${u}gold)"/>
        ${tulip(64, 62, .92, '#e5385f', '#ff8fab')}${tulip(136, 62, .92, '#f4841f', '#ffb04d')}
        ${tulip(100, 44, 1.12, '#d90429', '#ff5d7e')}
        <path d="M84 132 C64 116 50 120 42 136 C60 142 76 142 84 132Z" fill="${LEAF}"/>
        <path d="M116 132 C136 116 150 120 158 136 C140 142 124 142 116 132Z" fill="${LEAF}"/>`; break;
    }
    case 'mirror': art = `
      <path d="M100 138 L100 168" stroke="url(#${u}gold)" stroke-width="11" stroke-linecap="round"/>
      <circle cx="100" cy="176" r="9" fill="url(#${u}gold)"/>
      <ellipse cx="100" cy="84" rx="52" ry="62" fill="url(#${u}gold)"/>
      <ellipse cx="100" cy="84" rx="41" ry="51" fill="#9fd0e8"/>
      <path d="M74 44 L104 44 L78 126 L62 112Z" fill="#fff" opacity=".38"/>
      ${P(8, i => { const a = i * .785; return `<circle cx="${R(100 + Math.cos(a) * 48.5)}" cy="${R(84 + Math.sin(a) * 58.5)}" r="3" fill="#fff0c0"/>`; })}
      <path d="M100 6 L110 20 L100 34 L90 20Z" fill="#5fe3b3" stroke="url(#${u}gold)" stroke-width="2.5"/>`; break;
    case 'lantern': art = `
      ${P(8, i => { const a = i * .785; return `<line x1="${R(100 + Math.cos(a) * 46)}" y1="${R(102 + Math.sin(a) * 46)}" x2="${R(100 + Math.cos(a) * 72)}" y2="${R(102 + Math.sin(a) * 72)}" stroke="#ffd76a" stroke-width="3" stroke-linecap="round" opacity=".55"/>`; })}
      <line x1="100" y1="0" x2="100" y2="26" stroke="url(#${u}gold)" stroke-width="4"/>
      <circle cx="100" cy="32" r="8" fill="none" stroke="url(#${u}gold)" stroke-width="4"/>
      <path d="M64 62 L100 38 L136 62Z" fill="url(#${u}gold)"/>
      <path d="M70 62 L130 62 L140 140 L60 140Z" fill="${BULB}" opacity=".28"/>
      <circle cx="100" cy="102" r="30" fill="${BULB}"/>
      <path d="M100 78 C112 94 110 110 100 120 C90 110 88 94 100 78Z" fill="#ff8c1a"/>
      <path d="M100 92 C106 101 105 110 100 115 C95 110 94 101 100 92Z" fill="#fff3c4"/>
      <path d="M70 62 L130 62 L140 140 L60 140Z" fill="none" stroke="url(#${u}gold)" stroke-width="5" stroke-linejoin="round"/>
      <path d="M85 62 L82 140 M115 62 L118 140 M65 101 L135 101" stroke="url(#${u}gold)" stroke-width="3" opacity=".8"/>
      <path d="M58 140 L142 140 L132 158 L68 158Z" fill="url(#${u}gold)"/>
      <circle cx="100" cy="168" r="6" fill="url(#${u}gold)"/>`; break;
    case 'tasbih': {
      const beads = P(33, i => { const a = i / 33 * Math.PI * 2 - Math.PI / 2;
        return `<circle cx="${R(100 + Math.cos(a) * 56)}" cy="${R(92 + Math.sin(a) * 56)}" r="8.6" fill="${i % 11 === 0 ? `url(#${u}gold)` : '#0e7a5f'}"/>`; });
      art = `${beads}
        <path d="M100 148 L100 162 M100 160 L88 184 M100 162 L100 188 M100 160 L112 184" stroke="url(#${u}gold)" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M108 80 a14 14 0 1 0 0 24 a11 11 0 1 1 0 -24Z" fill="url(#${u}gold)"/>`; break;
    }
    case 'rehal': art = `
      <g transform="rotate(-7 100 92)">
        <rect x="58" y="34" width="84" height="104" rx="8" fill="#0e4d33"/>
        <rect x="58" y="34" width="84" height="104" rx="8" fill="none" stroke="url(#${u}gold)" stroke-width="4"/>
        <rect x="67" y="43" width="66" height="86" rx="5" fill="none" stroke="#e3c47c" stroke-width="1.8" opacity=".8"/>
        <g transform="translate(100 86)" fill="none" stroke="url(#${u}gold)" stroke-width="2.6">
          <rect x="-19" y="-19" width="38" height="38"/><rect x="-19" y="-19" width="38" height="38" transform="rotate(45)"/>
          <circle r="9"/></g>
        <rect x="58" y="34" width="12" height="104" rx="6" fill="#083322"/></g>
      <path d="M46 178 L128 104 L142 118 L62 190Z" fill="${WOOD}"/>
      <path d="M154 178 L72 104 L58 118 L138 190Z" fill="${WOOD}"/>
      <circle cx="100" cy="140" r="7" fill="url(#${u}gold)"/>`; break;
    case 'crescent': art = `
      <path d="M132 26 A76 76 0 1 0 132 166 A60 60 0 1 1 132 26Z" fill="url(#${u}gold)"/>
      <path d="M140 62 l6.5 15.5 16.5 1.8 -12.2 11 3.4 16.2 -14.2 -8.4 -14.2 8.4 3.4 -16.2 -12.2 -11 16.5 -1.8Z" fill="${BULB}"/>
      <ellipse cx="58" cy="172" rx="38" ry="13" fill="#dff4ff" opacity=".16"/>
      <ellipse cx="146" cy="180" rx="42" ry="12" fill="#dff4ff" opacity=".12"/>`; break;
    case 'dome': art = `
      <path d="M100 18 a10 10 0 1 0 0 20 a8 8 0 1 1 0 -20Z" fill="url(#${u}gold)"/>
      <line x1="100" y1="36" x2="100" y2="52" stroke="url(#${u}gold)" stroke-width="4"/>
      <path d="M100 50 C76 66 62 84 60 108 L140 108 C138 84 124 66 100 50Z" fill="#14665a"/>
      <path d="M100 50 C84 64 74 84 72 108 L92 108 C92 84 95 66 100 50Z" fill="#2a9d8f" opacity=".75"/>
      <rect x="54" y="108" width="92" height="58" rx="4" fill="#0d3b2e"/>
      <path d="M88 166 L88 132 a12 14 0 0 1 24 0 L112 166Z" fill="${BULB}"/>
      ${P(4, i => `<path d="M${64 + i * 20} 128 a5 7 0 0 1 10 0 l0 12 -10 0Z" fill="${BULB}"/>`)}
      ${[30, 170].map(x => `<rect x="${x - 7}" y="92" width="14" height="74" fill="#0d3b2e"/>
        <path d="M${x} 58 C${x - 11} 70 ${x - 12} 80 ${x - 12} 92 L${x + 12} 92 C${x + 12} 80 ${x + 11} 70 ${x} 58Z" fill="#14665a"/>
        <rect x="${x - 3}" y="104" width="6" height="14" rx="3" fill="${BULB}"/>`).join('')}
      <rect x="16" y="166" width="168" height="6" rx="3" fill="url(#${u}gold)" opacity=".8"/>`; break;
    case 'dates': {
      const date = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="15" ry="10" fill="#7a3f16"/><ellipse cx="-4" cy="-3" rx="6" ry="3" fill="#c97e3f"/></g>`;
      art = `
        <path d="M100 96 C70 58 40 48 22 58 C44 74 74 88 100 96Z" fill="${LEAF}"/>
        <path d="M100 96 C130 58 160 48 178 58 C156 74 126 88 100 96Z" fill="${LEAF}"/>
        ${date(66, 118, -24)}${date(92, 108, 8)}${date(120, 110, 30)}${date(138, 122, -12)}
        ${date(78, 128, 16)}${date(108, 126, -20)}${date(94, 118, 42)}
        <path d="M38 132 L162 132 C156 162 132 178 100 178 C68 178 44 162 38 132Z" fill="url(#${u}gold)"/>
        <ellipse cx="100" cy="132" rx="62" ry="10" fill="#fff0c0"/>
        <rect x="76" y="178" width="48" height="7" rx="3.5" fill="url(#${u}gold)"/>`; break;
    }
  }
  return (_giftSvgCache[id] = frame(art));
}
/* v79 lazy catalog: picker grid is light emoji tiles (no SVG at all);
   the full art is built once, only for the gift you tap / receive. */
function giftMiniHtml(id) {
  const g = giftOf(id);
  return `<span class="tc-giftmini" style="--hue:${g.hue}"><span class="tc-giftmini-em">${g.emoji}</span><span class="tc-giftmini-nm" dir="auto">${esc(g.name)}</span><span class="tc-giftmini-rare">${RARE[g.rare]}</span></span>`;
}
function giftCardHtml(id, opts) {
  const g = giftOf(id), o = opts || {};
  return `<div class="tc-gift rare${g.rare}" style="--hue:${g.hue}">
    <div class="tc-giftart">${giftSvg(id)}</div>
    <div class="tc-giftshine"></div>
    <div class="tc-giftbar"><span class="tc-giftname" dir="auto">🎁 ${esc(g.name)}</span>
    <span class="tc-giftrare">${RARE[g.rare]}</span></div>
    ${o.line ? `<div class="tc-giftline" dir="auto">${esc(o.line)}</div>` : ''}</div>`;
}
/* profile shelf: up to 3 received gifts, local first + server sync */
function giftShelfLocal() {
  try { const a = JSON.parse(localStorage.getItem('tc-gift-shelf-' + (S.me ? S.me.id : 0)) || '[]');
    return Array.isArray(a) ? a.filter(x => GIFTS.some(g => g.id === x)).slice(0, 3) : []; }
  catch (e) { return []; }
}
function giftShelf() {
  if (S.me && Array.isArray(S.me.gift_shelf)) return S.me.gift_shelf.slice(0, 3);
  return giftShelfLocal();
}
function giftShelfSave(ids) {
  const clean = [...new Set(ids)].filter(x => GIFTS.some(g => g.id === x)).slice(0, 3);
  if (S.me) S.me.gift_shelf = clean;
  try { localStorage.setItem('tc-gift-shelf-' + (S.me ? S.me.id : 0), JSON.stringify(clean)); } catch (e) {}
  api('profile', { gift_shelf: clean }).then(j => {
    if (j.user && Array.isArray(j.user.gift_shelf) && S.me) S.me.gift_shelf = j.user.gift_shelf;
  }).catch(() => {}); // local shelf already saved; sync retries next pin
  return clean;
}
function toggleGiftPin(id) {
  const cur = giftShelf();
  if (cur.includes(id)) { giftShelfSave(cur.filter(x => x !== id)); toast('از قفسهٔ پروفایل برداشته شد'); return false; }
  if (cur.length >= 3) { toast('قفسه پر است — اول یکی را بردارید (حد اکثر ۳ هدیه)'); return null; }
  giftShelfSave([...cur, id]); toast('🎁 در قفسهٔ پروفایل سنجاق شد ✓'); return true;
}
function giftShelfHtml(ids, mine) {
  const list = (ids || []).filter(x => GIFTS.some(g => g.id === x)).slice(0, 3);
  if (!list.length) return mine
    ? `<label class="tc-label">🎁 قفسهٔ هدیه‌ها</label><div class="tc-hint" style="text-align:right">هنوز هدیه‌ای سنجاق نکرده‌اید — روی هدیه‌ای که برای‌تان آمده بزنید و «سنجاق در پروفایل» را انتخاب کنید (تا ۳ هدیه).</div>` : '';
  return `<label class="tc-label">🎁 قفسهٔ هدیه‌ها</label>
    <div class="tc-shelf">${list.map(id => `<div class="tc-shelfitem">${giftCardHtml(id)}</div>`).join('')}</div>`;
}
function giftPickerSheet(previewId) {
  if (previewId) {
    const g = giftOf(previewId);
    sheet(`<div style="text-align:center"><h3>🎁 فرستادن هدیه</h3>
      <div class="tc-giftbig">${giftCardHtml(previewId)}</div>
      <p dir="auto">${esc(g.name)} · ${RARE[g.rare]}</p></div>
      <button class="tc-btn" data-act="gift-send" data-id="${g.id}">فرستادن این هدیه ✓</button>
      <button class="tc-btn ghost" data-act="gift-open">← همهٔ هدیه‌ها</button>`);
    return;
  }
  sheet(`<h3 style="text-align:center">🎁 هدیه‌های اسلامی</h3>
    <p style="text-align:center" dir="auto">یک هدیه انتخاب کنید — در همین گفتگوی خصوصی فرستاده می‌شود.</p>
    <div class="tc-giftgrid">${GIFTS.map(g => `<button class="tc-giftpick" data-act="gift-preview" data-id="${g.id}">
      ${giftMiniHtml(g.id)}</button>`).join('')}</div>
    <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
}
function giftViewSheet(m) {
  const mine = +m.sender === +S.me.id, pinned = giftShelf().includes(m.body);
  sheet(`<div style="text-align:center"><h3>🎁 ${esc(giftName(m.body))}</h3>
    <div class="tc-giftbig">${giftCardHtml(m.body, { line: mine ? 'شما این هدیه را فرستادید' : 'این هدیه برای شما آمده است' })}</div></div>
    ${!mine ? `<button class="tc-btn" data-act="gift-pin" data-id="${esc(m.body)}">${pinned ? 'برداشتن از قفسهٔ پروفایل' : '📌 سنجاق در قفسهٔ پروفایل'}</button>` : ''}
    <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
}

const S = {
  token: '', me: null, home: null, stack: [], root: null,
  thread: null, channel: null, posts: [], chAdmins: [], inbox: [],
  reply: null, edit: null, drafts: {}, searchQ: '', searchUsers: [], searchState: '', homeError: null,
  authMode: 'register', pendingManager: false, suppressPop: 0,
  pollT: null, heartT: null, rec: null, chPhoto: null, sheetOpen: false,
  typingSent: 0, listSig: '', msgSig: '', streamCtl: null, streamLive: false, streamFails: 0, streamScope: '', tickBusy: false, call: null, incomingShown: 0,
  epoch: 0, outboxBusy: false, iceServers: null
};
/* v57 session persist: token lives in localStorage AND a 60-day cookie
   mirror. Version updates/SW only clear Cache Storage — never these.
   Sign-out (manual) is the only road that clears both. */
function cookieToken() {
  try { const m = document.cookie.match(/(?:^|; )tq-token=([^;]*)/); return m ? decodeURIComponent(m[1]) : ''; }
  catch (e) { return ''; }
}
function setToken(t) {
  S.token = t || '';
  try {
    if (t) {
      localStorage.setItem('tq-token', t);
      document.cookie = 'tq-token=' + encodeURIComponent(t) + '; max-age=' + (60 * 86400) + '; path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    } else {
      localStorage.removeItem('tq-token');
      document.cookie = 'tq-token=; max-age=0; path=/; SameSite=Lax';
    }
  } catch (e) {}
}
try { S.token = localStorage.getItem('tq-token') || cookieToken() || ''; } catch (e) { S.token = cookieToken(); }
if (S.token) setToken(S.token); // refresh both stores + cookie clock on every open

/* ---------- API ---------- */
async function api(action, data, timeoutMs) {
  const ctl = ('AbortController' in window) ? new AbortController() : null;
  const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs || 15000) : null;
  let r;
  try {
    r = await fetch('api/group', { method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(S.token ? { Authorization: 'Bearer ' + S.token } : {}) },
      body: JSON.stringify({ action, ...(data || {}) }),
      signal: ctl ? ctl.signal : undefined });
  } catch (e) { if (timer) clearTimeout(timer); throw Object.assign(new Error('timeout'), { status: 0 }); }
  if (timer) clearTimeout(timer);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || ('http' + r.status)), { j, status: r.status });
  return j;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* v56 resilience: weak internet must not look broken. Network/timeout/5xx
   auto-retry with 2s/5s/10s backoff BEFORE any banner or error shows.
   4xx (wrong password, taken name…) never retries. */
async function apiRetry(action, data, timeoutMs) {
  const delays = (window.__tcRetryDelays || [2000, 5000, 10000]);
  let last;
  for (let i = 0; i <= delays.length; i++) {
    try { return await api(action, data, timeoutMs); }
    catch (e) {
      last = e;
      const retryable = !e.status || e.status >= 500;
      if (!retryable || i === delays.length) throw e;
      await sleep(delays[i]);
    }
  }
  throw last;
}
/* cached home/people: show last list instantly, refresh in background */
function cacheSet(key, val) {
  try {
    let txt = JSON.stringify(val);
    if (txt.length > 400000) { // strip avatars/photos, keep the list shape
      txt = JSON.stringify(val, (k, v) => (k === 'avatar' || k === 'photo') && typeof v === 'string' && v.length > 2000 ? '' : v);
    }
    localStorage.setItem(key, txt);
  } catch (e) {}
}
function cacheGet(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } }
/* v65 account lock: every cache belongs to ONE account id. A cache from
   another account (brother/Adin switch on same phone) is never painted. */
function storedUid() { try { return +localStorage.getItem('tq-uid') || 0; } catch (e) { return 0; } }
function setStoredUid(id) { try { id ? localStorage.setItem('tq-uid', String(id)) : localStorage.removeItem('tq-uid'); } catch (e) {} }
function wipeAccountCaches() {
  try {
    Object.keys(localStorage).filter(k => k === 'tq-home' || k === 'tq-people' ||
      k.startsWith('tc-thread-') || k.startsWith('tc-outbox-') || k==='tq-ai-hist').forEach(k => localStorage.removeItem(k));
  } catch (e) {}
}
function resetAccountState() {
  S.epoch++; // every in-flight request from the old account is now stale
  S.me = null; S.home = null; S.thread = null; S.channel = null; S.posts = [];
  S.chAdmins = []; S.inbox = []; S.reply = null; S.edit = null; S.drafts = {};
  S.searchQ = ''; S.searchUsers = []; S.searchState = ''; S.homeError = null;
  S.listSig = ''; S.msgSig = ''; S.chAfter = 0; S.chSince = null;
  S.incomingShown = 0; S._incoming = null; S._menuMsg = null; S._menuPost = null; S._sheetUser = null;
  homeLoading = null;
  stopStream();
}
const ERR = {
  timeout: 'انترنت به سرور نرسید — اتصال را بررسی کنید و دوباره کوشش کنید',
  wrong: 'نام کاربری یا رمز عبور اشتباه است', 'bad-pass': 'رمز عبور حد اقل ۸ حرف باشد',
  'bad-username': 'نام کاربری: حرف انگلیسی، عدد و _ (۳ تا ۲۰ حرف، با حرف شروع شود)',
  'username-exists': 'این نام کاربری گرفته شده است', 'username-reserved': 'این نام کاربری قابل استفاده نیست',
  'email-exists': 'این ایمیل قبلاً ثبت شده است', 'bad-email': 'ایمیل درست نیست', name: 'نام خود را بنویسید',
  'no-user': 'شخصی با این نام کاربری نیست', invite: 'کد دعوت درست نیست', blocked: 'این‌جا نمی‌توانید پیام بفرستید',
  'photo-big': 'عکس بزرگ است — حد اکثر ۲۰۰KB', 'avatar-big': 'عکس بزرگ است', empty: 'پیام خالی است',
  'bad-code': 'کد درست نیست', locked: 'چند بار اشتباه شد — یک ساعت بعد کوشش کنید',
  'claims-full': 'نقش‌ها قبلاً گرفته شده‌اند', 'manager-only': 'فقط مدیر مدرسه می‌تواند',
  'join-first': 'اول به کانال بپیوندید', 'channel-posters-only': 'فقط مدیر مدرسه و ادمین‌ها پست می‌گذارند',
  'username-cooldown': 'نام کاربری هفته‌ای یک بار بدل می‌شود', 'wrong-password': 'رمز عبور اشتباه است',
  'owner-cannot-delete': 'حساب مدیر مدرسه حذف نمی‌شود', slow: 'کمی آهسته — دوباره کوشش کنید',
  login: 'نشست تمام شده — دوباره وارد شوید', server: 'مشکل سرور — دوباره کوشش کنید',
  'delete-window': 'حذف برای هر دو فقط تا ۴۸ ساعت ممکن است — برای خودتان حذف کنید',
  'call-state': 'تماس تمام شده است', 'bad-gift': 'این هدیه پیدا نشد — دوباره انتخاب کنید', blocked2: 'این شخص پیام نمی‌پذیرد'
};
const errText = e => ERR[e && e.message] || 'یک مشکل پیش آمد — دوباره کوشش کنید';

/* ---------- small helpers ---------- */
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
const hue = n => { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function avatar(name, photo, size, online) {
  size = size || 46;
  const inner = photo ? `<img class="tc-ava" src="${esc(photo)}" alt="">`
    : `<span class="tc-ava tc-ini" style="background:linear-gradient(135deg,hsl(${hue(name)},55%,38%),hsl(${(hue(name) + 50) % 360},60%,26%))">${esc(initials(name))}</span>`;
  return `<span class="tc-avw" style="--s:${size}px">${inner}${online ? '<i class="tc-dot"></i>' : ''}</span>`;
}
const isOnline = u => !!(u && u.last_seen && (Date.now() - new Date(u.last_seen)) < 60000);
function lastSeen(u) {
  if (!u || !u.last_seen) return 'last seen recently';
  const d = new Date(u.last_seen), s = (Date.now() - d) / 1000;
  if (s < 60) return 'online';
  if (s < 3600) return 'last seen ' + Math.max(1, Math.round(s / 60)) + ' min ago';
  if (d.toDateString() === new Date().toDateString()) return 'last seen today ' + clock(d);
  return 'last seen ' + d.toLocaleDateString([], { day: 'numeric', month: 'short' }) + ' ' + clock(d);
}
const THEMES=[['emerald','🌿 زمرد'],['snow','❄️ برف'],['midnight','🌌 شب'],['sand','🏜️ ریگ']];
function getTheme(){try{return localStorage.getItem('tc-theme')||'emerald';}catch(e){return 'emerald';}}
function applyTheme(){if(!S.root)return;const th=getTheme();S.root.dataset.theme=th;
  S.root.querySelectorAll('.tc-snow').forEach(x=>x.remove());
  if(th==='snow'){const msgs=S.root.querySelector('.tc-msgs');
    if(msgs){const d=document.createElement('div');d.className='tc-snow';
      d.innerHTML=Array.from({length:26},(_,i)=>`<i style="left:${(i*37)%100}%;font-size:${9+(i%4)*4}px;animation-duration:${7+(i%7)}s;animation-delay:-${i%9}s">❄</i>`).join('');
      msgs.prepend(d);}}}
function setTheme(th){try{localStorage.setItem('tc-theme',th);}catch(e){}applyTheme();toast('تم بدل شد ✓');}
const clock = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
function dayLabel(t) {
  const d = new Date(t), n = new Date();
  if (d.toDateString() === n.toDateString()) return 'Today · امروز';
  if (d.toDateString() === new Date(n - 864e5).toDateString()) return 'Yesterday · دیروز';
  return d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
}
function preview(kind, body, senderName) {
  const who = senderName ? senderName.split(' ')[0] + ': ' : '';
  if (kind === 'photo') return who + '📷 Photo';
  if (kind === 'voice') return who + '🎤 Voice message';
  if (kind === 'video') return who + '🎬 Video';
  if (kind === 'file') return who + '📎 File';
  if (kind === 'gift') return who + '🎁 هدیه: ' + giftName(body);
  return who + String(body || '').slice(0, 80);
}
function toast(msg, icon) {
  document.querySelectorAll('.tc-toast').forEach(x => x.remove());
  const d = document.createElement('div');
  d.className = 'tc-toast'; d.setAttribute('role', 'status');
  if (!icon) icon = /نشد|نیست|اشتباه|مشکل|نمی|بزرگ|طولانی/.test(msg) ? '⚠️' : /کاپی/.test(msg) ? '📋' : /خوش آمدید/.test(msg) ? '🌙' : '✓';
  d.innerHTML = `<span class="ico">${icon}</span><span dir="auto">${esc(msg)}</span>`;
  document.body.appendChild(d);
  requestAnimationFrame(() => d.classList.add('show'));
  setTimeout(() => { d.classList.remove('show'); setTimeout(() => d.remove(), 260); }, 3000);
}
const _toastOnceAt = {};
function toastOnce(key, msg, icon) { // same warning at most once per 60s — no spam
  const n = Date.now();
  if (_toastOnceAt[key] && n - _toastOnceAt[key] < 60000) return;
  _toastOnceAt[key] = n; toast(msg, icon);
}
async function copyText(t, okMsg) {
  try { await navigator.clipboard.writeText(t); toast(okMsg || 'کاپی شد ✓'); }
  catch (e) { sheet(`<h3>کاپی کنید</h3><input class="tc-field" readonly value="${esc(t)}" data-act-focus="select">`); }
}
function compressImage(file, maxPx, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject; img.src = url;
  });
}
const cid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

/* ---------- CSS (fresh tc- prefix, nothing shared with old chat) ---------- */
function injectCss() {
  if ($('tc-css')) return;
  const st = document.createElement('style'); st.id = 'tc-css';
  st.textContent = `
.tcapp{position:fixed;inset:0;height:100dvh;z-index:80;background:#071a14;color:#f3efe4;font-family:system-ui,'Segoe UI',Tahoma,sans-serif;display:flex;flex-direction:column;direction:ltr;text-align:left}
.tcapp *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.tc-top{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;background:linear-gradient(180deg,#0b2b20,#09231a);border-bottom:1px solid #c9a45c33;z-index:5}
.tc-top h1{font-size:20px;margin:0;color:#f6e7bd}.tc-sub{font-size:12.5px;color:#a9bfa9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc-icon{width:42px;height:42px;flex:0 0 42px;border-radius:50%;border:0;background:#ffffff12;color:#f3efe4;font-size:19px;cursor:pointer;display:grid;place-items:center}
.tc-icon:active{background:#ffffff26}.tc-grow{flex:1;min-width:0;overflow:hidden}
.tc-search{margin:12px 14px 4px;display:flex;align-items:center;gap:8px;background:#0d2d21;border:1px solid #ffffff1c;border-radius:99px;padding:0 16px}
.tc-search input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;padding:13px 0;min-width:0}
.tc-list{flex:1;overflow:auto;padding:8px 8px calc(24px + env(safe-area-inset-bottom))}
.tc-sec{color:#8fa58f;font-size:12px;font-weight:800;letter-spacing:.08em;margin:16px 12px 4px}
.tc-row{display:flex;gap:13px;align-items:center;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;padding:11px 10px;border-radius:20px;cursor:pointer}
.tc-row:active{background:#ffffff10}.tc-nm{font-weight:700;font-size:16.5px;display:flex;gap:8px;align-items:center;min-width:0}
.tc-nm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc-pv{display:block;color:#a9bfa9;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;max-width:100%}
.tc-tm{color:#8fa58f;font-size:12px;white-space:nowrap;text-align:right;flex:0 0 auto}
.tc-unread{background:#c9a45c;color:#122a1e;font-weight:800;font-size:12px;min-width:23px;height:23px;border-radius:99px;display:inline-grid;place-items:center;padding:0 7px;margin-top:5px}
.tc-mgr{margin:10px 6px 2px;display:flex;gap:13px;align-items:center;background:linear-gradient(145deg,#123d2b,#0a271c);border:1px solid #c9a45c77;border-radius:22px;padding:14px;width:calc(100% - 12px);color:inherit;font:inherit;text-align:left;cursor:pointer}
.tc-mgr .tc-nm{font-size:17px;color:#f6e7bd;white-space:nowrap}
.tc-pill{background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-weight:900;border-radius:99px;padding:8px 12px;white-space:nowrap;flex:0 0 auto;font-size:13px}
.tc-avw{position:relative;display:inline-grid;flex:0 0 auto}.tc-ava{width:var(--s);height:var(--s);border-radius:50%;object-fit:cover;display:grid;place-items:center}
.tc-ini{color:#fff;font-weight:800;font-size:calc(var(--s)*.36)}
.tc-dot{position:absolute;right:1px;bottom:1px;width:13px;height:13px;border-radius:50%;background:#35d07f;border:2.5px solid #09231a}
.tc-fab{position:absolute;right:20px;bottom:calc(24px + env(safe-area-inset-bottom));width:60px;height:60px;border-radius:20px;border:0;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-size:28px;box-shadow:0 14px 34px #000a;cursor:pointer;z-index:6}
.tc-auth{flex:1;overflow:auto;display:grid;place-items:center;padding:24px 18px;background:radial-gradient(700px 420px at 50% -10%,#14532d88,transparent),#071a14}
.tc-card{width:min(340px,100%);background:#0b2b20e8;border:1px solid #c9a45c44;border-radius:22px;padding:22px 20px 18px;box-shadow:0 24px 60px #0009;text-align:center}
.tc-logo{width:52px;height:52px;border-radius:50%;border:1.5px solid #c9a45c88;object-fit:cover;background:#fff}
.tc-card h1{margin:8px 0 2px;color:#f6e7bd;font-size:19px}.tc-card .tc-sub2{color:#8fa58f;font-size:12.5px}
.tc-label{display:block;text-align:right;font-size:12.5px;color:#cfe0cf;margin:14px 2px 5px;font-weight:700}
.tc-field{width:100%;background:#0d2d21;border:1px solid #ffffff24;border-radius:12px;color:#fff;font:inherit;padding:11px 13px;outline:0}
.tc-field:focus{border-color:#c9a45c}.tc-hint{font-size:12px;color:#8fa58f;margin-top:5px;text-align:right;line-height:1.7}
.tc-hint.ok{color:#7fe0a8}.tc-hint.bad{color:#ff9d9d}
.tc-btn{width:100%;border:0;border-radius:12px;padding:13px;font:inherit;font-weight:900;font-size:15.5px;cursor:pointer;margin-top:16px;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e}
.tc-btn:disabled{opacity:.55}.tc-btn.ghost{background:#ffffff12;color:#f3efe4}.tc-btn.danger{background:#5c1a1a;color:#ffd9d9}
.tc-autherr{display:none;background:linear-gradient(160deg,#6e1b1bee,#471212f2);border:1px solid #ff9d9d66;color:#ffe9e9;border-radius:16px;box-shadow:0 14px 34px #0008;padding:11px 13px;margin-top:14px;font-size:14px;line-height:1.8;text-align:right}.tc-autherr.show{display:block}.tc-passwrap{position:relative}.tc-passwrap .tc-field{padding-left:52px}.tc-eye{position:absolute;left:4px;top:50%;transform:translateY(-50%);width:42px;height:42px;display:grid;place-items:center;background:none;border:0;font-size:19px;cursor:pointer;padding:0;z-index:2}
.tc-switch{margin-top:14px;font-size:13.5px;color:#a9bfa9}.tc-switch button{background:none;border:0;color:#e3c47c;font:inherit;font-weight:800;cursor:pointer}
.tc-chip{display:inline-block;background:#14532d;border:1px solid #c9a45c66;color:#f6e7bd;border-radius:99px;padding:5px 12px;margin:6px 3px 0;font:inherit;font-size:13px;cursor:pointer}
.tc-msgs{flex:1;overflow:auto;padding:14px 12px;display:flex;flex-direction:column;gap:4px;background:radial-gradient(600px 300px at 50% -10%,#14532d55,transparent)}
.tc-day{align-self:center;background:#0d2d21;border:1px solid #ffffff1c;color:#cfe0cf;font-size:12px;border-radius:99px;padding:4px 14px;margin:12px 0 6px}
.tc-sys{align-self:center;color:#8fa58f;font-size:12.5px;text-align:center;margin:6px 20px}
.tc-b{max-width:82%;padding:9px 13px 6px;border-radius:18px;background:#0e2f23;border:1px solid #ffffff14;align-self:flex-start;cursor:pointer;word-break:break-word;line-height:1.65}
.tc-b.mine{align-self:flex-end;background:#14532d;border-color:#c9a45c33}
.tc-b .who{font-size:12.5px;font-weight:800;color:#e3c47c}
.tc-b .meta{font-size:11px;color:#a9bfa9;text-align:right;margin-top:2px}.tc-b .meta .seen{color:#7fd4ff}
.tc-quote{border-right:3px solid #c9a45c;background:#00000033;border-radius:8px;padding:5px 9px;font-size:13px;color:#cfe0cf;margin-bottom:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc-reacts{display:flex;gap:5px;margin-top:5px;flex-wrap:wrap}
.tc-react{background:#00000044;border:1px solid #ffffff22;border-radius:99px;padding:1px 8px;font-size:13px}
.tc-react.me{border-color:#c9a45c;background:#c9a45c33}
.tc-photo{max-width:100%;border-radius:14px;display:block}.tc-b audio{width:230px;max-width:100%}
.tc-compose{padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:#09231a;border-top:1px solid #c9a45c2a}
.tc-bar{display:flex;align-items:flex-end;gap:7px}
.tc-input{flex:1;background:#0d2d21;border:1px solid #ffffff1c;border-radius:22px;color:#fff;font:inherit;padding:12px 16px;outline:0;resize:none;max-height:130px;min-width:0}
.tc-send{width:48px;height:48px;flex:0 0 48px;border-radius:50%;border:0;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-size:20px;cursor:pointer}
.tc-replybar{display:flex;gap:10px;align-items:center;background:#0d2d21;border-radius:14px;padding:8px 13px;margin-bottom:8px;font-size:13.5px;color:#cfe0cf}
.tc-emoji{display:none;grid-template-columns:repeat(8,1fr);gap:2px;padding:8px 2px;max-height:220px;overflow:auto}
.tc-emoji.open{display:grid}.tc-emoji button{background:none;border:0;font-size:24px;padding:6px 0;cursor:pointer;border-radius:10px}
.tc-joinbar{padding:12px 14px calc(14px + env(safe-area-inset-bottom));background:#09231a;border-top:1px solid #c9a45c2a;display:flex;gap:10px}
.tc-joinbar .tc-btn{margin:0}
.tc-sheetwrap{position:fixed;inset:0;z-index:120;background:#000b;animation:tcfade .2s;display:flex;align-items:flex-end;justify-content:center}
.tc-sheet{background:linear-gradient(180deg,#103626,#0a271c);border:1px solid #c9a45c55;border-bottom:0;border-radius:24px 24px 0 0;animation:tcsheet .26s cubic-bezier(.2,.9,.3,1.05);width:min(520px,100%);max-height:88dvh;overflow:auto;padding:20px 20px calc(22px + env(safe-area-inset-bottom));color:#f3efe4;direction:ltr;text-align:left}
@keyframes tcfade{from{opacity:0}}@keyframes tcsheet{from{transform:translateY(48px);opacity:.4}}.tc-grab{width:46px;height:5px;border-radius:99px;background:#ffffff33;margin:0 auto 14px}.tc-popico{width:74px;height:74px;margin:2px auto 12px;border-radius:50%;display:grid;place-items:center;font-size:35px;background:radial-gradient(circle at 35% 30%,#1d5c3a,#0d2d21);border:1px solid #c9a45c66;box-shadow:0 14px 34px #0008}.tc-sheet h3{margin:2px 0 8px;color:#f6e7bd;font-size:18px}.tc-sheet p{color:#cfe0cf;line-height:1.8}
.tc-menu{display:flex;flex-direction:column;gap:2px;margin-top:8px}
.tc-menu button{display:flex;gap:12px;align-items:center;background:none;border:0;color:#f3efe4;font:inherit;font-size:16px;padding:13px 10px;border-radius:14px;cursor:pointer;text-align:left}
.tc-menu button:active{background:#ffffff12}.tc-menu button.danger{color:#ff9d9d}
.tc-reactrow{display:flex;gap:6px;justify-content:center;padding:6px 0 2px}
.tc-reactrow button{font-size:27px;background:#ffffff10;border:0;border-radius:50%;width:52px;height:52px;cursor:pointer}
.tc-toast{pointer-events:none;position:fixed;top:calc(14px + env(safe-area-inset-top));left:50%;transform:translate(-50%,-16px);display:flex;gap:11px;align-items:center;z-index:210;background:linear-gradient(160deg,#123d2bee,#0a271cf2);color:#f3efe4;border:1px solid #c9a45c66;padding:13px 18px 13px 13px;border-radius:22px;font-weight:700;box-shadow:0 18px 44px #000c;opacity:0;transition:.25s;max-width:92vw;text-align:center}
.tc-toast.show{opacity:1;transform:translate(-50%,0)}.tc-toast .ico{flex:0 0 34px;width:34px;height:34px;border-radius:50%;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;display:grid;place-items:center;font-weight:900}
.tc-empty{text-align:center;color:#8fa58f;padding:44px 24px;line-height:1.9}
.tc-banner{margin:8px 14px 2px;background:#3d2c10e6;border:1px solid #c9a45c55;border-radius:12px;padding:7px 12px;display:flex;gap:8px;align-items:center;font-size:13px;color:#f0dfae}
.tc-banner button{background:#c9a45c;border:0;border-radius:99px;padding:5px 12px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;flex:0 0 auto}
.tc-prof{flex:1;overflow:auto;padding:20px 18px calc(30px + env(safe-area-inset-bottom))}
.tc-prof .tc-card{margin:0 auto;text-align:left}
.tc-avedit{position:relative;width:96px;height:96px;margin:4px auto 6px;display:block;cursor:pointer}
.tc-avedit .tc-ava{width:96px;height:96px;font-size:34px}
.tc-cam{position:absolute;right:0;bottom:0;width:32px;height:32px;border-radius:50%;background:linear-gradient(145deg,#e3c47c,#b98f3e);display:grid;place-items:center;font-size:16px;border:2.5px solid #0b2b20}
.tc-badge{display:inline-block;background:#c9a45c;color:#122a1e;font-weight:900;font-size:12px;border-radius:99px;padding:3px 11px}
.tc-pin{margin:8px 12px 0;background:#0d2d21;border:1px solid #c9a45c44;border-radius:16px;padding:10px 14px;font-size:13.5px;color:#cfe0cf;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(min-width:760px){.tc-msgs,.tc-list{padding-left:max(12px,calc(50% - 380px));padding-right:max(12px,calc(50% - 380px))}}
/* v58 compact professional chat — same system as app */
.tcapp{background:radial-gradient(680px 360px at 50% -120px,#14532d55,transparent),#071a14;font-size:15px}
.tc-top{gap:8px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px}
.tc-top h1{font-size:17px}.tc-sub{font-size:12px}
.tc-icon{width:36px;height:36px;flex-basis:36px;font-size:17px}
.tc-search{margin:9px 12px 2px;padding:0 13px}
.tc-search input{padding:10px 0;font-size:14.5px}
.tc-list{padding:5px 6px calc(20px + env(safe-area-inset-bottom))}
.tc-sec{font-size:11px;margin:13px 11px 3px}
.tc-row{gap:11px;padding:8px;border-radius:16px}
.tc-row .tc-ava{width:42px;height:42px}
.tc-nm{font-size:15px}.tc-pv{font-size:13px;margin-top:1px}.tc-tm{font-size:11.5px}
.tc-unread{min-width:21px;height:21px;font-size:11.5px}
.tc-mgr{gap:11px;border-radius:18px;padding:11px 12px;margin:8px 4px 2px;width:calc(100% - 8px)}
.tc-mgr .tc-nm{font-size:15.5px}
.tc-pill{padding:8px 13px;font-size:13.5px}
.tc-fab{right:16px;bottom:calc(18px + env(safe-area-inset-bottom));width:52px;height:52px;border-radius:17px;font-size:24px}
.tc-auth{padding:18px 14px}
.tc-card{width:min(330px,100%);border-radius:20px;padding:18px 17px 15px}
.tc-logo{width:46px;height:46px}
.tc-card h1{font-size:17.5px}
.tc-label{margin:11px 2px 4px;font-size:12px}
.tc-field{border-radius:11px;padding:10px 12px;font-size:14.5px}
.tc-btn{border-radius:11px;padding:11.5px;font-size:14.5px;margin-top:13px}
.tc-autherr{border-radius:13px;padding:9px 11px;font-size:13.5px}
.tc-msgs{padding:11px 10px}
.tc-day{font-size:11.5px;padding:3px 12px;margin:10px 0 5px}
.tc-b{max-width:84%;padding:8px 11px 5px;border-radius:16px;font-size:15px;line-height:1.6}
.tc-compose{padding:7px 9px calc(8px + env(safe-area-inset-bottom))}
.tc-input{border-radius:20px;padding:10px 14px;font-size:15px}
.tc-send{width:44px;height:44px;flex-basis:44px;font-size:18px}
.tc-emoji button{font-size:22px}
.tc-joinbar{padding:10px 12px calc(11px + env(safe-area-inset-bottom))}
.tc-sheet{width:min(480px,100%);border-radius:22px 22px 0 0;padding:16px 17px calc(18px + env(safe-area-inset-bottom))}
.tc-grab{margin-bottom:11px}
.tc-popico{width:58px;height:58px;font-size:28px;margin-bottom:9px}
.tc-sheet h3{font-size:16.5px}.tc-sheet p{font-size:14.5px}
.tc-menu button{font-size:15px;padding:11px 9px;border-radius:12px}
.tc-reactrow button{font-size:24px;width:46px;height:46px}
.tc-toast{padding:10px 15px 10px 10px;border-radius:18px;font-size:14px}
.tc-toast .ico{flex-basis:30px;width:30px;height:30px}
.tc-empty{padding:34px 20px;font-size:14.5px}
.tc-banner{margin:7px 12px 2px;border-radius:11px;padding:6px 11px;font-size:12.5px}
.tc-prof{padding:15px 14px calc(24px + env(safe-area-inset-bottom))}
.tc-avedit{width:84px;height:84px}.tc-avedit .tc-ava{width:84px;height:84px;font-size:30px}
.tc-cam{width:29px;height:29px;font-size:14px}
.tc-pin{margin:7px 10px 0;border-radius:13px;padding:8px 12px;font-size:13px}
/* v62 themes: Emerald default, Snow winter, Midnight, Sand — per phone */
.tcapp[data-theme=snow]{background:linear-gradient(180deg,#10263f,#0a1a2e 55%,#0d2138);color:#eef6ff}
.tcapp[data-theme=snow] .tc-top{background:linear-gradient(180deg,#16324f,#10263f);border-bottom-color:#bcd8f555}
.tcapp[data-theme=snow] .tc-msgs{background:radial-gradient(500px 260px at 50% -10%,#7fb2e055,transparent)}
.tcapp[data-theme=snow] .tc-b{background:#16324f;border-color:#bcd8f533}
.tcapp[data-theme=snow] .tc-b.mine{background:#1d5c8a;border-color:#bcd8f555}
.tcapp[data-theme=snow] .tc-compose,.tcapp[data-theme=snow] .tc-joinbar{background:#10263f}
.tcapp[data-theme=snow] .tc-input,.tcapp[data-theme=snow] .tc-search,.tcapp[data-theme=snow] .tc-field{background:#16324f}
.tcapp[data-theme=snow] .tc-sheet{background:linear-gradient(180deg,#1a3a5c,#10263f)}
.tcapp[data-theme=snow] .tc-mgr{background:linear-gradient(145deg,#1a3a5c,#10263f)}
.tcapp[data-theme=midnight]{background:#05070d;color:#e8ecf5}
.tcapp[data-theme=midnight] .tc-top{background:#0a0e18;border-bottom-color:#ffffff22}
.tcapp[data-theme=midnight] .tc-b{background:#121826;border-color:#ffffff1c}
.tcapp[data-theme=midnight] .tc-b.mine{background:#1d2b4d;border-color:#7fb2e044}
.tcapp[data-theme=midnight] .tc-compose,.tcapp[data-theme=midnight] .tc-joinbar{background:#0a0e18}
.tcapp[data-theme=midnight] .tc-input,.tcapp[data-theme=midnight] .tc-search,.tcapp[data-theme=midnight] .tc-field{background:#121826}
.tcapp[data-theme=midnight] .tc-sheet{background:linear-gradient(180deg,#141b2c,#0a0e18)}
.tcapp[data-theme=midnight] .tc-mgr{background:linear-gradient(145deg,#141b2c,#0a0e18)}
.tcapp[data-theme=sand]{background:linear-gradient(180deg,#2b2118,#1e1710);color:#f5ecdd}
.tcapp[data-theme=sand] .tc-top{background:linear-gradient(180deg,#3a2d1e,#2b2118)}
.tcapp[data-theme=sand] .tc-b{background:#3a2d1e;border-color:#e3c47c2e}
.tcapp[data-theme=sand] .tc-b.mine{background:#5c4423;border-color:#e3c47c55}
.tcapp[data-theme=sand] .tc-compose,.tcapp[data-theme=sand] .tc-joinbar{background:#2b2118}
.tcapp[data-theme=sand] .tc-input,.tcapp[data-theme=sand] .tc-search,.tcapp[data-theme=sand] .tc-field{background:#3a2d1e}
.tcapp[data-theme=sand] .tc-sheet{background:linear-gradient(180deg,#45351f,#2b2118)}
.tcapp[data-theme=sand] .tc-mgr{background:linear-gradient(145deg,#45351f,#2b2118)}
.tc-snow{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.tc-snow i{position:absolute;top:-12px;color:#fff;opacity:.75;animation:tcsnow linear infinite}
@keyframes tcsnow{to{transform:translateY(105dvh) translateX(24px)}}
.tc-msgs{position:relative}.tc-msgs>*{position:relative;z-index:1}
/* swipe reply */
.tc-bwrap{display:flex;width:100%;position:relative;align-items:center}
.tc-bwrap.mine{justify-content:flex-end}
.tc-swipeico{position:absolute;left:6px;opacity:0;font-size:19px;transition:opacity .15s}
.tc-bwrap.mine .tc-swipeico{left:auto;right:6px}
.tc-b{touch-action:pan-y}
.tc-b.flash{outline:2px solid #e3c47c;transition:outline .3s}
.tc-quote{cursor:pointer}
/* emoji sections */
.tc-emoji.open{display:block}
.tc-emojisec{font-size:11.5px;color:#8fa58f;font-weight:800;margin:7px 4px 2px;letter-spacing:.04em}
.tc-emojigrid{display:grid;grid-template-columns:repeat(8,1fr);gap:2px}
.tc-emojigrid button{position:relative}
.tc-emojigrid button.fav::after{content:'♥';position:absolute;top:-2px;right:2px;font-size:9px;color:#ff8fa3}
/* call overlay */
.tc-call{position:fixed;inset:0;z-index:300;background:radial-gradient(600px 400px at 50% 0%,#14532d88,transparent),#04120d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#f3efe4;text-align:center;padding:24px}
.tc-call .nm{font-size:26px;font-weight:900;color:#f6e7bd}
.tc-call .st{color:#a9bfa9;font-size:15px}
.tc-callbtns{display:flex;gap:22px;margin-top:26px}
.tc-callbtn{width:66px;height:66px;border-radius:50%;border:0;font-size:27px;cursor:pointer;display:grid;place-items:center}
.tc-callbtn.end{background:#c0392b;color:#fff;transform:rotate(135deg)}
.tc-callbtn.mute{background:#ffffff22;color:#fff}
.tc-themes{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}
.tc-theme{border:1px solid #ffffff2a;border-radius:14px;padding:11px 4px;background:none;color:inherit;font:inherit;font-size:12.5px;cursor:pointer}
.tc-theme.on{border-color:#e3c47c;background:#c9a45c26}
/* v79 Islamic gifts — LIGHT: static cards in thread/picker/shelf (no
   infinite animation, no filter, no blur); transform/opacity motion only
   on the one big preview card; offscreen cards skip rendering. */
.tc-b.giftb{background:none;border:0;padding:2px;max-width:88%}
.tc-gift{position:relative;width:218px;max-width:72vw;border-radius:24px;overflow:hidden;border:1.5px solid var(--hue);background:#071a14;box-shadow:0 10px 26px #0009;content-visibility:auto;contain-intrinsic-size:218px 290px}
.tc-gift.rare4{border-width:2px}
.tc-giftart{line-height:0}
.tc-giftart svg{width:100%;height:auto;display:block}
.tc-giftshine{display:none}
.tc-giftbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 13px;background:linear-gradient(180deg,#0d2d21,#071a14)}
.tc-giftname{font-weight:900;color:#f6e7bd;font-size:15px}
.tc-giftrare{font-size:11.5px;font-weight:900;color:#122a1e;background:linear-gradient(145deg,#fff0c0,var(--hue));border-radius:99px;padding:3px 10px;white-space:nowrap}
.tc-giftline{padding:0 13px 10px;background:#071a14;color:#a9bfa9;font-size:12.5px;text-align:center}
.tc-giftgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
.tc-giftpick{background:none;border:0;padding:0;cursor:pointer;font:inherit}
.tc-giftmini{display:flex;flex-direction:column;align-items:center;gap:3px;padding:14px 6px 10px;border-radius:16px;border:1.5px solid var(--hue);background:radial-gradient(120px 90px at 50% 0%,#1d5c3a,#071a14)}
.tc-giftmini-em{font-size:40px;line-height:1.15}
.tc-giftmini-nm{font-weight:900;color:#f6e7bd;font-size:13px}
.tc-giftmini-rare{font-size:10.5px;font-weight:900;color:#122a1e;background:linear-gradient(145deg,#fff0c0,var(--hue));border-radius:99px;padding:2px 8px}
.tc-giftbig{display:flex;justify-content:center;margin:10px 0}
.tc-giftbig .tc-gift{width:min(300px,80vw);content-visibility:visible}
.tc-giftbig .tc-giftart{animation:tcgiftfloat 3.6s ease-in-out infinite}
@keyframes tcgiftfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.tc-giftbig .tc-giftshine{display:block;position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 32%,#ffffff2e 48%,transparent 62%);transform:translateX(-130%);animation:tcgiftshine 3.8s ease-in-out infinite}
@keyframes tcgiftshine{0%,55%{transform:translateX(-130%);opacity:0}70%{opacity:1}85%,100%{transform:translateX(130%);opacity:0}}
.tc-shelf{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:6px}
.tc-shelfitem .tc-gift{width:100%;max-width:none;border-radius:15px;contain-intrinsic-size:120px 160px}
.tc-shelfitem .tc-giftbar{padding:5px 7px}.tc-shelfitem .tc-giftname{font-size:11.5px}
.tc-shelfitem .tc-giftrare{display:none}
.tc-newpill{position:absolute;left:50%;transform:translateX(-50%);bottom:14px;z-index:6;border:0;border-radius:99px;padding:9px 18px;font:inherit;font-weight:900;font-size:14px;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;box-shadow:0 10px 26px #000a;cursor:pointer}
.tc-threadwrap{position:relative;flex:1;display:flex;flex-direction:column;min-height:0}.tc-threadwrap .tc-msgs{min-height:0}
@media(prefers-reduced-motion:reduce){.tc-giftbig .tc-giftart,.tc-giftbig .tc-giftshine{animation:none}}
/* v80 professional message menu: compact sheet, reaction pill, grouped
   Dari rows with clean SVG icons (no emoji icons, no mixed labels).
   Dim backdrop only — no backdrop blur (v79 lightness lesson). */
.tc-sheetwrap{background:rgba(0,0,0,.55)}
.tc-sheet{width:min(430px,100%);border-radius:20px 20px 0 0;padding:10px 12px calc(12px + env(safe-area-inset-bottom))}
.tc-grab{width:38px;height:4px;margin:0 auto 10px}
.tc-msgmenu{direction:rtl;text-align:right}
.tc-reactrow{display:flex;gap:2px;justify-content:space-between;background:#ffffff0d;border:1px solid #ffffff14;border-radius:99px;padding:4px;margin:0 2px 2px}
.tc-reactrow button{flex:1;max-width:52px;height:40px;font-size:21px;background:none;border:0;border-radius:99px;cursor:pointer;padding:0;line-height:1}
.tc-reactrow button:active{background:#ffffff1c;transform:scale(1.12)}
.tc-reactrow button.on{background:#c9a45c33;box-shadow:inset 0 0 0 1.5px #c9a45c}
.tc-mgroup{background:#ffffff08;border:1px solid #ffffff10;border-radius:16px;overflow:hidden;margin-top:8px}
.tc-mgroup button{width:100%;min-height:48px;display:flex;align-items:center;gap:12px;background:none;border:0;color:#f3efe4;font:inherit;font-size:15.5px;padding:0 14px;cursor:pointer;text-align:right}
.tc-mgroup button+button{border-top:1px solid #ffffff0f}
.tc-mgroup button:active{background:#ffffff12}
.tc-mgroup button.danger{color:#ff8f8f}
.tc-mico{flex:0 0 22px;width:22px;height:22px;display:grid;place-items:center;opacity:.85}
.tc-mico svg{width:21px;height:21px;display:block}
.tc-mgroup button.danger .tc-mico{opacity:1}
@media(max-width:340px){.tc-reactrow button{font-size:19px;height:38px}.tc-mgroup button{font-size:15px;padding:0 12px}}
`;
  document.head.appendChild(st);
}

/* ---------- navigation (own stack + physical back) ---------- */
function currentView() { return S.stack[S.stack.length - 1] || { name: 'list' }; }
function navTo(view, replace) {
  if (replace) S.stack = [view];
  else { S.stack.push(view); try { history.pushState({ tc: S.stack.length }, ''); } catch (e) {} }
  render();
}
function goBack() { try { history.back(); } catch (e) { handlePop(); } }
function handlePop() {
  if (S.suppressPop > 0) { S.suppressPop--; return; }
  if (!S.root) return;
  if (S.sheetOpen) { closeSheetDom(); return; }
  if (S.stack.length > 1) { S.stack.pop(); render(); return; }
  closeChat();
}
addEventListener('popstate', handlePop);
function closeChat() {
  stopTimers(); stopRec(true); stopStream();
  if (S.root) S.root.remove();
  S.root = null; S.stack = []; S.sheetOpen = false;
  try { window.__tqChatPending = false; } catch (e) {}
}
function stopTimers() {
  if (S.pollT) clearInterval(S.pollT); if (S.heartT) clearInterval(S.heartT);
  S.pollT = S.heartT = null;
}
let pollTickN = 0;
function startTimers() {
  stopTimers();
  // v62 real-time: SSE stream pushes instantly; polling is only the
  // fallback (thread 1.5s, list ~4.5s) + a slow safety net while live.
  S.pollT = setInterval(() => {
    pollTickN++;
    const v = currentView().name;
    if (S.streamLive && pollTickN % 10 !== 0) return;
    if ((v === 'list' || v === 'inbox' || v === 'profile') && pollTickN % 3 !== 0) return;
    tick();
  }, 1500);
  S.heartT = setInterval(() => { if (S.me && !document.hidden) api('heartbeat').catch(() => {}); flushOutbox(); }, 20000);
  ensureStream();
}
async function tick() {
  if (!S.root || !S.me || document.hidden || S.tickBusy) return;
  S.tickBusy = true;
  const v = currentView().name;
  try {
    if (v === 'list') { await loadHome(false); }
    else if (v === 'thread') await loadThread(false);
    else if (v === 'channel') await loadChannel(false);
    else if (v === 'inbox') await loadInbox(false);
  } catch (e) { /* next tick retries */ }
  S.tickBusy = false;
}
/* ---- v62 real-time stream (SSE over fetch, auth header) ---- */
function streamScope() {
  const v = currentView().name, t = S.thread;
  if (v === 'thread' && t) {
    if (t.kind === 'group') return { kind: 'group', group_id: t.groupId, after: t.after || 0, since: t.since };
    if (t.threadId) return { kind: t.kind, thread_id: t.threadId, after: t.after || 0, since: t.since };
    return null;
  }
  if (v === 'channel') return { kind: 'channel', after: S.chAfter || 0, since: S.chSince };
  if (v === 'list' || v === 'inbox') return { kind: 'list' };
  return null;
}
function stopStream() {
  if (S.streamCtl) { try { S.streamCtl.abort(); } catch (e) {} }
  S.streamCtl = null; S.streamLive = false; S.streamScope = '';
}
function ensureStream() {
  if (!S.root || !S.me || document.hidden) return;
  const scope = streamScope();
  if (!scope) { stopStream(); return; }
  const key = S.epoch + ':' + S.me.id + ':' + scope.kind + ':' + (scope.thread_id || scope.group_id || '');
  if (S.streamCtl && S.streamScope === key) return;
  stopStream(); S.streamScope = key;
  runStream(scope, key, S.epoch);
}
async function runStream(scope, key, epoch) {
  const ctl = ('AbortController' in window) ? new AbortController() : null;
  S.streamCtl = ctl;
  try {
    const r = await fetch('api/stream', { method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.token },
      body: JSON.stringify(scope), signal: ctl ? ctl.signal : undefined });
    if (!r.ok || !r.body) throw new Error('stream' + r.status);
    S.streamLive = true; S.streamFails = 0;
    const reader = r.body.getReader(), dec = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (block.match(/^event: (.+)$/m) || [])[1];
        const dm = block.match(/^data: (.+)$/m);
        if (ev === 'change' && dm) { try { onStreamChange(JSON.parse(dm[1]), epoch, key); } catch (e) {} }
      }
    }
  } catch (e) {
    if (ctl && ctl.signal.aborted) return;
    S.streamFails++;
  }
  if (S.streamScope !== key) return;
  S.streamLive = false; S.streamCtl = null;
  // reconnect fast when healthy, back off on weak net (polling covers)
  const wait = S.streamFails > 2 ? 8000 : 350;
  setTimeout(() => { if (S.streamScope === key) { S.streamScope = ''; ensureStream(); } }, wait);
}
function onStreamChange(j, epoch, key) {
  if (epoch !== S.epoch || key !== S.streamScope || !S.me) return; // old account / old thread: drop
  if (j.incoming_call) maybeIncoming(j.incoming_call);
  const v = currentView().name;
  if (v === 'thread' && S.thread && (j.messages || j.changes || j.seen)) {
    if (j.scope_kind && j.scope_kind !== S.thread.kind) return;
    if (j.thread_id && S.thread.threadId && +j.thread_id !== +S.thread.threadId) return;
    if (j.group_id && S.thread.groupId && +j.group_id !== +S.thread.groupId) return;
    applyThreadPayload(j, false);
  }
  else if (v === 'channel') loadChannel(false).catch(() => {});
  else if (v === 'list' || v === 'inbox') { loadHome(false).catch(() => {}); if (v === 'inbox') loadInbox(false).catch(() => {}); }
}
document.addEventListener('visibilitychange', () => {
  if (!S.root) return;
  if (document.hidden) stopStream();
  else { if (S.me) api('heartbeat').catch(() => {}); tick(); ensureStream(); flushOutbox(); }
});
addEventListener('online', () => { if (S.root && S.me) { api('heartbeat').catch(() => {}); tick(); ensureStream(); flushOutbox(); } });

/* ---------- sheet / popup ---------- */
function sheet(html) {
  closeSheetDom();
  const w = document.createElement('div');
  w.className = 'tc-sheetwrap'; w.id = 'tcSheetWrap';
  w.innerHTML = `<div class="tc-sheet" role="dialog" aria-modal="true"><div class="tc-grab"></div>${html}</div>`;
  w.addEventListener('click', e => { if (e.target === w) closeSheet(); });
  S.root.appendChild(w); S.sheetOpen = true;
  try { history.pushState({ tcSheet: 1 }, ''); } catch (e) {}
}
function closeSheetDom() {
  const w = $('tcSheetWrap'); if (w) w.remove();
  S.sheetOpen = false;
}
function closeSheet() {
  if (!S.sheetOpen) return;
  if (S._mgrGate) { S._mgrGate = false; S.pendingManager = false; }
  closeSheetDom();
  S.suppressPop++; try { history.back(); } catch (e) { S.suppressPop--; }
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.sheetOpen) closeSheet();
});
function confirmSheet(title, msg, okLabel, danger, onOk) {
  S._confirmCb = onOk;
  sheet(`<div style="text-align:center"><div class="tc-popico">${danger ? '⚠️' : '🌙'}</div>
    <h3 dir="auto">${esc(title)}</h3><p dir="auto">${esc(msg)}</p>
    <button class="tc-btn ${danger ? 'danger' : ''}" data-act="confirm-ok">${esc(okLabel)}</button>
    <button class="tc-btn ghost" data-act="sheet-close">لغو · Cancel</button></div>`);
}

/* ---------- auth ---------- */
function renderAuth() {
  const reg = S.authMode === 'register';
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back" aria-label="Back">←</button>
    <div class="tc-grow"><h1>Chat · گفتگو</h1><div class="tc-sub">دارالحفاظ تفهیم القرآن</div></div></div>
  <div class="tc-auth"><div class="tc-card">
    <img class="tc-logo" src="assets/logo.png" alt="">
    <h1>دارالحفاظ تفهیم القرآن</h1>
    <div class="tc-sub2">${S.pendingManager ? '🕌 برای پیام به مدیر مدرسه، اول حساب بسازید' : reg ? 'حساب تازه بسازید · Create account' : 'ورود · Sign in'}</div>
    ${reg ? `<label class="tc-label" for="tcName">نام شما · Your name</label>
    <input class="tc-field" id="tcName" placeholder="مثال: گل" autocomplete="off" dir="auto">` : ''}
    <label class="tc-label" for="tcUser">${reg ? 'نام کاربری · @username' : 'نام کاربری · @username'}</label>
    <input class="tc-field" id="tcUser" placeholder="@flower123" autocomplete="off" autocapitalize="none" spellcheck="false" dir="ltr">
    ${reg ? '<div class="tc-hint" id="tcUserHint">مثال: @flower123 — فقط حرف انگلیسی، عدد و _ (ایمیل نیست)</div>' : ''}
    <label class="tc-label" for="tcPass">رمز عبور · Password${reg ? ' — حد اقل ۸ حرف' : ''}</label>
    <div class="tc-passwrap"><input class="tc-field" id="tcPass" type="password" placeholder="••••••••" autocomplete="${reg ? 'new-password' : 'current-password'}"><button type="button" class="tc-eye" data-act="auth-eye" aria-label="Show password">👁️</button></div>
    <div class="tc-autherr" id="tcAuthErr" role="alert"></div>
    <button class="tc-btn" id="tcAuthGo" data-act="auth-go">${reg ? 'ساختن حساب من ✓' : 'ورود ✓'}</button>
    <div class="tc-switch">${reg ? 'حساب دارید؟ <button data-act="auth-mode" data-mode="login">ورود · Sign in</button>'
      : 'حساب تازه؟ <button data-act="auth-mode" data-mode="register">حساب بسازید · Create account</button>'}</div>
  </div></div>`;
}
let userCheckT = null;
function onUsernameInput(v) {
  const hint = $('tcUserHint'); if (!hint) return;
  clearTimeout(userCheckT);
  v = String(v || '').trim();
  if (v.includes('@') && v.includes('.')) {
    const sug = v.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');
    hint.className = 'tc-hint bad';
    hint.innerHTML = `این ایمیل است — نام کاربری ایمیل نیست.${sug ? ` <button class="tc-chip" data-act="use-username" data-u="${esc(sug)}">@${esc(sug)} ✓ استفاده کن</button>` : ''}`;
    return;
  }
  const u = v.replace(/^@/, '').toLowerCase();
  if (!u) { hint.className = 'tc-hint'; hint.textContent = 'مثال: @flower123 — فقط حرف انگلیسی، عدد و _ (ایمیل نیست)'; return; }
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(u)) {
    hint.className = 'tc-hint bad';
    hint.textContent = 'نام کاربری با حرف انگلیسی شروع شود، ۳ تا ۲۰ حرف، فقط عدد و _';
    return;
  }
  hint.className = 'tc-hint'; hint.textContent = 'بررسی می‌شود…';
  userCheckT = setTimeout(async () => {
    try {
      const j = await api('check_username', { username: u }, 4000);
      if (!$('tcUserHint')) return;
      if (j.ok) { hint.className = 'tc-hint ok'; hint.textContent = '✓ آزاد است — مال شما می‌شود'; }
      else {
        hint.className = 'tc-hint bad';
        hint.innerHTML = esc(ERR[j.reason] || 'این نام کاربری گرفته شده است') +
          (j.suggestions || []).map(s => ` <button class="tc-chip" data-act="use-username" data-u="${esc(s)}">@${esc(s)}</button>`).join('');
      }
    } catch (e) { hint.className = 'tc-hint'; hint.textContent = ''; }
  }, 400);
}
/* v57 auth road: weak net must not say «انترنت نیست» on first try.
   Network/timeout/5xx auto-retry 3x (2/5/10s), 30s timeout each.
   Wrong password (401) NEVER retries — shown at once, clearly.
   Register whose response was lost: retry meets username-exists, so we
   quietly sign in with the same password instead of scaring the user. */
async function authApi(reg, payload, onRetry) {
  const delays = (window.__tcRetryDelays || [2000, 5000, 10000]);
  let hadNetFail = false, last;
  for (let i = 0; i <= delays.length; i++) {
    try { return await api(reg ? 'register' : 'login', payload, 30000); }
    catch (e) {
      last = e;
      if (reg && e.message === 'username-exists' && hadNetFail) {
        try { return await api('login', { identifier: payload.username, password: payload.password }, 30000); }
        catch (e2) { throw e; }
      }
      const retryable = !e.status || e.status >= 500;
      if (!retryable || i === delays.length) throw e;
      hadNetFail = true;
      if (onRetry) onRetry(i + 2);
      await sleep(delays[i]);
    }
  }
  throw last;
}
let authBusy=false;
async function doAuth() {
  if (authBusy) return;
  const reg = S.authMode === 'register';
  const err = $('tcAuthErr'), btn = $('tcAuthGo');
  const userEl=$('tcUser'), passEl=$('tcPass'), nameEl=$('tcName');
  if (!userEl || !passEl) { toast('صفحه را تازه کنید و دوباره کوشش کنید'); return; }
  const rawUser=(userEl.value||'').trim();
  const username = rawUser.replace(/^@/, '').replace(/\s+/g,'').toLowerCase();
  const password = passEl.value || '';
  const name = reg && nameEl ? (nameEl.value || '').trim() : '';
  const fail = (m, el) => { if (err) { err.textContent='⚠️ '+m; err.classList.add('show'); } toast(m); if(el){try{el.focus();el.scrollIntoView({block:'center'});}catch(e){}} };
  if (err) { err.textContent=''; err.classList.remove('show'); }
  if (reg && !name) return fail('نام خود را بنویسید', nameEl);
  const isEmail = username.includes('@');
  if (reg && isEmail) return fail('نام کاربری ایمیل نیست — مثال: @flower123', userEl);
  if (!isEmail && !/^[a-z][a-z0-9_]{2,19}$/.test(username)) return fail(ERR['bad-username'], userEl);
  if (!password) return fail('رمز عبور را بنویسید', passEl);
  if (reg && password.length < 8) return fail(ERR['bad-pass']+' (حالا '+password.length+' حرف است)', passEl);
  authBusy=true;
  if(btn){btn.disabled=true;btn.textContent='⏳ در حال '+(reg?'ساختن حساب':'ورود')+'… کمی صبر';}
  toast(reg?'در حال ساختن حساب…':'در حال ورود…');
  try {
    const j = await authApi(reg, reg ? { name, username, password } : { identifier: username, password },
      n => { const b = $('tcAuthGo'); if (b) b.textContent = '⏳ انترنت ضعیف است — دوباره کوشش می‌شود… (' + n + ')'; });
    if (!j || !j.token || !j.user) throw new Error('server');
    if (storedUid() && storedUid() !== +j.user.id) wipeAccountCaches();
    resetAccountState();
    setToken(j.token); S.me = j.user; setStoredUid(j.user.id);
    try { dispatchEvent(new Event('tq-auth')); } catch (e) {}
    toast('خوش آمدید، ' + S.me.name + ' 🌙');
    startTimers();
    await loadHome(true);
    if (S.pendingManager) { S.pendingManager = false; openManager(true); }
  } catch (e) {
    let m = errText(e);
    if (e.message === 'username-exists' && e.j && e.j.suggestions && e.j.suggestions.length)
      m += ' — این‌ها آزاد است: ' + e.j.suggestions.map(x => '@' + x).join('، ');
    if (e.message === 'wrong') m = 'نام کاربری یا رمز عبور اشتباه است — 👁️ را بزنید و رمز را ببینید';
    if (!e.status) m = 'انترنت به سرور نرسید — سه بار کوشش شد. اتصال را بررسی کنید و دوباره بزنید';
    fail(m, passEl);
  } finally {
    authBusy=false;
    const b=$('tcAuthGo'); if(b){b.disabled=false;b.textContent=reg?'ساختن حساب من ✓':'ورود ✓';}
  }
}
/* Sign out: UI changes INSTANTLY, server told after. Never waits. */
function signOut() {
  const old = S.token;
  setToken(''); setStoredUid(0); wipeAccountCaches();
  resetAccountState();
  endVoiceCall(true);
  closeSheetDom(); stopTimers(); stopRec(true);
  S.authMode = 'register';
  navTo({ name: 'auth' }, true);
  toast('خارج شدید ✓ حالا حساب تازه بسازید');
  try { dispatchEvent(new Event('tq-auth')); } catch (e) {}
  if (old) fetch('api/group', { method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + old },
    body: JSON.stringify({ action: 'logout' }) }).catch(() => {});
}

/* ---------- home / chat list ---------- */
let homeLoading = null;
function loadHome(first) {
  const epoch = S.epoch;
  if (homeLoading && homeLoading.epoch === epoch) return homeLoading.p; // one flight per account
  const p = (async () => {
    // cached list first: instant screen on weak net — ONLY this account's
    if (first && !S.home) {
      const c = cacheGet('tq-home');
      if (c && c.home && c.home.user && +c.uid === storedUid() && storedUid()) {
        S.home = c.home; S.me = c.home.user; navTo({ name: 'list' }, true);
      } else if (c) { try { localStorage.removeItem('tq-home'); } catch (e) {} }
    }
    try {
      const j = await apiRetry('home');
      if (epoch !== S.epoch) return; // account switched mid-flight: drop
      S.home = j; S.me = j.user; S.homeError = null; // success ALWAYS clears banner
      setStoredUid(j.user.id);
      if (j.incoming_call) maybeIncoming(j.incoming_call);
      cacheSet('tq-home', { at: Date.now(), uid: +j.user.id, home: j });
      flushOutbox();
      // v57: fresh sign-in lands on list — first load navigates from auth too
      if (first || (currentView().name === 'list' && !$('tcListBody'))) navTo({ name: 'list' }, true);
      else if (currentView().name === 'list') renderListBody();
    } catch (e) {
      if (epoch !== S.epoch) return;
      if (e.status === 401) { signOutSilent(); return; }
      // only after 2/5/10s retries: one slim banner, cached list stays usable
      S.homeError = S.home ? 'انترنت ضعیف است — لیست ذخیره‌شده است' : 'انترنت نیست — دوباره کوشش کنید';
      toastOnce('net-home', S.homeError, '⚠️');
      if (first || (currentView().name === 'list' && !$('tcListBody'))) navTo({ name: 'list' }, true);
      else if (currentView().name === 'list') renderListBody();
    }
  })();
  homeLoading = { epoch, p };
  p.finally(() => { if (homeLoading && homeLoading.p === p) homeLoading = null; });
  return p;
}
function signOutSilent() {
  setToken(''); setStoredUid(0); wipeAccountCaches();
  resetAccountState(); endVoiceCall(true);
  stopTimers(); S.authMode = 'login';
  navTo({ name: 'auth' }, true);
  if (S.pendingManager) managerNeedsAccount(); else toast(ERR.login);
}
function roleBadge() {
  const r = S.home && S.home.owner && S.home.owner.role;
  if (r === 'manager') return ' <span class="tc-badge">🕌 مدیر مدرسه</span>';
  if (r === 'admin') return ' <span class="tc-badge">⭐ ادمین</span>';
  return '';
}
function listBodyHtml() {
  const h = S.home || { groups: [], directs: [], owner: {}, channel: null };
  const o = h.owner || {}, ch = h.channel;
  let html = '';
  if (S.homeError) html += `<div class="tc-banner"><span class="tc-grow" dir="auto">⚠️ ${esc(S.homeError)}</span><button data-act="retry-home">دوباره کوشش</button></div>`;
  if (S.searchQ) {
    html += `<div class="tc-sec">PEOPLE · مردم</div>`;
    if (S.searchState === 'loading' && !S.searchUsers.length)
      html += `<div class="tc-empty">⏳ در حال جستجو…</div>`;
    else if (S.searchState === 'error' && !S.searchUsers.length)
      html += `<div class="tc-empty">⚠️ انترنت ضعیف است — جستجو نشد.<br><button class="tc-btn" style="max-width:220px;margin:12px auto 0" data-act="retry-search">دوباره کوشش</button></div>`;
    else if (!S.searchUsers.length) html += `<div class="tc-empty">کسی پیدا نشد.<br>نام کاربری را درست بنویسید، مثال @flower123</div>`;
    html += S.searchUsers.map(u => `
      <button class="tc-row" data-act="open-user" data-id="${u.id}">
        ${avatar(u.name, u.avatar, 46, isOnline(u))}
        <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(u.name)}</span>${u.is_owner ? '<span class="tc-badge">مدیر مدرسه</span>' : ''}</span>
        <span class="tc-pv" dir="auto">@${esc(u.username || '')}${u.bio ? ' · ' + esc(u.bio) : ''}</span></span>
      </button>`).join('');
    return html;
  }
  // مدیر مدرسه card — one line, always
  if (o.is_owner) {
    html += `<button class="tc-mgr" data-act="open-inbox">
      <span class="tc-avw" style="--s:52px"><span class="tc-ava tc-ini" style="background:linear-gradient(145deg,#14532d,#0a271c)">🕌</span></span>
      <span class="tc-grow"><span class="tc-nm">📥 صندوق مدیر مدرسه</span>
      <span class="tc-pv" dir="auto">${esc(MGR)} — پیام‌های خصوصی مردم</span></span>
      ${o.unread ? `<span class="tc-unread">${o.unread}</span>` : ''}</button>`;
  } else {
    html += `<button class="tc-mgr" data-act="open-manager">
      <span class="tc-avw" style="--s:52px"><span class="tc-ava tc-ini" style="background:linear-gradient(145deg,#14532d,#0a271c)">🕌</span></span>
      <span class="tc-grow"><span class="tc-nm">پیام به مدیر مدرسه</span>
      <span class="tc-pv" dir="auto">${esc(MGR)} — فقط او پیام شما را می‌خواند 🔒</span></span>
      ${o.unread ? `<span class="tc-unread">${o.unread}</span>` : '<span class="tc-pill">پیام بفرستید ←</span>'}</button>`;
  }
  // Channel row — always
  if (ch) {
    html += `<div class="tc-sec">CHANNEL · کانال</div>
    <button class="tc-row" data-act="open-channel">
      ${ch.photo ? avatar(ch.name, ch.photo, 52) : '<span class="tc-avw" style="--s:52px"><span class="tc-ava tc-ini" style="background:linear-gradient(145deg,#b98f3e,#7a5c1e)">📣</span></span>'}
      <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(ch.name)}</span></span>
      <span class="tc-pv" dir="auto">${esc(ch.last_body || ch.bio || '')}</span>
      <span class="tc-pv">${ch.subscribers} subscribers${ch.joined ? ' · Joined ✓' : ' · Tap to join'}${ch.can_post ? ' · You can post 📣' : ''}</span></span>
      <span class="tc-tm">${ch.last_at ? clock(ch.last_at) : ''}${ch.unread ? `<br><span class="tc-unread">${ch.unread}</span>` : ''}</span>
    </button>`;
  }
  // Private chats
  html += `<div class="tc-sec">PRIVATE · گفتگوی خصوصی</div>`;
  if (!(h.directs || []).length)
    html += `<div class="tc-empty">🌙<br>هنوز گفتگوی خصوصی نیست.<br>بالا نام کاربری دوست‌تان را جستجو کنید، مثال @flower123</div>`;
  html += (h.directs || []).map(t => `
    <button class="tc-row" data-act="open-p2p" data-id="${t.other_id}" data-thread="${t.id}">
      ${avatar(t.other.name, t.other.avatar, 52, isOnline(t.other))}
      <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(t.other.name)}</span></span>
      <span class="tc-pv" dir="auto">${esc(preview(t.last_kind, t.last_body, +t.last_sender === +S.me.id ? 'You' : ''))}</span></span>
      <span class="tc-tm">${t.last_at ? clock(t.last_at) : ''}${t.unread ? `<br><span class="tc-unread">${t.unread}</span>` : ''}</span>
    </button>`).join('');
  // Groups (secondary)
  html += `<div class="tc-sec">GROUPS · گروه‌ها</div>`;
  if (!(h.groups || []).length)
    html += `<div class="tc-empty">گروهی نیست — دکمهٔ + پایین برای ساختن گروه یا پیوستن با کد دعوت</div>`;
  html += (h.groups || []).map(g => `
    <button class="tc-row" data-act="open-group" data-id="${g.id}">
      ${avatar(g.name, g.photo, 52)}
      <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(g.name)}</span></span>
      <span class="tc-pv" dir="auto">${esc(preview(g.last_kind, g.last_body, g.last_sender))}</span></span>
      <span class="tc-tm">${g.last_at ? clock(g.last_at) : ''}${g.unread ? `<br><span class="tc-unread">${g.unread}</span>` : ''}</span>
    </button>`).join('');
  return html;
}
function renderList() {
  const me = S.me || {};
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back" aria-label="Back">←</button>
    <div class="tc-grow"><h1>Chats · گفتگو</h1>
    <div class="tc-sub" dir="auto">${esc(me.name || '')}${me.username ? ' · @' + esc(me.username) : ''} · online · نسخه ۸۰${roleBadge()}</div></div>
    <button class="tc-icon" data-act="themes" aria-label="Themes" style="width:auto;padding:0 12px;border-radius:99px;font-size:13px;font-weight:800">🎨 تم</button>
    <button class="tc-icon" data-act="open-profile" aria-label="Profile">${me.avatar ? `<img class="tc-ava" style="--s:34px;width:34px;height:34px" src="${esc(me.avatar)}" alt="">` : '👤'}</button>
</div>
  <div class="tc-search">🔍<input id="tcSearch" placeholder="Search @username or name — جستجو" value="${esc(S.searchQ)}" autocomplete="off" autocapitalize="none" spellcheck="false"></div>
  <div class="tc-list" id="tcListBody">${listBodyHtml()}</div>
  <button class="tc-fab" data-act="new-menu" aria-label="New">+</button>`;
  S.listSig = listBodyHtml();
}
function renderListBody() {
  const el = $('tcListBody'); if (!el) return;
  const html = listBodyHtml();
  if (html === S.listSig) return;
  S.listSig = html; el.innerHTML = html;
}
let searchT = null, searchSeq = 0;
function onSearchInput(v) {
  S.searchQ = v.trim();
  clearTimeout(searchT);
  if (!S.searchQ) { S.searchUsers = []; S.searchState = ''; searchSeq++; renderListBody(); return; }
  // cached people for this exact query show instantly, refresh behind
  const key = S.searchQ.replace(/^@/, '').toLowerCase();
  const cached = ((cacheGet('tq-people') || {}).uid === (S.me && +S.me.id) ? (cacheGet('tq-people') || {})[key] : null);
  S.searchUsers = Array.isArray(cached) ? cached : [];
  S.searchState = 'loading';
  renderListBody();
  searchT = setTimeout(() => runSearch(key), 350);
}
async function runSearch(key) {
  const seq = ++searchSeq, epoch = S.epoch;
  try {
    const j = await apiRetry('search_users', { q: key });
    if (seq !== searchSeq || epoch !== S.epoch) return; // newer typing / account won
    S.searchUsers = j.users || []; S.searchState = 'done';
    const all = (cacheGet('tq-people') || {}).uid === +S.me.id ? cacheGet('tq-people') : { uid: +S.me.id };
    all[key] = S.searchUsers;
    const keys = Object.keys(all); if (keys.length > 12) delete all[keys[0]];
    cacheSet('tq-people', all);
  } catch (e) {
    if (seq !== searchSeq || epoch !== S.epoch) return;
    if (e.status === 401) { signOutSilent(); return; }
    S.searchState = 'error'; // honest: NOT "nobody found"
    if (!S.searchUsers.length) toastOnce('net-search', 'انترنت ضعیف است — جستجو دوباره کوشش می‌شود', '⚠️');
  }
  if (currentView().name === 'list') { S.listSig = ''; renderListBody(); }
}

/* ---------- generic thread: p2p | dm (manager) | group ---------- */
function openThread(t) {
  S.thread = { messages: [], seenOther: 0, typing: false, members: [], role: 'member', after: 0, since: null, ...t };
  if (t.other && !t.title) S.thread.title = t.other.name;
  if (t.group && !t.title) S.thread.title = t.group.name;
  // instant paint from phone cache, fresh data replaces behind it
  const cached = cacheGet('tc-thread-' + (S.me ? S.me.id : 0) + '-' + threadKey());
  if (cached && +cached.uid === +(S.me && S.me.id) && Array.isArray(cached.messages) && cached.messages.length) {
    S.thread.messages = cached.messages;
    if (!S.thread.other && cached.other) S.thread.other = cached.other;
    if (!S.thread.title && cached.title) S.thread.title = cached.title;
  }
  S.reply = null; S.edit = null; S.msgSig = '';
  outboxForThread(S.thread).forEach(q => {
    if (!S.thread.messages.some(m => m.cid === q.cid))
      S.thread.messages.push({ _temp: true, _queued: true, cid: q.cid, sender: S.me.id, sender_name: S.me.name,
        kind: q.kind, body: q.body, reply_to: q.reply_to, created_at: new Date(q.at).toISOString(), reactions: [] });
  });
  stopStream();
  navTo({ name: 'thread' });
  flushOutbox();
  loadThread(true).catch(e => toast(errText(e)));
}
function cacheThread() {
  const t = S.thread; if (!t) return;
  const msgs = t.messages.filter(m => !m._temp && (m.kind === 'text' || m.kind === 'gift')).slice(-60);
  if (S.me) cacheSet('tc-thread-' + S.me.id + '-' + threadKey(), { uid: +S.me.id, messages: msgs, other: t.other || null, title: t.title || '' });
}
/* Zain rule: messaging مدیر مدرسه requires an account. Signed out ->
   beautiful gate sheet -> register/login -> straight into manager thread. */
function managerNeedsAccount() {
  S.pendingManager = true;
  S.authMode = 'register';
  if (!S.root) { window.openChat(); }
  if (currentView().name !== 'auth') navTo({ name: 'auth' }, true); else renderAuth();
  S._mgrGate = true;
  sheet(`<div style="text-align:center"><div class="tc-popico">🕌</div>
    <h3>برای پیام، اول حساب بسازید</h3>
    <p dir="auto">پیام به مدیر مدرسه خصوصی است — فقط او آن را می‌خواند.<br>برای فرستادن پیام، اول یک حساب بسازید. یک دقیقه طول می‌کشد.</p>
    <p dir="auto" style="color:#8fa58f">${esc(MGR)}</p>
    <button class="tc-btn" data-act="mgr-register">ساختن حساب ✓</button>
    <button class="tc-btn ghost" data-act="mgr-login">حساب دارم · ورود</button>
    <button class="tc-btn ghost" data-act="mgr-cancel">لغو</button></div>`);
}
function openManager(skipExplain) {
  if (!S.token || !S.me) return managerNeedsAccount();
  let seenExplain = false;
  try { seenExplain = localStorage.getItem('tc-mgr-explain') === '1'; } catch (e) {}
  const go = () => openThread({ kind: 'dm', title: 'پیام به مدیر مدرسه', subtitle: MGR + ' 🔒' });
  if (seenExplain || skipExplain) return go();
  S._confirmCb = () => { try { localStorage.setItem('tc-mgr-explain', '1'); } catch (e) {} go(); };
  sheet(`<div style="text-align:center"><div class="tc-popico">🕌</div>
    <h3>پیام به مدیر مدرسه</h3>
    <p dir="auto">سؤال یا پیام خصوصی شما فقط به صندوق مدیر مدرسه می‌رود.<br>هیچ‌کس دیگر آن را نمی‌بیند. جواب هم همین‌جا، خصوصی می‌آید.</p>
    <p dir="auto" style="color:#8fa58f">${esc(MGR)}</p>
    <button class="tc-btn" data-act="confirm-ok">شروع گفتگو ✓</button>
    <button class="tc-btn ghost" data-act="sheet-close">لغو</button></div>`);
}
async function loadInbox(first) {
  const epoch = S.epoch;
  const j = await api('dm_inbox');
  if (epoch !== S.epoch) return;
  S.inbox = j.threads || [];
  if (first) navTo({ name: 'inbox' });
  else if (currentView().name === 'inbox') render();
}
function renderInbox() {
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back">←</button>
    <div class="tc-grow"><h1>📥 صندوق مدیر مدرسه</h1><div class="tc-sub" dir="auto">${esc(MGR)}</div></div></div>
  <div class="tc-list">
  ${S.inbox.length ? S.inbox.map(t => `
    <button class="tc-row" data-act="open-dm-thread" data-thread="${t.id}" data-name="${esc(t.name)}">
      ${avatar(t.name, t.avatar, 52, isOnline(t))}
      <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(t.name)}</span></span>
      <span class="tc-pv" dir="auto">@${esc(t.username || '')} · ${esc(preview(t.last_kind, t.last_body, t.last_from_owner ? 'You' : ''))}</span></span>
      <span class="tc-tm">${t.last_at ? clock(t.last_at) : ''}${t.unread ? `<br><span class="tc-unread">${t.unread}</span>` : ''}</span>
    </button>`).join('')
    : '<div class="tc-empty">🌙<br>هنوز پیامی نیامده است.</div>'}
  </div>`;
}
function mergeMessages(t, incoming, changes) {
  const byId = {};
  t.messages.forEach(m => { if (m.id) byId[m.id] = m; });
  (changes || []).forEach(m => { if (byId[m.id]) Object.assign(byId[m.id], m); });
  const temps = t.messages.filter(m => m._temp && !(incoming || []).some(x => x.cid && x.cid === m.cid));
  const known = t.messages.filter(m => !m._temp);
  (incoming || []).forEach(m => { if (!byId[m.id]) known.push(m); else Object.assign(byId[m.id], m); });
  known.sort((a, b) => +a.id - +b.id);
  t.messages = [...known.slice(-120), ...temps];
  const last = known.at(-1);
  if (last) t.after = Math.max(t.after || 0, +last.id);
}
function applyThreadPayload(j, first) {
  const t = S.thread; if (!t) return;
  const prevAfter = t.after || 0;
  if (j.incoming_call) maybeIncoming(j.incoming_call);
  if (j.thread_id) t.threadId = j.thread_id;
  if (j.other) t.other = j.other;
  if (j.is_owner !== undefined) t.isOwner = !!j.is_owner;
  if (first) { t.messages = mergeTemp(j.messages || []); t.after = 0;
    const last = t.messages.filter(m => !m._temp).at(-1); if (last) t.after = +last.id; }
  else mergeMessages(t, j.messages || [], j.changes || []);
  if (j.now) t.since = j.now;
  if (t.kind === 'p2p' && t.other) {
    t.title = t.other.name;
    t.subtitle = (t.other.username ? '@' + t.other.username + ' · ' : '') + lastSeen(t.other);
    const so = (j.seen || []).find(x => +x.user_id !== +S.me.id);
    if (so) { t.seenOther = +so.last_id; t.typing = !!(so.typing_until && new Date(so.typing_until) > new Date()); }
  } else if (t.kind === 'dm') {
    if (t.isOwner && t.other) { t.title = t.other.name; t.subtitle = '@' + (t.other.username || '') + ' · ' + lastSeen(t.other); }
    else if (!t.isOwner) { t.title = 'پیام به مدیر مدرسه'; t.subtitle = MGR + ' 🔒'; }
    const who = t.isOwner ? 'user' : 'owner';
    const so = (j.seen || []).find(x => x.who === who);
    if (so) { t.seenOther = +so.last_id; t.typing = !!(so.typing_until && new Date(so.typing_until) > new Date()); }
    const last = t.messages.filter(m => !m._temp).at(-1);
    if (last && (j.messages || []).length) markSeen(t, last.id);
  } else if (t.kind === 'group') {
    if (j.members) t.members = j.members;
    if (j.seen) t.seenRows = j.seen;
    if (j.group) { t.group = j.group; t.title = j.group.name || t.title; }
    const online = (t.members || []).filter(isOnline).length;
    t.subtitle = (t.members || []).length + ' members' + (online ? ' · ' + online + ' online' : '');
    t.typingNames = (t.members || []).filter(u => +u.id !== +S.me.id &&
      ((t.seenRows || []).find(x => +x.user_id === +u.id) || {}).typing_until > new Date().toISOString()).map(u => u.name);
    t.typing = t.typingNames.length > 0;
    const last = t.messages.filter(m => !m._temp).at(-1);
    if (last && (j.messages || []).length) markSeen(t, last.id);
  }
  if (!first && prevAfter) { // v79 arrival must be SEEN, not silent
    const fresh = t.messages.filter(m => !m._temp && +m.id > prevAfter && +m.sender !== +S.me.id);
    if (fresh.length) {
      t._newBelow = (t._newBelow || 0) + fresh.length;
      const gift = fresh.find(m => m.kind === 'gift' && !m.deleted);
      if (gift) toast('🎁 هدیه آمد: ' + giftName(gift.body), '🎁');
    }
  }
  cacheThread();
  if (currentView().name === 'thread' && S.thread === t) { updateThreadHeader(); renderThreadBody(first); }
  ensureStream();
}
async function loadThread(first) {
  const t = S.thread; if (!t) return;
  if (t._loadP) return t._loadP; // one flight per thread, no race pile-up
  const epoch = S.epoch;
  const still = () => epoch === S.epoch && S.thread === t;
  t._loadP = (async () => {
    if (t.kind === 'p2p') {
      const d = t.threadId ? { thread_id: t.threadId } : { user_id: t.otherId };
      if (!first && t.after) { d.after = t.after; d.since = t.since; }
      const j = await api('p2p_thread', d);
      if (still()) applyThreadPayload(j, first);
    } else if (t.kind === 'dm') {
      const d = t.threadId ? { thread_id: t.threadId } : {};
      if (!first && t.after) { d.after = t.after; d.since = t.since; }
      const j = await api('dm_thread', d);
      if (still()) applyThreadPayload(j, first);
    } else if (first || !t.after) {
      const [h, m] = await Promise.all([api('history', { group_id: t.groupId }), api('members', { group_id: t.groupId })]);
      if (!still()) return;
      applyThreadPayload({ messages: h.messages || [], members: m.members || [], seen: m.seen || [], group: m.group, now: new Date().toISOString() }, true);
      t.role = m.role;
    } else {
      const j = await api('poll', { group_id: t.groupId, after: t.after, since: t.since });
      if (still()) applyThreadPayload({ messages: j.messages || [], changes: j.changes || [], seen: j.seen || [], members: j.members || [], now: j.now }, false);
    }
  })();
  try { await t._loadP; } finally { t._loadP = null; }
}
function mergeTemp(serverMsgs) {
  const temps = (S.thread.messages || []).filter(m => m._temp &&
    !serverMsgs.some(s => s.cid && s.cid === m.cid));
  return [...serverMsgs, ...temps];
}
function markSeen(t, lastId) {
  const a = t.kind === 'p2p' ? 'p2p_seen' : t.kind === 'dm' ? 'dm_seen' : 'seen';
  const d = t.kind === 'group' ? { group_id: t.groupId, last_id: lastId }
    : t.kind === 'p2p' ? { thread_id: t.threadId, last_id: lastId }
    : { thread_id: t.threadId, last_id: lastId };
  api(a, d).catch(() => {});
}
function msgTicks(t, m) {
  if (m._temp) return m._failed ? '⚠️' : m._queued ? '🕐 در صف ارسال' : '🕐';
  if (t.kind === 'group') {
    const n = (t.seenRows || []).filter(x => +x.user_id !== +S.me.id && +x.last_id >= +m.id).length;
    return n ? `<span class="seen">✓✓ ${n}</span>` : '✓';
  }
  return +m.id <= t.seenOther ? '<span class="seen">✓✓</span>' : '✓';
}
function msgHtml(t, m) {
  if (m.kind === 'system') return `<div class="tc-sys" dir="auto">${esc(m.body)}</div>`;
  const mine = +m.sender === +S.me.id;
  const byId = {}; t.messages.forEach(x => { byId[x.id] = x; });
  const q = m.reply_to && byId[m.reply_to];
  let body = '';
  if (m.deleted) body = '<i style="color:#8fa58f">پیام حذف شد</i>';
  else if (m.kind === 'photo') body = `<img class="tc-photo" src="${esc(m.body)}" alt="photo">`;
  else if (m.kind === 'voice') body = `<audio controls preload="none" src="${esc(m.body)}"></audio>`;
  else if (m.kind === 'gift') body = giftCardHtml(m.body, { line: mine ? '🎁 شما این هدیه را فرستادید' : '🎁 هدیه برای شما — برای سنجاق در پروفایل روی آن بزنید' });
  else if (m.kind === 'text' || !m.kind) body = `<span dir="auto">${esc(m.body).replace(/\n/g, '<br>')}</span>`;
  else body = '<span dir="auto">✿ پیام</span>'; // unknown kind: clean label, never raw body
  const reacts = {};
  (m.reactions || []).forEach(r => { reacts[r.emoji] = reacts[r.emoji] || { n: 0, me: false }; reacts[r.emoji].n++; if (+r.user_id === +S.me.id) reacts[r.emoji].me = true; });
  return `<div class="tc-bwrap ${mine ? 'mine' : ''}"><span class="tc-swipeico">↩️</span><div class="tc-b ${mine ? 'mine' : ''} ${m.kind === 'gift' && !m.deleted ? 'giftb' : ''}" data-act="msg-menu" data-id="${m.id || ''}" data-cid="${esc(m.cid || '')}">
    ${t.kind === 'group' && !mine ? `<div class="who" dir="auto">${esc(m.sender_name || '')}</div>` : ''}
    ${q ? `<div class="tc-quote" data-act="quote-jump" data-id="${q.id}" dir="auto">↩ ${esc(q.deleted ? 'پیام حذف شد' : preview(q.kind, q.body, q.sender_name))}</div>` : ''}
    ${body}
    ${Object.keys(reacts).length ? `<div class="tc-reacts">${Object.entries(reacts).map(([e, r]) => `<span class="tc-react ${r.me ? 'me' : ''}">${e} ${r.n}</span>`).join('')}</div>` : ''}
    <div class="meta">${m.edited ? 'edited · ' : ''}${m.created_at ? clock(m.created_at) : ''} ${mine ? msgTicks(t, m) : ''}</div>
  </div></div>`;
}
function threadMsgsHtml(t) {
  if (!t.messages.length) return `<div class="tc-empty">🌙<br>هنوز پیامی نیست — اولین پیام را بفرستید.</div>`;
  let html = '', lastDay = '';
  for (const m of t.messages) {
    const d = m.created_at ? dayLabel(m.created_at) : '';
    if (d && d !== lastDay) { html += `<div class="tc-day">${esc(d)}</div>`; lastDay = d; }
    html += msgHtml(t, m);
  }
  return html;
}
function emojiList(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
function emojiPanelHtml() {
  const recent = emojiList('tc-emoji-recent'), fav = emojiList('tc-emoji-fav');
  const btn = e => `<button data-act="emoji" data-e="${e}" class="${fav.includes(e) ? 'fav' : ''}">${e}</button>`;
  return `${fav.length ? `<div class="tc-emojisec">⭐ مورد علاقه · Favorites</div><div class="tc-emojigrid">${fav.map(btn).join('')}</div>` : ''}
    ${recent.length ? `<div class="tc-emojisec">🕐 تازه‌ها · Recent</div><div class="tc-emojigrid">${recent.map(btn).join('')}</div>` : ''}
    <div class="tc-emojisec">همه · All — نگه دارید تا ⭐ شود</div><div class="tc-emojigrid">${EMOJIS.map(btn).join('')}</div>`;
}
function composerHtml() {
  const key = threadKey();
  return `<div class="tc-compose">
    <div id="tcReplyBar">${replyBarHtml()}</div>
    <div class="tc-emoji" id="tcEmoji">${emojiPanelHtml()}</div>
    <div id="tcRecBar"></div>
    <div class="tc-bar">
      <button class="tc-icon" data-act="emoji-toggle" aria-label="Emoji">😊</button>
      ${(S.thread && (S.thread.kind === 'p2p' || S.thread.kind === 'dm')) ? '<button class="tc-icon" data-act="gift-open" aria-label="هدیه" title="هدیه 🎁">🎁</button>' : ''}
      <textarea class="tc-input" id="tcText" rows="1" placeholder="Message · پیام" dir="auto">${esc(S.drafts[key] || '')}</textarea>
      <button class="tc-icon" data-act="attach" aria-label="Photo">📎</button>
      <button class="tc-send" id="tcSendBtn" data-act="send" aria-label="Send">${(S.drafts[key] || '').trim() ? '➤' : '🎤'}</button>
    </div>
    <input type="file" id="tcPhoto" accept="image/*" hidden>
  </div>`;
}
function replyBarHtml() {
  if (S.edit) return `<div class="tc-replybar"><span class="tc-grow" dir="auto">✏️ ویرایش پیام</span><button class="tc-icon" data-act="cancel-edit">✕</button></div>`;
  if (S.reply) return `<div class="tc-replybar"><span class="tc-grow" dir="auto">↩ ${esc(preview(S.reply.kind, S.reply.body, S.reply.sender_name))}</span><button class="tc-icon" data-act="cancel-reply">✕</button></div>`;
  return '';
}
function threadKey() {
  const t = S.thread || {};
  return t.kind + ':' + (t.threadId || t.otherId || t.groupId || '');
}
function threadHeaderHtml() {
  const t = S.thread;
  const title = t.title || (t.other && t.other.name) || (t.group && t.group.name) || 'گفتگو';
  const sub = t.typing ? 'typing… در حال نوشتن' : (t.subtitle ||
    (t.other ? ((t.other.username ? '@' + t.other.username + ' · ' : '') + lastSeen(t.other)) : ''));
  return `${t.kind === 'dm' && !t.isOwner ? '<span class="tc-avw" style="--s:42px"><span class="tc-ava tc-ini" style="background:linear-gradient(145deg,#14532d,#0a271c)">🕌</span></span>'
      : avatar(title, t.other ? t.other.avatar : (t.group ? t.group.photo : null), 42, t.other && isOnline(t.other))}
    <span class="tc-grow"><span style="font-weight:800;font-size:16.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" dir="auto">${esc(title)}</span>
    <span class="tc-sub" id="tcThreadSub" dir="auto">${esc(sub)}</span></span>`;
}
function updateThreadHeader() {
  const el = $('tcThreadHead'); if (el) el.innerHTML = threadHeaderHtml();
  const cb = $('tcCallBtn');
  if (cb) cb.style.display = (S.thread && S.thread.kind === 'p2p') ? '' : 'none';
}
function renderThread() {
  const t = S.thread;
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back">←</button>
    <button class="tc-grow" id="tcThreadHead" data-act="thread-info" style="display:flex;gap:11px;align-items:center;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0">
      ${threadHeaderHtml()}
    </button>
    <button class="tc-icon" id="tcCallBtn" data-act="voice-call" aria-label="Voice call" style="display:${t.kind === 'p2p' ? '' : 'none'};width:auto;padding:0 14px;border-radius:99px;background:#14532d;font-size:14px;font-weight:900">📞 تماس</button></div>
  <div class="tc-threadwrap"><div class="tc-msgs" id="tcMsgs">${t.messages.length ? threadMsgsHtml(t) : '<div class="tc-empty">🌙 در حال باز شدن…</div>'}</div>
  <button class="tc-newpill" id="tcNewPill" data-act="jump-bottom" hidden>پیام تازه ↓</button></div>
  ${composerHtml()}`;
  S.msgSig = t.messages.length ? threadMsgsHtml(t) : '';
  const el = $('tcMsgs'); if (el) el.scrollTop = el.scrollHeight;
  applyTheme();
}
function renderThreadBody(first) {
  const t = S.thread, el = $('tcMsgs');
  if (!el || !t) return;
  updateThreadHeader();
  const html = threadMsgsHtml(t);
  if (html === S.msgSig && !first) return;
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  S.msgSig = html; el.innerHTML = html;
  if (first || nearBottom) { el.scrollTop = el.scrollHeight; t._newBelow = 0; }
  const pill = $('tcNewPill');
  if (pill) { const show = !first && !nearBottom && t._newBelow > 0;
    pill.hidden = !show;
    if (show) pill.textContent = t._newBelow > 1 ? t._newBelow + ' پیام تازه ↓' : 'پیام تازه ↓'; }
}
/* v65 weak-net outbox: text sends queue on the phone (own account only),
   retry with backoff until the server takes them. cid dedupe server-side
   means a retry after a lost response never doubles the message. */
function outboxKey() { return 'tc-outbox-' + (S.me ? S.me.id : 0); }
function outboxAll() { const a = cacheGet(outboxKey()); return Array.isArray(a) ? a : []; }
function outboxSave(a) { try { localStorage.setItem(outboxKey(), JSON.stringify(a.slice(-40))); } catch (e) {} }
function outboxForThread(t) {
  return outboxAll().filter(q => q.thread && q.thread.kind === t.kind &&
    ((q.thread.threadId && t.threadId && +q.thread.threadId === +t.threadId) ||
     (q.thread.otherId && t.otherId && +q.thread.otherId === +t.otherId) ||
     (q.thread.groupId && t.groupId && +q.thread.groupId === +t.groupId) ||
     (t.kind === 'dm' && !t.threadId && !q.thread.threadId)));
}
async function flushOutbox() {
  if (S.outboxBusy || !S.me || !S.token) return;
  const epoch = S.epoch;
  S.outboxBusy = true;
  try {
    let q = outboxAll();
    while (q.length && epoch === S.epoch) {
      // v79: skip items in backoff — a stuck text must never block a gift
      const item = q.find(x => !(x.nextAt && x.nextAt > Date.now()));
      if (!item) { const wait = Math.min(...q.map(x => x.nextAt || Date.now())) - Date.now();
        setTimeout(flushOutbox, Math.max(1000, Math.min(30000, wait))); break; }
      const a = item.thread.kind === 'p2p' ? 'p2p_send' : item.thread.kind === 'dm' ? 'dm_send' : 'send';
      const d = { kind: item.kind, body: item.body, meta: item.meta || '', cid: item.cid, reply_to: item.reply_to };
      if (item.thread.kind === 'group') d.group_id = item.thread.groupId;
      else if (item.thread.threadId) d.thread_id = item.thread.threadId;
      else if (item.thread.otherId) d.user_id = item.thread.otherId;
      try {
        const j = await api(a, d, 20000);
        if (epoch !== S.epoch) return;
        q = outboxAll().filter(x => x.cid !== item.cid); outboxSave(q);
        if (item.kind === 'gift') toast('🎁 هدیه رسید ✓', '🎁'); // confirmed by server, not before
        const t = S.thread;
        if (t && currentView().name === 'thread') {
          if (j.thread_id && !t.threadId) t.threadId = j.thread_id;
          const i = t.messages.findIndex(m => m.cid === item.cid);
          if (i >= 0 && j.message) { t.messages[i] = { ...j.message, reactions: j.message.reactions || [] }; S.msgSig = ''; renderThreadBody(false); cacheThread(); }
        }
      } catch (e) {
        if (e.status && e.status < 500 && e.status !== 429) { // real refusal: drop + tell
          q = outboxAll().filter(x => x.cid !== item.cid); outboxSave(q);
          const t = S.thread;
          if (t) { const m = t.messages.find(x => x.cid === item.cid); if (m) { m._failed = true; m._queued = false; S.msgSig = ''; renderThreadBody(false); } }
          toast(errText(e));
          continue;
        }
        item.tries = (item.tries || 0) + 1;
        item.nextAt = Date.now() + Math.min(30000, 3000 * Math.pow(2, Math.min(3, item.tries)));
        const all = outboxAll(); const ix = all.findIndex(x => x.cid === item.cid);
        if (ix >= 0) { all[ix] = item; outboxSave(all); }
        q = outboxAll();
        setTimeout(flushOutbox, Math.min(30000, 3000 * Math.pow(2, Math.min(3, item.tries))));
        continue; // weak net for THIS item: keep it queued, try the next one
      }
    }
  } finally { S.outboxBusy = false; }
}
async function sendMessage(kind, body, meta) {
  const t = S.thread;
  if (S.edit && kind === 'text') {
    const id = S.edit.id; S.edit = null;
    const a = t.kind === 'p2p' ? 'p2p_edit' : t.kind === 'dm' ? 'dm_edit' : 'edit';
    const d = t.kind === 'group' ? { group_id: t.groupId, id, body } : { thread_id: t.threadId, id, body };
    const m = t.messages.find(x => +x.id === +id);
    if (m) { m.body = body; m.edited = true; S.msgSig = ''; renderThreadBody(false); }
    try { await api(a, d); } catch (e) { toast(errText(e)); loadThread(true).catch(() => {}); }
    return;
  }
  const c = cid();
  const temp = { _temp: true, _queued: kind === 'text' || kind === 'gift', cid: c, sender: S.me.id, sender_name: S.me.name, kind, body,
    reply_to: S.reply ? S.reply.id : null, created_at: new Date().toISOString(), reactions: [] };
  t.messages.push(temp); S.reply = null;
  const rb = $('tcReplyBar'); if (rb) rb.innerHTML = '';
  renderThreadBody(false);
  const el = $('tcMsgs'); if (el) el.scrollTop = el.scrollHeight;
  if (kind === 'text' || kind === 'gift') { // queue first: survives weak net, app close, retry
    const q = outboxAll();
    q.push({ cid: c, kind, body, meta: meta || '', reply_to: temp.reply_to, at: Date.now(), tries: 0,
      thread: { kind: t.kind, threadId: t.threadId || null, otherId: t.otherId || null, groupId: t.groupId || null } });
    outboxSave(q);
    flushOutbox();
    return;
  }
  const epoch = S.epoch;
  const a = t.kind === 'p2p' ? 'p2p_send' : t.kind === 'dm' ? 'dm_send' : 'send';
  const d = { kind, body, meta: meta || '', cid: c, reply_to: temp.reply_to };
  if (t.kind === 'group') d.group_id = t.groupId;
  else if (t.threadId) d.thread_id = t.threadId;
  else if (t.otherId) d.user_id = t.otherId;
  try {
    const j = await api(a, d, 30000);
    if (epoch !== S.epoch) return;
    if (j.thread_id) t.threadId = j.thread_id;
    const i = t.messages.findIndex(m => m.cid === c);
    if (i >= 0 && j.message) t.messages[i] = { ...j.message, reactions: j.message.reactions || [] };
    if (S.thread === t) { S.msgSig = ''; renderThreadBody(false); }
  } catch (e) {
    if (epoch !== S.epoch) return;
    temp._failed = true;
    if (S.thread === t) { S.msgSig = ''; renderThreadBody(false); }
    toast(errText(e) + ' — روی پیام بزنید تا دوباره فرستاده شود');
  }
}
/* v80 menu icons: clean inline SVG, stroke = currentColor */
const _svg = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const MICO = {
  reply: _svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h9a7 7 0 0 1 7 7v3"/>'),
  copy: _svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>'),
  edit: _svg('<path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5Z"/>'),
  trash: _svg('<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m3 0-1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7"/><path d="M10 11v6M14 11v6"/>'),
  gift: _svg('<rect x="3" y="8" width="18" height="4"/><path d="M5 12v9h14v-9M12 8v13M12 8s-4.5.2-4.5-2.3C7.5 3.6 12 3.4 12 8Zm0 0s4.5.2 4.5-2.3C16.5 3.6 12 3.4 12 8Z"/>'),
  pin: _svg('<path d="M9 4h6l-1 7 3 3H7l3-3Z"/><path d="M12 14v7"/>'),
  link: _svg('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>'),
  x: _svg('<path d="M6 6l12 12M18 6 6 18"/>')
};
const mico = n => `<span class="tc-mico" aria-hidden="true">${MICO[n]}</span>`;
function msgMenu(m) {
  const t = S.thread, mine = +m.sender === +S.me.id;
  if (m._temp) {
    if (m._queued && !m._failed) { toast('🕐 در صف ارسال است — انترنت که برگردد خودش می‌رود'); flushOutbox(); return; }
    if (m._failed) confirmSheet('پیام فرستاده نشد', 'دوباره فرستاده شود؟', 'بفرست ✓', false, () => {
      outboxSave(outboxAll().filter(x => x.cid !== m.cid));
      t.messages = t.messages.filter(x => x.cid !== m.cid); S.msgSig = '';
      sendMessage(m.kind, m.body, m.meta);
    });
    return;
  }
  S._menuMsg = m;
  const myReact = (m.reactions || []).find(r => +r.user_id === +S.me.id);
  const delRows = [
    !m.deleted ? `<button class="danger" data-act="msg-delete-me">${mico('trash')}حذف برای من</button>` : '',
    mine && !m.deleted ? `<button class="danger" data-act="msg-delete-both">${mico('trash')}حذف برای همه</button>` : ''
  ].join('');
  sheet(`<div class="tc-msgmenu" dir="rtl">
    <div class="tc-reactrow">${['🤲', '❤️', '👍', '😂', '😢', '🙏'].map(e =>
      `<button data-act="react" data-e="${e}" class="${myReact && myReact.emoji === e ? 'on' : ''}" aria-label="واکنش ${e}">${e}</button>`).join('')}</div>
    <div class="tc-menu tc-mgroup">
      <button data-act="msg-reply">${mico('reply')}جواب</button>
      ${m.kind === 'gift' && !m.deleted ? `<button data-act="gift-view">${mico('gift')}دیدن هدیه</button>` : ''}
      ${m.kind === 'gift' && !m.deleted && !mine ? `<button data-act="gift-pin" data-id="${esc(m.body)}">${mico('pin')}${giftShelf().includes(m.body) ? 'برداشتن از قفسهٔ پروفایل' : 'سنجاق در قفسهٔ پروفایل'}</button>` : ''}
      ${m.kind === 'text' && !m.deleted ? `<button data-act="msg-copy">${mico('copy')}کاپی</button>` : ''}
      ${mine && m.kind === 'text' && !m.deleted ? `<button data-act="msg-edit">${mico('edit')}ویرایش</button>` : ''}
    </div>
    ${delRows ? `<div class="tc-menu tc-mgroup">${delRows}</div>` : ''}
    <div class="tc-menu tc-mgroup"><button data-act="sheet-close">${mico('x')}بستن</button></div>
  </div>`);
}
async function reactMsg(m, emoji) {
  const t = S.thread;
  m.reactions = m.reactions || [];
  const mine = m.reactions.find(r => +r.user_id === +S.me.id);
  if (mine && mine.emoji === emoji) m.reactions = m.reactions.filter(r => r !== mine);
  else if (mine) mine.emoji = emoji;
  else m.reactions.push({ emoji, user_id: S.me.id });
  S.msgSig = ''; renderThreadBody(false);
  const a = t.kind === 'p2p' ? 'p2p_react' : t.kind === 'dm' ? 'dm_react' : 'react';
  const d = t.kind === 'group' ? { group_id: t.groupId, id: m.id, emoji } : { thread_id: t.threadId, id: m.id, emoji };
  try { await api(a, d); } catch (e) { toast(errText(e)); loadThread(true).catch(() => {}); }
}
/* voice recording */
async function toggleRec() {
  if (S.rec) return stopRec(false);
  if (!navigator.mediaDevices || !window.MediaRecorder) { toast('این گوشی صدا ضبط نمی‌کند'); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream);
    const chunks = [], start = Date.now();
    mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      stream.getTracks().forEach(x => x.stop());
      const bar = $('tcRecBar'); if (bar) bar.innerHTML = '';
      if (S.rec && S.rec.cancel) { S.rec = null; return; }
      S.rec = null;
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
      if (blob.size > 480000) { toast('صدا طولانی است — کوتاه‌تر بفرستید'); return; }
      const rd = new FileReader();
      rd.onload = () => sendMessage('voice', rd.result, String(Math.round((Date.now() - start) / 1000)));
      rd.readAsDataURL(blob);
    };
    S.rec = { mr, cancel: false, start };
    mr.start();
    const bar = $('tcRecBar');
    if (bar) bar.innerHTML = `<div class="tc-replybar"><span class="tc-grow">🔴 در حال ضبط… <span id="tcRecTime">0:00</span></span>
      <button class="tc-icon" data-act="rec-cancel">✕</button>
      <button class="tc-send" data-act="rec-stop" style="width:42px;height:42px;flex-basis:42px">➤</button></div>`;
    S.rec.timer = setInterval(() => {
      const s = Math.floor((Date.now() - start) / 1000), el = $('tcRecTime');
      if (el) el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      if (s >= 60) stopRec(false);
    }, 500);
  } catch (e) { toast('اجازهٔ میکروفون داده نشد'); }
}
function stopRec(cancel) {
  if (!S.rec) return;
  clearInterval(S.rec.timer);
  S.rec.cancel = !!cancel;
  try { S.rec.mr.stop(); } catch (e) { S.rec = null; }
}

/* ---------- channel ---------- */
async function loadChannel(first) {
  const epoch = S.epoch;
  const d = (!first && S.chAfter) ? { after: S.chAfter, since: S.chSince } : {};
  const j = await api('channel_open', d);
  if (epoch !== S.epoch) return;
  S.channel = j.channel; S.chAdmins = j.admins || [];
  if (j.incoming_call) maybeIncoming(j.incoming_call);
  if (first || !S.chAfter) S.posts = j.posts || [];
  else {
    const byId = {}; S.posts.forEach(x => byId[x.id] = x);
    (j.posts || []).forEach(x => { if (byId[x.id]) Object.assign(byId[x.id], x); else S.posts.push(x); });
    S.posts.sort((a, b) => +a.id - +b.id);
  }
  const last = S.posts.at(-1); if (last) S.chAfter = Math.max(S.chAfter || 0, +last.id);
  if (j.now) S.chSince = j.now;
  if (first) { stopStream(); navTo({ name: 'channel' }); }
  else if (currentView().name === 'channel') renderChannelBody(first);
  ensureStream();
}
function postHtml(p) {
  const ch = S.channel;
  const reacts = {};
  (p.reactions || []).forEach(r => { reacts[r.emoji] = reacts[r.emoji] || { n: 0, me: false }; reacts[r.emoji].n++; if (+r.user_id === +S.me.id) reacts[r.emoji].me = true; });
  return `<div class="tc-b" style="align-self:stretch;max-width:100%" data-act="post-menu" data-id="${p.id}">
    <div class="who" dir="auto">${esc(p.author_name || '')}${p.pinned ? ' 📌' : ''}</div>
    ${p.photo ? `<img class="tc-photo" src="${esc(p.photo)}" alt="">` : ''}
    ${p.body ? `<span dir="auto">${esc(p.body).replace(/\n/g, '<br>')}</span>` : ''}
    <div class="tc-reacts">${['🤲', '❤️', '👍'].map(e =>
      `<button class="tc-react ${reacts[e] && reacts[e].me ? 'me' : ''}" data-act="ch-react" data-id="${p.id}" data-e="${e}" style="cursor:pointer;font:inherit">${e}${reacts[e] ? ' ' + reacts[e].n : ''}</button>`).join('')}</div>
    <div class="meta">👁 ${p.views || 0} · ${p.edited ? 'edited · ' : ''}${clock(p.created_at)}</div>
  </div>`;
}
function renderChannel() {
  const ch = S.channel || {};
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back">←</button>
    <button class="tc-grow" data-act="channel-info" style="display:flex;gap:11px;align-items:center;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0">
      ${ch.photo ? avatar(ch.name, ch.photo, 44) : '<span class="tc-avw" style="--s:44px"><span class="tc-ava tc-ini" style="background:linear-gradient(145deg,#b98f3e,#7a5c1e)">📣</span></span>'}
      <span class="tc-grow"><span style="font-weight:800;font-size:17px;display:block" dir="auto">${esc(ch.name || '')}</span>
      <span class="tc-sub" id="tcChSub">${ch.subscribers || 0} subscribers · @${esc(ch.handle || '')}</span></span>
    </button>
    <button class="tc-icon" data-act="channel-search" aria-label="Search">🔍</button></div>
  <div id="tcChPin"></div>
  <div class="tc-msgs" id="tcChMsgs"></div>
  <div id="tcChFoot"></div>`;
  S.msgSig = '';
  renderChannelBody(true);
  applyTheme();
}
function renderChannelBody(first) {
  const ch = S.channel, el = $('tcChMsgs');
  if (!el || !ch) return;
  const sub = $('tcChSub');
  if (sub) sub.textContent = ch.subscribers + ' subscribers · @' + ch.handle;
  const pinned = S.posts.find(p => p.pinned);
  const pinEl = $('tcChPin');
  if (pinEl) pinEl.innerHTML = pinned ? `<div class="tc-pin" data-act="ch-jump" data-id="${pinned.id}" dir="auto">📌 ${esc(pinned.body || '📷 Photo')}</div>` : '';
  const html = S.posts.length ? S.posts.map(postHtml).join('')
    : `<div class="tc-empty">📣<br>هنوز پستی نیست.${ch.can_post ? '<br>اولین پست را شما بگذارید.' : '<br>اولین پست به‌زودی می‌آید.'}</div>`;
  if (html !== S.msgSig || first) {
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 200;
    S.msgSig = html; el.innerHTML = html;
    if (first || nearBottom) el.scrollTop = el.scrollHeight;
  }
  const foot = $('tcChFoot');
  if (!foot || foot.dataset.mode === (ch.can_post ? 'post' : ch.joined ? 'joined' : 'join')) {
    if (foot && ch.can_post) updateChPhotoBar();
    return;
  }
  foot.dataset.mode = ch.can_post ? 'post' : ch.joined ? 'joined' : 'join';
  if (ch.can_post) {
    foot.innerHTML = `<div class="tc-compose"><div id="tcChPhotoBar"></div>
      <div class="tc-bar">
        <textarea class="tc-input" id="tcChText" rows="1" placeholder="پست تازه · New post" dir="auto">${esc(S.drafts.channel || '')}</textarea>
        <button class="tc-icon" data-act="ch-attach" aria-label="Photo">📎</button>
        <button class="tc-send" data-act="ch-post" aria-label="Post">➤</button>
      </div><input type="file" id="tcChPhoto" accept="image/*" hidden></div>`;
    updateChPhotoBar();
  } else if (ch.joined) {
    foot.innerHTML = `<div class="tc-joinbar">
      <button class="tc-btn ghost" data-act="ch-mute">${ch.muted ? '🔔 صدا روشن شود · Unmute' : '🔕 بی‌صدا · Mute'}</button>
      <button class="tc-btn ghost" data-act="ch-leave">ترک کانال · Leave</button></div>`;
  } else {
    foot.innerHTML = `<div class="tc-joinbar"><button class="tc-btn" data-act="ch-join">JOIN CHANNEL · پیوستن به کانال 📣</button></div>`;
  }
}
function updateChPhotoBar() {
  const bar = $('tcChPhotoBar'); if (!bar) return;
  bar.innerHTML = S.chPhoto ? `<div class="tc-replybar"><img src="${S.chPhoto}" style="width:44px;height:44px;object-fit:cover;border-radius:10px">
    <span class="tc-grow">عکس آماده است — متن بنویسید و بفرستید</span>
    <button class="tc-icon" data-act="ch-photo-clear">✕</button></div>` : '';
}
async function channelAction(action, data, after) {
  try {
    const j = await api(action, data || {});
    if (j.channel) S.channel = j.channel;
    if (after) after(j);
    const foot = $('tcChFoot'); if (foot) foot.dataset.mode = '';
    S.msgSig = ''; renderChannelBody(false);
    loadHome(false).catch(() => {});
  } catch (e) { toast(errText(e)); }
}
function channelInfoSheet() {
  const ch = S.channel;
  sheet(`<div style="text-align:center">
    ${ch.photo ? avatar(ch.name, ch.photo, 84) : '<div style="font-size:56px">📣</div>'}
    <h3 dir="auto">${esc(ch.name)}</h3>
    <p dir="auto">@${esc(ch.handle)} · ${ch.subscribers} subscribers</p>
    <p dir="auto">${esc(ch.bio || '')}</p>
    <p dir="auto" style="color:#8fa58f">${esc(MGR)}</p></div>
    <div class="tc-menu">
      <button data-act="open-manager">🕌 پیام به مدیر مدرسه · عزت الله متواضع</button>
      <button data-act="ch-share">🔗 Copy channel link · کاپی لینک</button>
      ${ch.joined && !ch.can_post ? `<button data-act="ch-mute">${ch.muted ? '🔔 Unmute' : '🔕 Mute'}</button>
      <button class="danger" data-act="ch-leave">ترک کانال · Leave channel</button>` : ''}
      ${ch.can_post ? '<button data-act="ch-edit-info">✏️ Edit channel · ویرایش کانال</button>' : ''}
    </div>
    ${S.chAdmins.length ? `<div class="tc-sec">ADMINS · ادمین‌ها</div>` + S.chAdmins.map(a => `
      <div class="tc-row" style="cursor:default">${avatar(a.name, a.avatar, 40)}
      <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(a.name)}</span></span>
      <span class="tc-pv">@${esc(a.username || '')}</span></span>
      ${ch.is_owner ? `<button class="tc-chip" data-act="ch-admin-remove" data-id="${a.id}">حذف ادمین</button>` : ''}</div>`).join('') : ''}
    ${ch.is_owner ? `<label class="tc-label">ادمین تازه با نام کاربری</label>
      <input class="tc-field" id="tcChAdminUser" placeholder="@flower123" autocapitalize="none" spellcheck="false">
      <button class="tc-btn" data-act="ch-admin-add">⭐ ادمین شود</button>` : ''}
    <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
}
function postMenu(p) {
  const ch = S.channel, mine = +p.author === +S.me.id;
  S._menuPost = p;
  sheet(`<div class="tc-msgmenu" dir="rtl">
    <div class="tc-menu tc-mgroup">
      <button data-act="post-copy">${mico('copy')}کاپی</button>
      <button data-act="post-share">${mico('link')}کاپی لینک پست</button>
      ${mine ? `<button data-act="post-edit">${mico('edit')}ویرایش</button>` : ''}
      ${ch.can_post ? `<button data-act="post-pin">${mico('pin')}${p.pinned ? 'برداشتن سنجاق' : 'سنجاق'}</button>` : ''}
    </div>
    ${(mine || ch.is_owner) ? `<div class="tc-menu tc-mgroup"><button class="danger" data-act="post-delete">${mico('trash')}حذف</button></div>` : ''}
    <div class="tc-menu tc-mgroup"><button data-act="sheet-close">${mico('x')}بستن</button></div>
  </div>`);
}

/* ---------- profile / roles ---------- */
function renderProfile() {
  const me = S.me, o = (S.home && S.home.owner) || {};
  const role = o.role || 'member';
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back">←</button>
    <div class="tc-grow"><h1>Profile · پروفایل</h1><div class="tc-sub" dir="auto">@${esc(me.username || '')}</div></div></div>
  <div class="tc-prof"><div class="tc-card">
    <label class="tc-avedit" for="tcAvatarFile">
      <span id="tcAvatarPreview">${avatar(me.name, me.avatar, 96)}</span>
      <span class="tc-cam">📷</span></label>
    <input type="file" id="tcAvatarFile" accept="image/*" hidden>
    <div style="text-align:center">${role === 'manager' ? '<span class="tc-badge">🕌 مدیر مدرسه</span>'
      : role === 'admin' ? '<span class="tc-badge">⭐ ادمین</span>' : ''}</div>
    <label class="tc-label" for="tcProfName">نام شما · Your name</label>
    <input class="tc-field" id="tcProfName" value="${esc(me.name)}" dir="auto" autocomplete="off">
    <label class="tc-label" for="tcProfUser">نام کاربری · @username</label>
    <input class="tc-field" id="tcProfUser" value="${esc(me.username || '')}" autocapitalize="none" spellcheck="false" dir="ltr">
    <label class="tc-label" for="tcProfBio">دربارهٔ من · Bio</label>
    <input class="tc-field" id="tcProfBio" value="${esc(me.bio || '')}" maxlength="160" dir="auto" placeholder="یک جمله دربارهٔ خودتان">
    <div class="tc-hint bad" id="tcProfErr"></div>
    <button class="tc-btn" id="tcProfSave" data-act="profile-save">ذخیره ✓ Save</button>
    ${role === 'member' ? `
    <div style="border-top:1px solid #ffffff1c;margin-top:22px;padding-top:6px">
      <label class="tc-label" for="tcClaimCode">من مدیر مدرسه هستم — کد مدیر</label>
      <input class="tc-field" id="tcClaimCode" placeholder="کد مدیر مدرسه" autocomplete="off" autocapitalize="characters" spellcheck="false" dir="ltr">
      <div class="tc-hint">اولین نفر با کد = 🕌 مدیر مدرسه · دومین نفر = ⭐ ادمین</div>
      <button class="tc-btn ghost" data-act="claim-role">ثبت نقش من</button>
    </div>` : ''}
    ${role === 'manager' ? `
    <div style="border-top:1px solid #ffffff1c;margin-top:22px;padding-top:6px">
      <label class="tc-label" for="tcAdminUser">ادمین ساختن / حذف با نام کاربری</label>
      <input class="tc-field" id="tcAdminUser" placeholder="@flower123" autocapitalize="none" spellcheck="false" dir="ltr">
      <button class="tc-btn ghost" data-act="admin-promote">⭐ ادمین شود</button>
      <button class="tc-btn ghost" data-act="admin-demote">حذف ادمین</button>
      <button class="tc-btn ghost" data-act="open-inbox">📥 صندوق مدیر مدرسه</button>
      <button class="tc-btn ghost" data-act="open-stats">📊 آمار خصوصی</button>
    </div>` : ''}
    ${role === 'admin' ? `<button class="tc-btn ghost" data-act="open-stats">📊 آمار خصوصی</button>` : ''}
    ${giftShelfHtml(giftShelf(), true)}
    <label class="tc-label">تم گفتگو · Chat theme</label>
    <div class="tc-themes">${THEMES.map(([k, label]) => `<button class="tc-theme ${getTheme() === k ? 'on' : ''}" data-act="theme-set" data-th="${k}">${label}</button>`).join('')}</div>
    ${role !== 'manager' ? '<button class="tc-btn ghost" data-act="delete-account">حذف حساب من</button>' : ''}
    <button class="tc-btn danger" data-act="sign-out" style="margin-top:26px">خروج از حساب · Sign out</button>
  </div></div>`;
}
async function saveProfile() {
  const btn = $('tcProfSave'), err = $('tcProfErr');
  btn.disabled = true; btn.textContent = 'در حال ذخیره…';
  try {
    const j = await api('profile', {
      name: $('tcProfName').value.trim(),
      username: $('tcProfUser').value.trim(),
      bio: $('tcProfBio').value.trim(),
      ...(S._newAvatar !== undefined ? { avatar: S._newAvatar } : {})
    });
    S.me = { ...S.me, ...j.user }; S._newAvatar = undefined;
    if (S.home) S.home.user = S.me;
    toast('پروفایل ذخیره شد ✓');
    await loadHome(false).catch(() => {});
    render();
  } catch (e) {
    btn.disabled = false; btn.textContent = 'ذخیره ✓ Save';
    if (err) err.textContent = errText(e);
  }
}
async function userSheet(userId) {
  sheet('<div class="tc-empty"><div class="tc-popico">🌙</div>یک لحظه صبر کنید…</div>');
  try {
    const j = await api('get_profile', { user_id: userId });
    const u = j.user; S._sheetUser = u;
    sheet(`<div style="text-align:center">${avatar(u.name, u.avatar, 84, isOnline(u))}
      <h3 dir="auto">${esc(u.name)} ${u.is_owner ? '<span class="tc-badge">مدیر مدرسه</span>' : ''}</h3>
      <p dir="auto">@${esc(u.username || '')} · ${esc(lastSeen(u))}</p>
      ${u.bio ? `<p dir="auto">${esc(u.bio)}</p>` : ''}
      ${giftShelfHtml(u.gift_shelf, !!u.is_you)}
      ${u.created_at ? `<p style="color:#8fa58f;font-size:13px">joined ${new Date(u.created_at).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : ''}
      </div>
      ${(j.common_groups || []).length ? `<div class="tc-sec">GROUPS TOGETHER</div>` +
        j.common_groups.map(g => `<div class="tc-row" style="cursor:default"><span class="tc-grow" dir="auto">👥 ${esc(g.name)}</span></div>`).join('') : ''}
      ${u.is_you ? '<button class="tc-btn" data-act="open-profile">پروفایل من</button>'
        : '<button class="tc-btn" data-act="message-user">💬 Message privately · پیام خصوصی</button>'}
      <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
  } catch (e) { closeSheet(); toast(errText(e)); }
}
function groupInfoSheet() {
  const t = S.thread, g = t.group || {};
  const inviteLink = location.origin + location.pathname + '?invite=' + (g.invite || '');
  sheet(`<div style="text-align:center">${avatar(g.name || t.title, g.photo, 84)}
    <h3 dir="auto">${esc(g.name || t.title)}</h3>
    <p>${t.members.length} members</p>
    ${g.description ? `<p dir="auto">${esc(g.description)}</p>` : ''}</div>
    <div class="tc-menu">
      <button data-act="copy-invite" data-link="${esc(inviteLink)}">🔗 Copy invite link · کاپی لینک دعوت</button>
      <button class="danger" data-act="leave-group">ترک گروه · Leave group</button>
    </div>
    <div class="tc-sec">MEMBERS · اعضا</div>
    ${t.members.map(u => `<button class="tc-row" data-act="open-user" data-id="${u.id}">
      ${avatar(u.name, u.avatar, 42, isOnline(u))}
      <span class="tc-grow"><span class="tc-nm"><span dir="auto">${esc(u.name)}</span>${u.role === 'admin' ? '<span class="tc-badge">admin</span>' : ''}</span>
      <span class="tc-pv">@${esc(u.username || '')} · ${esc(lastSeen(u))}</span></span></button>`).join('')}
    <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
}
function newMenuSheet() {
  sheet(`<h3>تازه · New</h3><div class="tc-menu">
    <button data-act="new-group">👥 گروه تازه · New group</button>
    <button data-act="join-group">🔗 پیوستن با کد دعوت · Join with invite</button>
    <button data-act="open-manager">🕌 پیام به مدیر مدرسه</button>
    <button data-act="open-channel">📣 کانال دارالحفاظ</button>
    <button data-act="sheet-close">✕ بستن</button></div>`);
}

/* ---------- v65 voice call — same proven road as Angi call ----------
   WebRTC audio-only (Opus FEC/DTX), echo/noise/gain processing, trickle
   ICE batched through the chat API, STUN + TURN fallback (server gives
   iceServers like Angi: own TURN env else OpenRelay best-effort),
   ringing tone/vibration, ICE-restart reconnect, missed/busy entry in
   chat. Real states: ringing ONLY if callee presence is fresh (server
   checks last_seen); offline = «آفلاین است», no fake ringing. */
const RING_TIMEOUT_MS = 35000;
let ringCtx = null, ringInt = null, vibrateInt = null;
function tuneOpus(sdp) {
  return String(sdp || '').replace(/a=fmtp:(\d+) ([^\r\n]*opus[^\r\n]*)/gi, (m, pt, params) => {
    const keep = params.split(';').map(x => x.trim()).filter(x =>
      x && !/^(useinbandfec|usedtx|stereo|sprop-stereo|maxaveragebitrate|minptime|maxplaybackrate)=/.test(x));
    keep.push('useinbandfec=1', 'usedtx=1', 'stereo=0', 'sprop-stereo=0',
      'maxaveragebitrate=40000', 'minptime=10', 'maxplaybackrate=48000');
    return 'a=fmtp:' + pt + ' ' + keep.join(';');
  });
}
const tuneDesc = d => d ? { type: d.type, sdp: tuneOpus(d.sdp) } : d;
async function getMic() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    throw new Error('mic-unsupported');
  const want = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true,
    channelCount: 1, sampleRate: { ideal: 48000 } }, video: false };
  try { return await navigator.mediaDevices.getUserMedia(want); }
  catch (e) {
    if (e && (e.name === 'OverconstrainedError' || e.name === 'ConstraintNotSatisfiedError'))
      return navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    throw e;
  }
}
async function ensureIce() {
  if (S.iceServers) return S.iceServers;
  try {
    const j = await api('voice_config', {}, 8000);
    if (j && j.iceServers) { S.iceServers = j.iceServers; return S.iceServers; }
  } catch (e) {}
  S.iceServers = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
  return S.iceServers;
}
function tone(freq, at, dur, vol) {
  try {
    if (!ringCtx) ringCtx = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = ringCtx; if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.03);
    g.gain.setValueAtTime(vol, at + dur - 0.05);
    g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(at); o.stop(at + dur + 0.05);
  } catch (e) {}
}
function startRing(incoming) {
  stopRing();
  const play = () => {
    if (!ringCtx) { try { ringCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    const t = ringCtx.currentTime + 0.05;
    if (incoming) { tone(880, t, 0.35, 0.08); tone(660, t + 0.4, 0.35, 0.08); }
    else { tone(440, t, 0.9, 0.045); }
  };
  play(); ringInt = setInterval(play, incoming ? 2200 : 3200);
  if (incoming) {
    const vib = () => { try { navigator.vibrate && navigator.vibrate([350, 180, 350]); } catch (e) {} };
    vib(); vibrateInt = setInterval(vib, 2400);
  }
}
function stopRing() {
  clearInterval(ringInt); ringInt = null;
  clearInterval(vibrateInt); vibrateInt = null;
  try { navigator.vibrate && navigator.vibrate(0); } catch (e) {}
}
function callOverlay(peer, status) {
  let el = $('tcCall');
  if (!el) { el = document.createElement('div'); el.id = 'tcCall'; el.className = 'tc-call'; document.body.appendChild(el); }
  el.innerHTML = `${avatar(peer.name, peer.avatar, 96, isOnline(peer))}
    <div class="nm" dir="auto">${esc(peer.name)}</div>
    <div class="st" id="tcCallStatus" dir="auto">${esc(status)}</div>
    <audio id="tcCallAudio" autoplay playsinline></audio>
    <div class="tc-callbtns">
      <button class="tc-callbtn mute" id="tcCallMute" aria-label="Mute">🎤</button>
      <button class="tc-callbtn end" id="tcCallEnd" aria-label="End call">📞</button>
    </div>`;
  $('tcCallEnd').onclick = () => endVoiceCall(true);
  $('tcCallMute').onclick = () => {
    const c = S.call; if (!c || !c.stream) return;
    const tr = c.stream.getAudioTracks()[0]; if (!tr) return;
    tr.enabled = !tr.enabled;
    $('tcCallMute').textContent = tr.enabled ? '🎤' : '🔇';
  };
}
function setCallStatus(txt) { const el = $('tcCallStatus'); if (el) el.textContent = txt; }
async function makePeer(call) {
  const pc = new RTCPeerConnection({ iceServers: await ensureIce(),
    bundlePolicy: 'max-bundle', rtcpMuxPolicy: 'require', iceCandidatePoolSize: 4 });
  call.pc = pc; call.iceQueue = []; call.localIce = [];
  call.remoteStream = new MediaStream();
  const a = $('tcCallAudio');
  if (a) { a.srcObject = call.remoteStream; a.autoplay = true; a.playsInline = true; }
  call.stream.getAudioTracks().forEach(tr => pc.addTrack(tr, call.stream));
  try {
    const sender = pc.getSenders().find(x => x.track && x.track.kind === 'audio');
    if (sender) { const pr = sender.getParameters(); if (!pr.encodings || !pr.encodings.length) pr.encodings = [{}];
      pr.encodings[0].maxBitrate = 48000; pr.encodings[0].priority = 'high'; pr.encodings[0].networkPriority = 'high';
      await sender.setParameters(pr); }
  } catch (e) {}
  pc.ontrack = e => {
    (e.streams && e.streams[0] ? e.streams[0].getAudioTracks() : [e.track]).forEach(tr => {
      if (tr && tr.kind === 'audio' && !call.remoteStream.getAudioTracks().includes(tr)) call.remoteStream.addTrack(tr);
    });
    const au = $('tcCallAudio'); if (au) au.play().catch(() => {});
  };
  pc.onicecandidate = e => {
    if (!e.candidate) return;
    call.localIce.push(e.candidate.toJSON ? e.candidate.toJSON() : e.candidate);
    clearTimeout(call.iceFlushT);
    call.iceFlushT = setTimeout(() => flushIce(call), 250);
  };
  pc.oniceconnectionstatechange = () => onIceState(call, pc.iceConnectionState);
  pc.onconnectionstatechange = () => onIceState(call, pc.connectionState);
  return pc;
}
async function flushIce(call) {
  if (!call.id || !call.localIce || !call.localIce.length || call.done) return;
  const batch = call.localIce.splice(0, 40);
  try {
    for (const cand of batch)
      await api('voice_signal', { call_id: call.id, kind: 'ice', payload: JSON.stringify(cand) }, 10000);
  } catch (e) {
    call.localIce = batch.concat(call.localIce).slice(0, 80);
    clearTimeout(call.iceFlushT);
    call.iceFlushT = setTimeout(() => flushIce(call), 1500);
  }
}
async function drainRemoteIce(call) {
  if (!call.pc || !call.pc.remoteDescription) return;
  const buf = call.iceQueue.splice(0);
  for (const cand of buf) { try { await call.pc.addIceCandidate(cand); } catch (e) {} }
}
function onConnected(call) {
  if (call.state === 'connected') return;
  call.state = 'connected'; stopRing();
  if (!call.connectedAt) call.connectedAt = Date.now();
  setCallStatus('وصل شد ✓ در حال صحبت');
  startCallTimer(call);
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { call.wakeLock = w; }).catch(() => {}); } catch (e) {}
}
function onIceState(call, st) {
  if (call.done || S.call !== call) return;
  if (st === 'connected' || st === 'completed') { clearTimeout(call.discT); onConnected(call); }
  else if (st === 'disconnected') {
    if (call.state === 'connected') { call.state = 'reconnecting'; setCallStatus('اتصال ضعیف است — دوباره وصل می‌شود…'); }
    clearTimeout(call.discT);
    call.discT = setTimeout(() => restartIce(call), 4000);
  } else if (st === 'failed') restartIce(call);
}
async function restartIce(call) {
  if (call.done || !call.pc || S.call !== call) return;
  if ((call.restarts || 0) >= 3) {
    toast('تماس قطع شد — اتصال برنگشت');
    endVoiceCall(true);
    return;
  }
  call.restarts = (call.restarts || 0) + 1;
  call.state = 'reconnecting'; setCallStatus('دوباره وصل می‌شود…');
  try {
    if (call.role === 'caller') {
      if (call.pc.restartIce) call.pc.restartIce();
      const offer = tuneDesc(await call.pc.createOffer({ iceRestart: true, offerToReceiveAudio: true }));
      await call.pc.setLocalDescription(offer);
      await api('voice_signal', { call_id: call.id, kind: 'offer', payload: JSON.stringify(offer) }, 12000);
      flushIce(call);
    }
    // callee waits: poll sees the new offer and answers
  } catch (e) { setTimeout(() => restartIce(call), 3000); }
}
function startCallTimer(call) {
  if (call.timer) return;
  call.timer = setInterval(() => {
    if (!call.connectedAt || call.state !== 'connected') return;
    const s = Math.floor((Date.now() - call.connectedAt) / 1000);
    setCallStatus('📞 ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'));
  }, 1000);
}
async function pollCallSignals() {
  const c = S.call; if (!c || c.done) return;
  try {
    const j = await api('voice_poll', { call_id: c.id, after: c.after || 0 }, 10000);
    if (S.call !== c || c.done) return;
    for (const sig of j.signals || []) {
      c.after = Math.max(c.after || 0, +sig.id);
      if (!c.pc) continue;
      if (sig.kind === 'offer') {
        await c.pc.setRemoteDescription(JSON.parse(sig.payload));
        await drainRemoteIce(c);
        const ans = tuneDesc(await c.pc.createAnswer());
        await c.pc.setLocalDescription(ans);
        await api('voice_signal', { call_id: c.id, kind: 'answer', payload: JSON.stringify(ans) }, 12000);
        flushIce(c);
      } else if (sig.kind === 'answer') {
        if (!c.pc.remoteDescription || c.pc.signalingState === 'have-local-offer') {
          await c.pc.setRemoteDescription(JSON.parse(sig.payload));
          await drainRemoteIce(c);
        }
      } else if (sig.kind === 'ice') {
        const cand = JSON.parse(sig.payload);
        if (c.pc.remoteDescription) await c.pc.addIceCandidate(cand).catch(() => {});
        else c.iceQueue.push(cand);
      }
    }
    const st = j.call && j.call.status;
    if (st === 'active' && c.role === 'caller' && !c.offerSent) {
      c.offerSent = true; stopRing(); c.state = 'connecting';
      setCallStatus('در حال وصل شدن…');
      const offer = tuneDesc(await c.pc.createOffer({ offerToReceiveAudio: true }));
      await c.pc.setLocalDescription(offer);
      await api('voice_signal', { call_id: c.id, kind: 'offer', payload: JSON.stringify(offer) }, 12000);
      flushIce(c);
    } else if (['declined', 'busy', 'missed', 'cancelled', 'ended'].includes(st) && !c.done) {
      toast(st === 'declined' ? 'تماس رد شد' : st === 'busy' ? 'مصروف است — در تماس دیگر است'
        : st === 'missed' ? 'جواب داده نشد' : 'تماس تمام شد');
      endVoiceCall(false);
      if (currentView().name === 'thread') loadThread(false).catch(() => {});
      return;
    }
  } catch (e) { /* next poll */ }
  if (S.call === c && !c.done)
    c.pollT = setTimeout(pollCallSignals, c.state === 'connected' ? 2500 : 700);
}
async function startVoiceCall(peer) {
  if (S.call) { toast('یک تماس در حال انجام است'); return; }
  if (!navigator.mediaDevices || !window.RTCPeerConnection) { toast('این گوشی تماس صوتی را پشتیبانی نمی‌کند'); return; }
  let stream;
  try { stream = await getMic(); }
  catch (e) { toast('اجازهٔ میکروفون داده نشد — در تنظیمات گوشی اجازه بدهید'); return; }
  callOverlay(peer, 'در حال وصل شدن…'); // NOT ringing yet — server checks presence first
  try {
    const j = await api('voice_start', { user_id: peer.id }, 15000);
    if (j.offline) {
      stream.getTracks().forEach(tr => tr.stop());
      const el = $('tcCall'); if (el) el.remove();
      toast('📵 ' + peer.name + ' آفلاین است — تماس از دست رفت در گفتگو ثبت شد');
      if (currentView().name === 'thread') loadThread(false).catch(() => {});
      return;
    }
    if (j.busy) {
      stream.getTracks().forEach(tr => tr.stop());
      const el = $('tcCall'); if (el) el.remove();
      toast('📞 ' + peer.name + ' مصروف است — در تماس دیگر است');
      if (currentView().name === 'thread') loadThread(false).catch(() => {});
      return;
    }
    const call = { id: j.call.id, peer, stream, role: 'caller', state: 'ringing',
      after: 0, done: false, startedAt: Date.now(), restarts: 0 };
    S.call = call;
    setCallStatus('زنگ می‌خورد… 📞'); // callee is online: real ringing
    startRing(false);
    await makePeer(call);
    pollCallSignals();
    call.ringT = setTimeout(() => {
      if (S.call === call && call.state === 'ringing') {
        toast('جواب داده نشد — تماس از دست رفت');
        endVoiceCall(true);
        if (currentView().name === 'thread') loadThread(false).catch(() => {});
      }
    }, RING_TIMEOUT_MS);
  } catch (e) {
    stream.getTracks().forEach(tr => tr.stop());
    const el = $('tcCall'); if (el) el.remove();
    toast(e && e.message === 'blocked' ? 'این شخص تماس نمی‌پذیرد' : 'تماس شروع نشد — انترنت را بررسی کنید');
  }
}
function maybeIncoming(inc) {
  if (!inc) return;
  if (S.call) { // already in a call: honest busy, never steal the live call
    if (S.call.id !== +inc.id) api('voice_decline', { call_id: inc.id, reason: 'busy' }).catch(() => {});
    return;
  }
  if (S.incomingShown === +inc.id) return;
  S.incomingShown = +inc.id;
  const peer = { id: inc.caller, name: inc.caller_name, username: inc.caller_username, avatar: inc.caller_avatar };
  startRing(true);
  sheet(`<div style="text-align:center">${avatar(peer.name, peer.avatar, 84, true)}
    <h3 dir="auto">📞 ${esc(peer.name)}</h3><p>تماس صوتی · Voice call</p></div>
    <button class="tc-btn" data-act="call-accept">جواب دادن ✓</button>
    <button class="tc-btn danger" data-act="call-decline">رد کردن</button>`);
  S._incoming = { id: +inc.id, peer };
  setTimeout(() => {
    if (S._incoming && S._incoming.id === +inc.id && !S.call) {
      S._incoming = null; stopRing(); closeSheetDom();
      toast('📞 تماس از دست رفت از ' + peer.name);
      if (currentView().name === 'thread') loadThread(false).catch(() => {});
    }
  }, 40000);
}
async function acceptVoiceCall() {
  const inc = S._incoming; if (!inc) return;
  S._incoming = null; stopRing(); closeSheetDom();
  let stream;
  try { stream = await getMic(); }
  catch (e) { toast('اجازهٔ میکروفون داده نشد'); api('voice_decline', { call_id: inc.id }).catch(() => {}); return; }
  try {
    await api('voice_answer', { call_id: inc.id }, 12000);
  } catch (e) {
    stream.getTracks().forEach(tr => tr.stop());
    toast('تماس تمام شده است');
    return;
  }
  const call = { id: inc.id, peer: inc.peer, stream, role: 'callee', state: 'connecting',
    after: 0, done: false, startedAt: Date.now(), restarts: 0 };
  S.call = call;
  callOverlay(inc.peer, 'در حال وصل شدن…');
  await makePeer(call);
  pollCallSignals();
}
function endVoiceCall(tellServer) {
  const c = S.call;
  stopRing();
  if (!c) { const el = $('tcCall'); if (el) el.remove(); return; }
  c.done = true;
  clearTimeout(c.pollT); clearTimeout(c.ringT); clearTimeout(c.discT); clearTimeout(c.iceFlushT);
  if (c.timer) clearInterval(c.timer);
  if (c.wakeLock) try { c.wakeLock.release(); } catch (e) {}
  if (c.pc) try { c.pc.close(); } catch (e) {}
  if (c.stream) c.stream.getTracks().forEach(tr => tr.stop());
  if (tellServer) api('voice_end', { call_id: c.id }).catch(() => {});
  S.call = null;
  const el = $('tcCall'); if (el) el.remove();
}

/* ---------- render dispatch ---------- */
function render() {
  if (!S.root) return;
  applyTheme();
  const v = currentView().name;
  if (v === 'auth') renderAuth();
  else if (v === 'list') renderList();
  else if (v === 'thread') { renderThread(); loadThread(true).catch(() => {}); }
  else if (v === 'channel') { if (S.channel) renderChannel(); else loadChannel(true).catch(e => toast(errText(e))); }
  else if (v === 'inbox') renderInbox();
  else if (v === 'profile') renderProfile();
}

/* ---------- events (one delegation, no inline onclick) ---------- */
async function onAct(act, el) {
  const t = S.thread;
  switch (act) {
    case 'back': goBack(); break;
    case 'sheet-close': closeSheet(); break;
    case 'confirm-ok': { const cb = S._confirmCb; S._confirmCb = null; closeSheet(); if (cb) cb(); break; }
    case 'auth-mode': S.authMode = el.dataset.mode; renderAuth(); break;
    case 'auth-go': doAuth(); break;
    case 'auth-eye': { const p=$('tcPass'); if(p){p.type=p.type==='password'?'text':'password'; el.textContent=p.type==='password'?'👁️':'🙈'; p.focus();} break; }
    case 'use-username': { const i = $('tcUser'); if (i) { i.value = el.dataset.u; onUsernameInput(el.dataset.u); } break; }
    case 'sign-out': signOut(); break;
    case 'retry-home': S.homeError = null; renderListBody(); loadHome(false); break;
    case 'retry-search': S.searchState = 'loading'; S.listSig = ''; renderListBody(); runSearch(S.searchQ.replace(/^@/, '').toLowerCase()); break;
    case 'open-profile': closeSheetDom(); navTo({ name: 'profile' }); break;
    case 'open-manager': closeSheetDom(); openManager(); break;
    case 'mgr-register': S._mgrGate = false; S.authMode = 'register'; closeSheet(); renderAuth();
      { const n = $('tcName'); if (n) n.focus(); } break;
    case 'mgr-login': S._mgrGate = false; S.authMode = 'login'; closeSheet(); renderAuth();
      { const u = $('tcUser'); if (u) u.focus(); } break;
    case 'mgr-cancel': closeSheet(); break;
    case 'open-inbox': closeSheetDom(); loadInbox(true).catch(e => toast(errText(e))); break;
    case 'open-stats': closeChat(); setTimeout(() => { if (window.tqAdminEntry) tqAdminEntry(); }, 60); break;
    case 'open-dm-thread': { const u = S.inbox.find(x => +x.id === +el.dataset.thread);
      openThread({ kind: 'dm', threadId: +el.dataset.thread, title: el.dataset.name, isOwner: true,
        other: u ? { id: u.user_id, name: u.name, username: u.username, avatar: u.avatar, last_seen: u.last_seen } : null }); break; }
    case 'open-channel': closeSheetDom(); loadChannel(true).catch(e => toast(errText(e))); break;
    case 'open-p2p': { const d = ((S.home || {}).directs || []).find(x => +x.id === +el.dataset.thread);
      openThread({ kind: 'p2p', otherId: +el.dataset.id, threadId: +el.dataset.thread || null,
        other: d ? d.other : null, title: d ? d.other.name : '' }); break; }
    case 'open-group': { const g = ((S.home || {}).groups || []).find(x => +x.id === +el.dataset.id);
      openThread({ kind: 'group', groupId: +el.dataset.id, group: g || null, title: g ? g.name : '' }); break; }
    case 'open-user': userSheet(+el.dataset.id); break;
    case 'message-user': { const u = S._sheetUser; closeSheetDom();
      if (u) openThread({ kind: 'p2p', otherId: u.id, title: u.name, other: u }); break; }
    case 'new-menu': newMenuSheet(); break;
    case 'new-group':
      sheet(`<h3>👥 گروه تازه · New group</h3>
        <label class="tc-label">نام گروه</label>
        <input class="tc-field" id="tcGroupName" dir="auto" placeholder="مثال: حلقهٔ حفظ">
        <button class="tc-btn" data-act="create-group">ساختن گروه ✓</button>
        <button class="tc-btn ghost" data-act="sheet-close">لغو</button>`); break;
    case 'create-group': {
      const name = $('tcGroupName').value.trim();
      if (!name) { toast(ERR.name); break; }
      try {
        const j = await api('create_group', { name });
        closeSheet(); toast('گروه ساخته شد 🌙');
        await loadHome(false).catch(() => {});
        openThread({ kind: 'group', groupId: j.group.id, title: j.group.name });
      } catch (e) { toast(errText(e)); } break; }
    case 'join-group':
      sheet(`<h3>🔗 پیوستن به گروه</h3>
        <label class="tc-label">کد دعوت یا لینک</label>
        <input class="tc-field" id="tcInvite" dir="ltr" placeholder="invite code" autocapitalize="none" spellcheck="false">
        <button class="tc-btn" data-act="join-preview">دیدن گروه</button>
        <button class="tc-btn ghost" data-act="sheet-close">لغو</button>`); break;
    case 'join-preview': {
      let code = $('tcInvite').value.trim();
      const m = code.match(/invite=([\w-]+)/); if (m) code = m[1];
      try {
        const j = await api('join_preview', { invite: code });
        S._joinCode = code;
        sheet(`<div style="text-align:center">${avatar(j.group.name, j.group.photo, 76)}
          <h3 dir="auto">${esc(j.group.name)}</h3>
          <p>${j.group.members} members</p>
          ${j.group.description ? `<p dir="auto">${esc(j.group.description)}</p>` : ''}</div>
          ${j.group.already ? '<p style="text-align:center">شما عضو این گروه هستید ✓</p>'
            : '<button class="tc-btn" data-act="join-do">پیوستن ✓ Join</button>'}
          <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
      } catch (e) { toast(errText(e)); } break; }
    case 'join-do':
      try {
        const j = await api('join', { invite: S._joinCode });
        closeSheet(); toast('به گروه پیوستید 🌙');
        await loadHome(false).catch(() => {});
        openThread({ kind: 'group', groupId: j.group.id, title: j.group.name });
      } catch (e) { toast(errText(e)); } break;
    case 'thread-info':
      if (t.kind === 'group') groupInfoSheet();
      else if (t.other) userSheet(t.other.id);
      else if (t.kind === 'dm') sheet(`<div style="text-align:center"><div class="tc-popico">🕌</div>
        <h3>پیام به مدیر مدرسه</h3><p dir="auto">${esc(MGR)}</p>
        <p dir="auto">پیام شما فقط به صندوق مدیر مدرسه می‌رود و هیچ‌کس دیگر نمی‌بیند 🔒</p></div>
        <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
      break;
    case 'copy-invite': copyText(el.dataset.link, 'لینک دعوت کاپی شد ✓'); break;
    case 'leave-group':
      confirmSheet('ترک گروه؟', 'از این گروه بیرون می‌شوید.', 'ترک گروه', true, async () => {
        try { await api('leave', { group_id: t.groupId }); toast('گروه را ترک کردید'); goBack(); loadHome(false).catch(() => {}); }
        catch (e) { toast(errText(e)); }
      }); break;
    case 'jump-bottom': { const el = $('tcMsgs'); if (el) el.scrollTop = el.scrollHeight;
      if (t) t._newBelow = 0; const pill = $('tcNewPill'); if (pill) pill.hidden = true; break; }
    case 'gift-open': if (t && (t.kind === 'p2p' || t.kind === 'dm')) giftPickerSheet(); break;
    case 'gift-preview': giftPickerSheet(el.dataset.id); break;
    case 'gift-send': closeSheet(); sendMessage('gift', el.dataset.id); toast('🎁 در حال فرستادن هدیه…', '🎁'); break;
    case 'gift-view': closeSheetDom(); if (S._menuMsg) giftViewSheet(S._menuMsg); break;
    case 'gift-pin': { const r = toggleGiftPin(el.dataset.id);
      if (r !== null) { closeSheet(); if (currentView().name === 'profile') renderProfile(); } break; }
    case 'emoji-toggle': { const p = $('tcEmoji'); if (p) p.classList.toggle('open'); break; }
    case 'emoji': { const e = el.dataset.e;
      const recent = [e, ...emojiList('tc-emoji-recent').filter(x => x !== e)].slice(0, 16);
      try { localStorage.setItem('tc-emoji-recent', JSON.stringify(recent)); } catch (err) {}
      const p = $('tcEmoji'); if (p) p.innerHTML = emojiPanelHtml();
      const i = $('tcText'); if (i) { i.value += e; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } break; }
    case 'themes': sheet(`<h3>🎨 تم گفتگو · Chat theme</h3>
      <div class="tc-themes">${THEMES.map(([k, label]) => `<button class="tc-theme ${getTheme() === k ? 'on' : ''}" data-act="theme-set" data-th="${k}">${label}</button>`).join('')}</div>
      <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`); break;
    case 'theme-set': setTheme(el.dataset.th);
      if (currentView().name === 'profile') renderProfile();
      else { closeSheet(); render(); } break;
    case 'quote-jump': { const target = S.root.querySelector(`.tc-b[data-id="${el.dataset.id}"]`);
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.add('flash'); setTimeout(() => target.classList.remove('flash'), 1600); }
      break; }
    case 'voice-call': if (t && t.other) startVoiceCall(t.other); break;
    case 'call-accept': acceptVoiceCall(); break;
    case 'call-decline': { const inc = S._incoming; S._incoming = null; stopRing(); closeSheet();
      if (inc) api('voice_decline', { call_id: inc.id }).catch(() => {}); break; }
    case 'attach': { const f = $('tcPhoto'); if (f) f.click(); break; }
    case 'send': {
      const i = $('tcText'), text = i ? i.value.trim() : '';
      if (!text) { toggleRec(); break; }
      i.value = ''; S.drafts[threadKey()] = '';
      const b = $('tcSendBtn'); if (b) b.textContent = '🎤';
      sendMessage('text', text); break; }
    case 'rec-stop': stopRec(false); break;
    case 'rec-cancel': stopRec(true); { const bar = $('tcRecBar'); if (bar) bar.innerHTML = ''; } break;
    case 'cancel-reply': S.reply = null; { const rb = $('tcReplyBar'); if (rb) rb.innerHTML = ''; } break;
    case 'cancel-edit': S.edit = null; { const rb = $('tcReplyBar'); if (rb) rb.innerHTML = '';
      const i = $('tcText'); if (i) { i.value = ''; S.drafts[threadKey()] = ''; } } break;
    case 'msg-menu': {
      if (el.closest('button,audio')) break;
      const m = t.messages.find(x => (el.dataset.id && +x.id === +el.dataset.id) ||
        (el.dataset.cid && x.cid === el.dataset.cid));
      if (m) msgMenu(m); break; }
    case 'react': closeSheet(); reactMsg(S._menuMsg, el.dataset.e); break;
    case 'msg-reply': S.reply = S._menuMsg; S.edit = null; closeSheet();
      { const rb = $('tcReplyBar'); if (rb) rb.innerHTML = replyBarHtml();
        const i = $('tcText'); if (i) i.focus(); } break;
    case 'msg-copy': closeSheet(); copyText(S._menuMsg.body); break;
    case 'msg-edit': S.edit = S._menuMsg; S.reply = null; closeSheet();
      { const rb = $('tcReplyBar'); if (rb) rb.innerHTML = replyBarHtml();
        const i = $('tcText'); if (i) { i.value = S.edit.body; i.focus(); } } break;
    case 'msg-delete-me': case 'msg-delete-both': {
      const m = S._menuMsg, both = act === 'msg-delete-both';
      confirmSheet(both ? 'حذف برای هر دو؟' : 'حذف برای من؟',
        both ? 'پیام برای هر دو طرف حذف می‌شود. (تا ۴۸ ساعت)' : 'پیام فقط از گوشی شما حذف می‌شود.',
        'حذف', true, async () => {
          const a = t.kind === 'p2p' ? 'p2p_delete' : t.kind === 'dm' ? 'dm_delete' : (both ? 'delete' : 'delete_me');
          const d = t.kind === 'group' ? { group_id: t.groupId, id: m.id } : { thread_id: t.threadId, id: m.id, mode: both ? 'both' : 'me' };
          if (both) { m.deleted = true; m.body = ''; } else t.messages = t.messages.filter(x => x !== m);
          S.msgSig = ''; renderThreadBody(false); cacheThread();
          try { await api(a, d); } catch (e) { toast(errText(e)); loadThread(true).catch(() => {}); }
        }); break; }
    /* channel */
    case 'channel-info': channelInfoSheet(); break;
    case 'ch-join': channelAction('channel_join', {}, () => toast('به کانال پیوستید 📣')); break;
    case 'ch-mute': closeSheetDom(); channelAction('channel_mute', { muted: !S.channel.muted },
      () => toast(S.channel.muted ? 'کانال بی‌صدا شد 🔕' : 'صدای کانال روشن شد 🔔')); break;
    case 'ch-leave':
      confirmSheet('ترک کانال؟', 'از کانال بیرون می‌شوید. هر وقت خواستید دوباره بپیوندید.', 'ترک کانال', true,
        () => { closeSheetDom(); channelAction('channel_leave'); }); break;
    case 'ch-react': {
      el.disabled = true;
      try { await api('channel_react', { id: +el.dataset.id, emoji: el.dataset.e }); await loadChannel(false); }
      catch (e) { toast(errText(e)); }
      break; }
    case 'ch-attach': { const f = $('tcChPhoto'); if (f) f.click(); break; }
    case 'ch-photo-clear': S.chPhoto = null; updateChPhotoBar(); break;
    case 'ch-post': {
      const i = $('tcChText'), body = i ? i.value.trim() : '';
      if (!body && !S.chPhoto) { toast('متن یا عکس بگذارید'); break; }
      el.disabled = true;
      try {
        await api('channel_post', { body, photo: S.chPhoto || null, cid: cid() });
        S.chPhoto = null; S.drafts.channel = ''; if (i) i.value = '';
        const foot = $('tcChFoot'); if (foot) foot.dataset.mode = '';
        await loadChannel(false);
        const msgs = $('tcChMsgs'); if (msgs) msgs.scrollTop = msgs.scrollHeight;
        toast('پست نشر شد 📣');
      } catch (e) { toast(errText(e)); }
      el.disabled = false; break; }
    case 'post-menu': {
      if (el.closest('button')) break;
      const p = S.posts.find(x => +x.id === +el.dataset.id);
      if (p) postMenu(p); break; }
    case 'post-copy': closeSheet(); copyText(S._menuPost.body || ''); break;
    case 'post-share': closeSheet();
      copyText(location.origin + location.pathname + '?channel=1&post=' + S._menuPost.id, 'لینک پست کاپی شد ✓'); break;
    case 'post-edit': {
      const p = S._menuPost;
      sheet(`<h3>✏️ ویرایش پست</h3>
        <textarea class="tc-field" id="tcPostEdit" rows="5" dir="auto">${esc(p.body || '')}</textarea>
        <button class="tc-btn" data-act="post-edit-save">ذخیره ✓</button>
        <button class="tc-btn ghost" data-act="sheet-close">لغو</button>`); break; }
    case 'post-edit-save':
      try { await api('channel_edit', { id: S._menuPost.id, body: $('tcPostEdit').value.trim() });
        closeSheet(); await loadChannel(false); toast('پست ویرایش شد ✓'); }
      catch (e) { toast(errText(e)); } break;
    case 'post-pin': closeSheet();
      channelAction('channel_pin', { id: S._menuPost.id, pinned: !S._menuPost.pinned },
        () => loadChannel(false)); break;
    case 'post-delete': {
      const p = S._menuPost;
      confirmSheet('حذف پست؟', 'این پست از کانال حذف می‌شود.', 'حذف', true, async () => {
        try { await api('channel_delete', { id: p.id }); await loadChannel(false); toast('پست حذف شد'); }
        catch (e) { toast(errText(e)); }
      }); break; }
    case 'ch-jump': {
      const target = S.root.querySelector(`[data-act="post-menu"][data-id="${el.dataset.id}"]`);
      if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.style.outline = '2px solid #c9a45c'; setTimeout(() => target.style.outline = '', 1600); }
      break; }
    case 'ch-share': copyText(location.origin + location.pathname + '?channel=1', 'لینک کانال کاپی شد ✓'); break;
    case 'channel-search':
      sheet(`<h3>🔍 جستجو در کانال</h3>
        <input class="tc-field" id="tcChSearch" dir="auto" placeholder="یک کلمه بنویسید">
        <button class="tc-btn" data-act="ch-search-do">جستجو</button>
        <div id="tcChSearchOut"></div>
        <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`); break;
    case 'ch-search-do': {
      const q = $('tcChSearch').value.trim(); if (!q) break;
      try {
        const j = await api('channel_search', { q });
        $('tcChSearchOut').innerHTML = (j.posts || []).length
          ? j.posts.map(p => `<div class="tc-row" style="cursor:default"><span class="tc-grow" dir="auto">${esc(p.body || '📷')}</span><span class="tc-tm">${clock(p.created_at)}</span></div>`).join('')
          : '<div class="tc-empty">چیزی پیدا نشد</div>';
      } catch (e) { toast(errText(e)); } break; }
    case 'ch-edit-info': {
      const ch = S.channel;
      sheet(`<h3>✏️ ویرایش کانال</h3>
        <label class="tc-label">نام کانال</label>
        <input class="tc-field" id="tcChName" value="${esc(ch.name)}" dir="auto">
        <label class="tc-label">دربارهٔ کانال</label>
        <textarea class="tc-field" id="tcChBio" rows="3" dir="auto">${esc(ch.bio || '')}</textarea>
        <button class="tc-btn" data-act="ch-info-save">ذخیره ✓</button>
        <button class="tc-btn ghost" data-act="sheet-close">لغو</button>`); break; }
    case 'ch-info-save':
      try { await api('channel_update', { name: $('tcChName').value.trim(), bio: $('tcChBio').value.trim() });
        closeSheet(); await loadChannel(false); toast('کانال ذخیره شد ✓'); }
      catch (e) { toast(errText(e)); } break;
    case 'ch-admin-add': {
      const u = $('tcChAdminUser').value.trim(); if (!u) break;
      try { await api('channel_admin_add', { username: u }); closeSheet(); await loadChannel(false); toast('ادمین اضافه شد ⭐'); }
      catch (e) { toast(errText(e)); } break; }
    case 'ch-admin-remove':
      try { await api('channel_admin_remove', { user_id: +el.dataset.id }); closeSheet(); await loadChannel(false); toast('ادمین حذف شد'); }
      catch (e) { toast(errText(e)); } break;
    /* profile / roles */
    case 'profile-save': saveProfile(); break;
    case 'claim-role': {
      const code = $('tcClaimCode').value.trim();
      if (!code) { toast('کد مدیر را بنویسید'); break; }
      el.disabled = true;
      try {
        const j = await api('manager_claim', { code });
        toast(j.role === 'manager' ? '🕌 شما مدیر مدرسه شدید' : '⭐ شما ادمین شدید');
        await loadHome(false); render();
      } catch (e) { el.disabled = false; toast(errText(e)); }
      break; }
    case 'admin-promote': case 'admin-demote': {
      const u = $('tcAdminUser').value.trim(); if (!u) { toast('نام کاربری را بنویسید'); break; }
      try {
        await api(act === 'admin-promote' ? 'admin_promote' : 'admin_demote', { username: u });
        toast(act === 'admin-promote' ? 'ادمین شد ⭐' : 'ادمین حذف شد');
        await loadHome(false); render();
      } catch (e) { toast(errText(e)); } break; }
    case 'delete-account':
      sheet(`<div style="text-align:center"><div class="tc-popico">⚠️</div>
        <h3>حذف حساب من؟</h3><p>حساب و پیام‌های شما حذف می‌شود و برنمی‌گردد.</p></div>
        <label class="tc-label">رمز عبور شما</label>
        <input class="tc-field" id="tcDelPass" type="password" autocomplete="current-password">
        <button class="tc-btn danger" data-act="delete-account-do">بلی، حسابم حذف شود</button>
        <button class="tc-btn ghost" data-act="sheet-close">لغو</button>`); break;
    case 'delete-account-do':
      try {
        await api('delete_account', { current_password: $('tcDelPass').value });
        closeSheetDom(); signOut(); toast('حساب حذف شد');
      } catch (e) { toast(errText(e)); } break;
  }
}
function bindEvents() {
  // swipe-to-reply (either direction, like Angi/Telegram) + vibration
  let swipe = null;
  S.root.addEventListener('pointerdown', e => {
    const row = e.target.closest('[data-act="open-p2p"],[data-act="open-group"]');
    if (row && S.home) { // prefetch: thread data starts loading on touch
      const key = row.dataset.act + row.dataset.id;
      if (!S._prefetch || S._prefetch !== key) { S._prefetch = key;
        if (row.dataset.act === 'open-p2p' && row.dataset.thread)
          api('p2p_thread', { thread_id: +row.dataset.thread }).then(j => {
            const d = (S.home.directs || []).find(x => +x.id === +row.dataset.thread);
            if (S.me) cacheSet('tc-thread-' + S.me.id + '-p2p:' + row.dataset.thread, { uid: +S.me.id, messages: (j.messages || []).filter(m => m.kind === 'text' || m.kind === 'gift').slice(-60), other: j.other, title: j.other && j.other.name });
          }).catch(() => {});
      }
    }
    const b = e.target.closest('.tc-b');
    if (!b || e.target.closest('audio,button,.tc-quote')) return;
    swipe = { b, x0: e.clientX, y0: e.clientY, dx: 0, active: false };
  });
  S.root.addEventListener('pointermove', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x0, dy = e.clientY - swipe.y0;
    if (!swipe.active && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6) swipe.active = true;
    if (!swipe.active) return;
    swipe.dx = Math.max(-84, Math.min(84, dx));
    swipe.b.style.willChange = 'transform';
    swipe.b.style.transform = `translateX(${swipe.dx}px)`;
    const ico = swipe.b.parentElement && swipe.b.parentElement.querySelector('.tc-swipeico');
    if (ico) ico.style.opacity = Math.min(1, Math.abs(swipe.dx) / 55);
  });
  const endSwipe = () => {
    if (!swipe) return;
    const { b, dx, active } = swipe; swipe = null;
    b.style.transition = 'transform .18s'; b.style.transform = ''; b.style.willChange = '';
    setTimeout(() => { b.style.transition = ''; }, 200);
    const ico = b.parentElement && b.parentElement.querySelector('.tc-swipeico');
    if (ico) ico.style.opacity = 0;
    if (active && Math.abs(dx) >= 55 && S.thread) {
      const m = S.thread.messages.find(x => (b.dataset.id && +x.id === +b.dataset.id) ||
        (b.dataset.cid && x.cid === b.dataset.cid));
      if (m && !m.deleted) {
        try { navigator.vibrate && navigator.vibrate(18); } catch (e) {}
        S.reply = m; S.edit = null;
        const rb = $('tcReplyBar'); if (rb) rb.innerHTML = replyBarHtml();
        const i = $('tcText'); if (i) i.focus();
      }
    }
    if (active && Math.abs(dx) > 14) { S._swipeClickGuard = Date.now(); }
  };
  S.root.addEventListener('pointerup', endSwipe);
  S.root.addEventListener('pointercancel', endSwipe);
  // long-press emoji = favorite toggle
  let lpT = null;
  S.root.addEventListener('pointerdown', e => {
    const btn = e.target.closest('[data-act="emoji"]');
    if (!btn) return;
    lpT = setTimeout(() => {
      const em = btn.dataset.e;
      let fav = emojiList('tc-emoji-fav');
      fav = fav.includes(em) ? fav.filter(x => x !== em) : [em, ...fav].slice(0, 16);
      try { localStorage.setItem('tc-emoji-fav', JSON.stringify(fav)); } catch (err) {}
      const p = $('tcEmoji'); if (p) p.innerHTML = emojiPanelHtml();
      try { navigator.vibrate && navigator.vibrate(15); } catch (err) {}
      S._swipeClickGuard = Date.now();
    }, 520);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(ev =>
    S.root.addEventListener(ev, () => { if (lpT) { clearTimeout(lpT); lpT = null; } }));
  S.root.addEventListener('scroll', e => {
    if (e.target && e.target.id === 'tcMsgs' &&
        e.target.scrollHeight - e.target.scrollTop - e.target.clientHeight < 160) {
      if (S.thread) S.thread._newBelow = 0;
      const pill = $('tcNewPill'); if (pill) pill.hidden = true;
    }
  }, true);
  S.root.addEventListener('click', e => {
    if (S._swipeClickGuard && Date.now() - S._swipeClickGuard < 350) return;
    const el = e.target.closest('[data-act]');
    if (!el || !S.root.contains(el)) return;
    const act = el.dataset.act;
    if (act === 'msg-menu' && e.target.closest('audio,button')) return;
    if (act === 'post-menu' && e.target.closest('button')) return;
    onAct(act, el).catch(err => toast(errText(err)));
  });
  S.root.addEventListener('input', e => {
    const id = e.target.id;
    if (id === 'tcUser' && S.authMode === 'register') onUsernameInput(e.target.value);
    else if (id === 'tcSearch') onSearchInput(e.target.value);
    else if (id === 'tcText') {
      S.drafts[threadKey()] = e.target.value;
      e.target.style.height = 'auto';
      e.target.style.height = Math.min(130, e.target.scrollHeight) + 'px';
      const b = $('tcSendBtn'); if (b) b.textContent = e.target.value.trim() ? '➤' : '🎤';
      const now = Date.now(), t = S.thread;
      if (t && now - S.typingSent > 4000) {
        S.typingSent = now;
        const a = t.kind === 'p2p' ? 'p2p_typing' : t.kind === 'dm' ? 'dm_typing' : 'typing';
        const d = t.kind === 'group' ? { group_id: t.groupId } : { thread_id: t.threadId };
        if (d.thread_id || d.group_id) api(a, d).catch(() => {});
      }
    }
    else if (id === 'tcChText') S.drafts.channel = e.target.value;
  });
  S.root.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'tcPass' || e.target.id === 'tcUser' || e.target.id === 'tcName') doAuth();
    else if (e.target.id === 'tcText' && !e.shiftKey && matchMedia('(pointer:fine)').matches) {
      e.preventDefault();
      const b = $('tcSendBtn'); if (b) b.click();
    }
  });
  S.root.addEventListener('change', async e => {
    const id = e.target.id, file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      if (id === 'tcPhoto') {
        const data = await compressImage(file, 900, 0.72);
        if (data.length > 680000) { toast('عکس بزرگ است'); return; }
        sendMessage('photo', data);
      } else if (id === 'tcChPhoto') {
        let data = await compressImage(file, 1000, 0.7);
        if (data.length > 270000) data = await compressImage(file, 700, 0.6);
        if (data.length > 270000) { toast(ERR['photo-big']); return; }
        S.chPhoto = data; updateChPhotoBar();
      } else if (id === 'tcAvatarFile') {
        const data = await compressImage(file, 256, 0.8);
        S._newAvatar = data;
        const prev = $('tcAvatarPreview');
        if (prev) prev.innerHTML = avatar(S.me.name, data, 96);
        toast('عکس انتخاب شد — ذخیره را بزنید ✓');
      }
    } catch (err) { toast('عکس خوانده نشد'); }
    e.target.value = '';
  });
}

/* ---------- open / close entry points ---------- */
window.openChat = function () {
  injectCss();
  try { window.__tqChatPending = false; } catch (e) {}
  if (S.root) return;
  const root = document.createElement('div');
  root.className = 'tcapp'; root.id = 'tcRoot';
  document.body.appendChild(root);
  S.root = root; bindEvents();
  S.stack = [{ name: S.token ? 'list' : 'auth' }];
  try { history.pushState({ tc: 1 }, ''); } catch (e) {}
  const params = new URLSearchParams(location.search);
  if (!S.token) { renderAuth(); return; }
  const _c = cacheGet('tq-home');
  if (_c && _c.home && _c.home.user && +_c.uid === storedUid() && storedUid()) { S.home = _c.home; S.me = _c.home.user; renderList(); }
  else root.innerHTML = '<div class="tc-empty" style="margin:auto">💬<br>گفتگو باز می‌شود…<br>یک لحظه 🌙</div>';
  startTimers();
  loadHome(true).then(async () => {
    if (S.pendingManager) { S.pendingManager = false; openManager(true); return; }
    if (params.get('channel')) {
      await loadChannel(true).catch(() => {});
      const postId = params.get('post');
      if (postId) setTimeout(() => {
        const el = S.root && S.root.querySelector(`[data-act="post-menu"][data-id="${postId}"]`);
        if (el) { el.scrollIntoView({ block: 'center' }); el.style.outline = '2px solid #c9a45c';
          setTimeout(() => el.style.outline = '', 2000); }
      }, 400);
    } else if (params.get('invite')) {
      S._joinCode = params.get('invite');
      try {
        const j = await api('join_preview', { invite: S._joinCode });
        sheet(`<div style="text-align:center">${avatar(j.group.name, j.group.photo, 76)}
          <h3 dir="auto">${esc(j.group.name)}</h3><p>${j.group.members} members</p></div>
          ${j.group.already ? '<p style="text-align:center">شما عضو این گروه هستید ✓</p>'
            : '<button class="tc-btn" data-act="join-do">پیوستن ✓ Join</button>'}
          <button class="tc-btn ghost" data-act="sheet-close">بستن</button>`);
      } catch (e) { /* bad invite: stay on list */ }
    }
  }).catch(() => {});
};
window.tqMessageManager = function () {
  if (S.root && S.me) { openManager(); return; }
  S.pendingManager = true;
  window.openChat();
  if (!S.token) managerNeedsAccount();
  // token but me not loaded yet: loadHome pending road opens the thread;
  // expired token: signOutSilent shows the gate sheet.
};
/* test hooks (harmless): lets the DOM harness drive real clicks */
window.__tc = { S, signOut, api, apiRetry, authApi, setToken, openThread, loadHome, loadThread, onSearchInput, runSearch, onStreamChange, flushOutbox, outboxAll, sendMessage, resetAccountState, wipeAccountCaches, GIFTS, giftSvg, giftCardHtml, giftMiniHtml, giftShelf, toggleGiftPin, preview, sheet, closeSheet, msgMenu, bindEvents, injectCss };
if (window.__tqPendingManager) { S.pendingManager = true; window.__tqPendingManager = false; }
if (window.__tqChatPending) { window.__tqChatPending = false; setTimeout(() => { window.openChat(); if (!S.token && S.pendingManager) managerNeedsAccount(); }, 0); }
})();
