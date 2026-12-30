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
const S = {
  token: '', me: null, home: null, stack: [], root: null,
  thread: null, channel: null, posts: [], chAdmins: [], inbox: [],
  reply: null, edit: null, drafts: {}, searchQ: '', searchUsers: [], searchState: '', homeError: null,
  authMode: 'register', pendingManager: false, suppressPop: 0,
  pollT: null, heartT: null, rec: null, chPhoto: null, sheetOpen: false,
  typingSent: 0, listSig: '', msgSig: ''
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
  login: 'نشست تمام شده — دوباره وارد شوید', server: 'مشکل سرور — دوباره کوشش کنید'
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
.tc-icon:active{background:#ffffff26}.tc-grow{flex:1;min-width:0}
.tc-signout{border:1px solid #c9a45c66;background:#3a1414;color:#ffd9d9;border-radius:99px;padding:10px 18px;font:inherit;font-weight:800;cursor:pointer;position:relative;z-index:6}
.tc-search{margin:12px 14px 4px;display:flex;align-items:center;gap:8px;background:#0d2d21;border:1px solid #ffffff1c;border-radius:99px;padding:0 16px}
.tc-search input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;padding:13px 0;min-width:0}
.tc-list{flex:1;overflow:auto;padding:8px 8px calc(24px + env(safe-area-inset-bottom))}
.tc-sec{color:#8fa58f;font-size:12px;font-weight:800;letter-spacing:.08em;margin:16px 12px 4px}
.tc-row{display:flex;gap:13px;align-items:center;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;padding:11px 10px;border-radius:20px;cursor:pointer}
.tc-row:active{background:#ffffff10}.tc-nm{font-weight:700;font-size:16.5px;display:flex;gap:8px;align-items:center;min-width:0}
.tc-nm span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc-pv{color:#a9bfa9;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.tc-tm{color:#8fa58f;font-size:12px;white-space:nowrap;text-align:right}
.tc-unread{background:#c9a45c;color:#122a1e;font-weight:800;font-size:12px;min-width:23px;height:23px;border-radius:99px;display:inline-grid;place-items:center;padding:0 7px;margin-top:5px}
.tc-mgr{margin:10px 6px 2px;display:flex;gap:13px;align-items:center;background:linear-gradient(145deg,#123d2b,#0a271c);border:1px solid #c9a45c77;border-radius:22px;padding:14px;width:calc(100% - 12px);color:inherit;font:inherit;text-align:left;cursor:pointer}
.tc-mgr .tc-nm{font-size:17px;color:#f6e7bd;white-space:nowrap}
.tc-pill{background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-weight:900;border-radius:99px;padding:10px 16px;white-space:nowrap}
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
.tc-autherr{display:none;background:linear-gradient(160deg,#6e1b1bee,#471212f2);backdrop-filter:blur(14px);border:1px solid #ff9d9d66;color:#ffe9e9;border-radius:16px;box-shadow:0 14px 34px #0008;padding:11px 13px;margin-top:14px;font-size:14px;line-height:1.8;text-align:right}.tc-autherr.show{display:block}.tc-passwrap{position:relative}.tc-passwrap .tc-field{padding-left:52px}.tc-eye{position:absolute;left:4px;top:50%;transform:translateY(-50%);width:42px;height:42px;display:grid;place-items:center;background:none;border:0;font-size:19px;cursor:pointer;padding:0;z-index:2}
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
.tc-sheetwrap{position:fixed;inset:0;z-index:120;background:#000b;backdrop-filter:blur(8px);animation:tcfade .2s;display:flex;align-items:flex-end;justify-content:center}
.tc-sheet{background:linear-gradient(180deg,#103626,#0a271c);border:1px solid #c9a45c55;border-bottom:0;border-radius:24px 24px 0 0;animation:tcsheet .26s cubic-bezier(.2,.9,.3,1.05);width:min(520px,100%);max-height:88dvh;overflow:auto;padding:20px 20px calc(22px + env(safe-area-inset-bottom));color:#f3efe4;direction:ltr;text-align:left}
@keyframes tcfade{from{opacity:0}}@keyframes tcsheet{from{transform:translateY(48px);opacity:.4}}.tc-grab{width:46px;height:5px;border-radius:99px;background:#ffffff33;margin:0 auto 14px}.tc-popico{width:74px;height:74px;margin:2px auto 12px;border-radius:50%;display:grid;place-items:center;font-size:35px;background:radial-gradient(circle at 35% 30%,#1d5c3a,#0d2d21);border:1px solid #c9a45c66;box-shadow:0 14px 34px #0008}.tc-sheet h3{margin:2px 0 8px;color:#f6e7bd;font-size:18px}.tc-sheet p{color:#cfe0cf;line-height:1.8}
.tc-menu{display:flex;flex-direction:column;gap:2px;margin-top:8px}
.tc-menu button{display:flex;gap:12px;align-items:center;background:none;border:0;color:#f3efe4;font:inherit;font-size:16px;padding:13px 10px;border-radius:14px;cursor:pointer;text-align:left}
.tc-menu button:active{background:#ffffff12}.tc-menu button.danger{color:#ff9d9d}
.tc-reactrow{display:flex;gap:6px;justify-content:center;padding:6px 0 2px}
.tc-reactrow button{font-size:27px;background:#ffffff10;border:0;border-radius:50%;width:52px;height:52px;cursor:pointer}
.tc-toast{pointer-events:none;position:fixed;top:calc(14px + env(safe-area-inset-top));left:50%;transform:translate(-50%,-16px);display:flex;gap:11px;align-items:center;z-index:210;background:linear-gradient(160deg,#123d2bee,#0a271cf2);backdrop-filter:blur(18px);color:#f3efe4;border:1px solid #c9a45c66;padding:13px 18px 13px 13px;border-radius:22px;font-weight:700;box-shadow:0 18px 44px #000c;opacity:0;transition:.25s;max-width:92vw;text-align:center}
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
.tc-signout{padding:7px 13px;font-size:13px}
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
  stopTimers(); stopRec(true);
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
  // v55 speed: thread/channel poll 3s (messages feel live); list/inbox
  // every 3rd tick (~9s) — far fewer requests on weak internet.
  S.pollT = setInterval(() => {
    pollTickN++;
    const v = currentView().name;
    if ((v === 'list' || v === 'inbox') && pollTickN % 3 !== 0) return;
    tick();
  }, 3000);
  S.heartT = setInterval(() => { if (S.me && !document.hidden) api('heartbeat').catch(() => {}); }, 45000);
}
async function tick() {
  if (!S.root || !S.me || document.hidden) return;
  const v = currentView().name;
  try {
    if (v === 'list') { await loadHome(false); }
    else if (v === 'thread') await loadThread(false);
    else if (v === 'channel') await loadChannel(false);
    else if (v === 'inbox') await loadInbox(false);
  } catch (e) { /* next tick retries */ }
}

/* ---------- sheet / popup ---------- */
function sheet(html) {
  closeSheetDom();
  const w = document.createElement('div');
  w.className = 'tc-sheetwrap'; w.id = 'tcSheetWrap';
  w.innerHTML = `<div class="tc-sheet" role="dialog"><div class="tc-grab"></div>${html}</div>`;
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
    setToken(j.token); S.me = j.user;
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
  setToken(''); S.me = null; S.home = null; S.thread = null;
  S.searchQ = ''; S.searchUsers = []; S.searchState = ''; S.homeError = null; S.reply = null; S.edit = null;
  try { localStorage.removeItem('tq-home'); localStorage.removeItem('tq-people'); } catch (e) {}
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
  if (homeLoading) return homeLoading; // one flight at a time, polls share it
  homeLoading = (async () => {
    // cached list first: instant screen on weak net, refresh behind it
    if (first && !S.home) {
      const c = cacheGet('tq-home');
      if (c && c.home && c.home.user) { S.home = c.home; S.me = c.home.user; navTo({ name: 'list' }, true); }
    }
    try {
      const j = await apiRetry('home');
      S.home = j; S.me = j.user; S.homeError = null; // success ALWAYS clears banner
      cacheSet('tq-home', { at: Date.now(), home: j });
      // v57: fresh sign-in lands on list — first load navigates from auth too
      if (first || (currentView().name === 'list' && !$('tcListBody'))) navTo({ name: 'list' }, true);
      else if (currentView().name === 'list') renderListBody();
    } catch (e) {
      if (e.status === 401) { signOutSilent(); return; }
      // only after 2/5/10s retries: one slim banner, cached list stays usable
      S.homeError = S.home ? 'انترنت ضعیف است — لیست ذخیره‌شده است' : 'انترنت نیست — دوباره کوشش کنید';
      toastOnce('net-home', S.homeError, '⚠️');
      if (first || (currentView().name === 'list' && !$('tcListBody'))) navTo({ name: 'list' }, true);
      else if (currentView().name === 'list') renderListBody();
    }
  })();
  homeLoading.finally(() => { homeLoading = null; });
  return homeLoading;
}
function signOutSilent() {
  setToken(''); S.me = null; S.home = null;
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
    <div class="tc-sub" dir="auto">${esc(me.name || '')}${me.username ? ' · @' + esc(me.username) : ''} · online${roleBadge()}</div></div>
    <button class="tc-icon" data-act="open-profile" aria-label="Profile">${me.avatar ? `<img class="tc-ava" style="--s:34px;width:34px;height:34px" src="${esc(me.avatar)}" alt="">` : '👤'}</button>
    <button class="tc-signout" data-act="sign-out">خروج</button></div>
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
  const cached = (cacheGet('tq-people') || {})[key];
  S.searchUsers = Array.isArray(cached) ? cached : [];
  S.searchState = 'loading';
  renderListBody();
  searchT = setTimeout(() => runSearch(key), 350);
}
async function runSearch(key) {
  const seq = ++searchSeq;
  try {
    const j = await apiRetry('search_users', { q: key });
    if (seq !== searchSeq) return; // newer typing won
    S.searchUsers = j.users || []; S.searchState = 'done';
    const all = cacheGet('tq-people') || {};
    all[key] = S.searchUsers;
    const keys = Object.keys(all); if (keys.length > 12) delete all[keys[0]];
    cacheSet('tq-people', all);
  } catch (e) {
    if (seq !== searchSeq) return;
    if (e.status === 401) { signOutSilent(); return; }
    S.searchState = 'error'; // honest: NOT "nobody found"
    if (!S.searchUsers.length) toastOnce('net-search', 'انترنت ضعیف است — جستجو دوباره کوشش می‌شود', '⚠️');
  }
  if (currentView().name === 'list') { S.listSig = ''; renderListBody(); }
}

/* ---------- generic thread: p2p | dm (manager) | group ---------- */
function openThread(t) {
  S.thread = { messages: [], seenOther: 0, typing: false, members: [], role: 'member', ...t };
  S.reply = null; S.edit = null; S.msgSig = '';
  navTo({ name: 'thread' });
  loadThread(true).catch(e => toast(errText(e)));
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
  const j = await api('dm_inbox');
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
async function loadThread(first) {
  const t = S.thread; if (!t) return;
  let j;
  if (t.kind === 'p2p') {
    j = await api('p2p_thread', t.threadId ? { thread_id: t.threadId } : { user_id: t.otherId });
    t.threadId = j.thread_id; t.other = j.other;
    t.title = j.other.name; t.subtitle = lastSeen(j.other);
    const so = (j.seen || []).find(x => +x.user_id !== +S.me.id);
    t.seenOther = so ? +so.last_id : 0;
    t.typing = !!(so && so.typing_until && new Date(so.typing_until) > new Date());
    t.messages = mergeTemp(j.messages || []);
  } else if (t.kind === 'dm') {
    j = await api('dm_thread', t.threadId ? { thread_id: t.threadId } : {});
    t.threadId = j.thread_id; t.isOwner = !!j.is_owner; t.other = j.other;
    if (t.isOwner && j.other) { t.title = j.other.name; t.subtitle = '@' + (j.other.username || '') + ' · ' + lastSeen(j.other); }
    const who = t.isOwner ? 'user' : 'owner';
    const so = (j.seen || []).find(x => x.who === who);
    t.seenOther = so ? +so.last_id : 0;
    t.typing = !!(so && so.typing_until && new Date(so.typing_until) > new Date());
    t.messages = mergeTemp(j.messages || []);
  } else {
    const [h, m] = await Promise.all([api('history', { group_id: t.groupId }), api('members', { group_id: t.groupId })]);
    t.messages = mergeTemp(h.messages || []);
    t.members = m.members || []; t.role = m.role; t.group = m.group;
    t.title = (m.group && m.group.name) || t.title;
    const online = t.members.filter(isOnline).length;
    t.subtitle = t.members.length + ' members' + (online ? ' · ' + online + ' online' : '');
    t.seenRows = m.seen || [];
    t.typingNames = t.members.filter(u => +u.id !== +S.me.id &&
      (t.seenRows.find(x => +x.user_id === +u.id) || {}).typing_until > new Date().toISOString()).map(u => u.name);
    t.typing = t.typingNames.length > 0;
  }
  const last = t.messages.filter(m => !m._temp).at(-1);
  if (last) markSeen(t, last.id);
  if (currentView().name === 'thread') renderThreadBody(first);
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
  if (m._temp) return m._failed ? '⚠️' : '🕐';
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
  else body = `<span dir="auto">${esc(m.body).replace(/\n/g, '<br>')}</span>`;
  const reacts = {};
  (m.reactions || []).forEach(r => { reacts[r.emoji] = reacts[r.emoji] || { n: 0, me: false }; reacts[r.emoji].n++; if (+r.user_id === +S.me.id) reacts[r.emoji].me = true; });
  return `<div class="tc-b ${mine ? 'mine' : ''}" data-act="msg-menu" data-id="${m.id || ''}" data-cid="${esc(m.cid || '')}">
    ${t.kind === 'group' && !mine ? `<div class="who" dir="auto">${esc(m.sender_name || '')}</div>` : ''}
    ${q ? `<div class="tc-quote" dir="auto">↩ ${esc(q.deleted ? 'پیام حذف شد' : preview(q.kind, q.body, q.sender_name))}</div>` : ''}
    ${body}
    ${Object.keys(reacts).length ? `<div class="tc-reacts">${Object.entries(reacts).map(([e, r]) => `<span class="tc-react ${r.me ? 'me' : ''}">${e} ${r.n}</span>`).join('')}</div>` : ''}
    <div class="meta">${m.edited ? 'edited · ' : ''}${m.created_at ? clock(m.created_at) : ''} ${mine ? msgTicks(t, m) : ''}</div>
  </div>`;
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
function composerHtml() {
  const key = threadKey();
  return `<div class="tc-compose">
    <div id="tcReplyBar">${replyBarHtml()}</div>
    <div class="tc-emoji" id="tcEmoji">${EMOJIS.map(e => `<button data-act="emoji" data-e="${e}">${e}</button>`).join('')}</div>
    <div id="tcRecBar"></div>
    <div class="tc-bar">
      <button class="tc-icon" data-act="emoji-toggle" aria-label="Emoji">😊</button>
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
function renderThread() {
  const t = S.thread;
  S.root.innerHTML = `
  <div class="tc-top"><button class="tc-icon" data-act="back">←</button>
    <button class="tc-grow" data-act="thread-info" style="display:flex;gap:11px;align-items:center;background:none;border:0;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:0">
      ${t.kind === 'dm' && !t.isOwner ? '<span class="tc-avw" style="--s:44px"><span class="tc-ava tc-ini" style="background:linear-gradient(145deg,#14532d,#0a271c)">🕌</span></span>'
        : avatar(t.title, t.other ? t.other.avatar : (t.group ? t.group.photo : null), 44, t.other && isOnline(t.other))}
      <span class="tc-grow"><span style="font-weight:800;font-size:17px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" dir="auto">${esc(t.title || '')}</span>
      <span class="tc-sub" id="tcThreadSub" dir="auto">${esc(t.subtitle || '')}</span></span>
    </button></div>
  <div class="tc-msgs" id="tcMsgs"><div class="tc-empty">🌙 در حال باز شدن…</div></div>
  ${composerHtml()}`;
  S.msgSig = '';
}
function renderThreadBody(first) {
  const t = S.thread, el = $('tcMsgs');
  if (!el || !t) return;
  const sub = $('tcThreadSub');
  if (sub) sub.textContent = t.typing ? 'typing… در حال نوشتن' : (t.subtitle || '');
  const html = threadMsgsHtml(t);
  if (html === S.msgSig && !first) return;
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  S.msgSig = html; el.innerHTML = html;
  if (first || nearBottom) el.scrollTop = el.scrollHeight;
}
async function sendMessage(kind, body, meta) {
  const t = S.thread;
  if (S.edit && kind === 'text') {
    const id = S.edit.id; S.edit = null;
    const a = t.kind === 'p2p' ? 'p2p_edit' : t.kind === 'dm' ? 'dm_edit' : 'edit';
    const d = t.kind === 'group' ? { group_id: t.groupId, id, body } : { thread_id: t.threadId, id, body };
    try { await api(a, d); await loadThread(false); } catch (e) { toast(errText(e)); }
    return;
  }
  const c = cid();
  const temp = { _temp: true, cid: c, sender: S.me.id, sender_name: S.me.name, kind, body,
    reply_to: S.reply ? S.reply.id : null, created_at: new Date().toISOString(), reactions: [] };
  t.messages.push(temp); S.reply = null;
  const rb = $('tcReplyBar'); if (rb) rb.innerHTML = '';
  renderThreadBody(false);
  const el = $('tcMsgs'); if (el) el.scrollTop = el.scrollHeight;
  const a = t.kind === 'p2p' ? 'p2p_send' : t.kind === 'dm' ? 'dm_send' : 'send';
  const d = { kind, body, meta: meta || '', cid: c, reply_to: temp.reply_to };
  if (t.kind === 'group') d.group_id = t.groupId;
  else if (t.threadId) d.thread_id = t.threadId;
  else if (t.otherId) d.user_id = t.otherId;
  try {
    const j = await api(a, d);
    if (j.thread_id) t.threadId = j.thread_id;
    const i = t.messages.findIndex(m => m.cid === c);
    if (i >= 0 && j.message) t.messages[i] = { ...j.message, reactions: j.message.reactions || [] };
    S.msgSig = ''; renderThreadBody(false);
  } catch (e) {
    temp._failed = true; S.msgSig = ''; renderThreadBody(false);
    toast(errText(e) + ' — روی پیام بزنید تا دوباره فرستاده شود');
  }
}
function msgMenu(m) {
  const t = S.thread, mine = +m.sender === +S.me.id;
  if (m._temp) {
    if (m._failed) confirmSheet('پیام فرستاده نشد', 'دوباره فرستاده شود؟', 'بفرست ✓', false, () => {
      t.messages = t.messages.filter(x => x.cid !== m.cid); S.msgSig = '';
      sendMessage(m.kind, m.body, m.meta);
    });
    return;
  }
  S._menuMsg = m;
  sheet(`<div class="tc-reactrow">${['🤲', '❤️', '👍', '😂', '😢', '🙏'].map(e =>
      `<button data-act="react" data-e="${e}">${e}</button>`).join('')}</div>
    <div class="tc-menu">
      <button data-act="msg-reply">↩️ Reply · جواب</button>
      ${m.kind === 'text' && !m.deleted ? '<button data-act="msg-copy">📋 Copy · کاپی</button>' : ''}
      ${mine && m.kind === 'text' && !m.deleted ? '<button data-act="msg-edit">✏️ Edit · ویرایش</button>' : ''}
      ${mine && !m.deleted ? '<button class="danger" data-act="msg-delete">🗑️ Delete · حذف</button>' : ''}
      <button data-act="sheet-close">✕ بستن</button>
    </div>`);
}
async function reactMsg(m, emoji) {
  const t = S.thread;
  const a = t.kind === 'p2p' ? 'p2p_react' : t.kind === 'dm' ? 'dm_react' : 'react';
  const d = t.kind === 'group' ? { group_id: t.groupId, id: m.id, emoji } : { thread_id: t.threadId, id: m.id, emoji };
  try { await api(a, d); await loadThread(false); } catch (e) { toast(errText(e)); }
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
  const j = await api('channel_open');
  S.channel = j.channel; S.posts = j.posts || []; S.chAdmins = j.admins || [];
  if (first) navTo({ name: 'channel' });
  else if (currentView().name === 'channel') renderChannelBody(first);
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
  sheet(`<div class="tc-menu">
    <button data-act="post-copy">📋 Copy · کاپی</button>
    <button data-act="post-share">🔗 Copy post link</button>
    ${mine ? '<button data-act="post-edit">✏️ Edit · ویرایش</button>' : ''}
    ${ch.can_post ? `<button data-act="post-pin">${p.pinned ? '📌 Unpin' : '📌 Pin · سنجاق'}</button>` : ''}
    ${(mine || ch.is_owner) ? '<button class="danger" data-act="post-delete">🗑️ Delete · حذف</button>' : ''}
    <button data-act="sheet-close">✕ بستن</button></div>`);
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
    </div>` : ''}
    <button class="tc-btn danger" data-act="sign-out" style="margin-top:26px">خروج از حساب · Sign out</button>
    ${role !== 'manager' ? '<button class="tc-btn ghost" data-act="delete-account">حذف حساب من</button>' : ''}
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

/* ---------- render dispatch ---------- */
function render() {
  if (!S.root) return;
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
    case 'open-dm-thread': openThread({ kind: 'dm', threadId: +el.dataset.thread, title: el.dataset.name }); break;
    case 'open-channel': closeSheetDom(); loadChannel(true).catch(e => toast(errText(e))); break;
    case 'open-p2p': openThread({ kind: 'p2p', otherId: +el.dataset.id, threadId: +el.dataset.thread || null }); break;
    case 'open-group': openThread({ kind: 'group', groupId: +el.dataset.id }); break;
    case 'open-user': userSheet(+el.dataset.id); break;
    case 'message-user': { const u = S._sheetUser; closeSheetDom();
      if (u) openThread({ kind: 'p2p', otherId: u.id, title: u.name }); break; }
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
    case 'emoji-toggle': { const p = $('tcEmoji'); if (p) p.classList.toggle('open'); break; }
    case 'emoji': { const i = $('tcText'); if (i) { i.value += el.dataset.e; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); } break; }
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
    case 'msg-delete': {
      const m = S._menuMsg;
      confirmSheet('حذف پیام؟', 'این پیام حذف می‌شود.', 'حذف', true, async () => {
        const a = t.kind === 'p2p' ? 'p2p_delete' : t.kind === 'dm' ? 'dm_delete' : 'delete';
        const d = t.kind === 'group' ? { group_id: t.groupId, id: m.id } : { thread_id: t.threadId, id: m.id };
        try { await api(a, d); await loadThread(false); } catch (e) { toast(errText(e)); }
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
  S.root.addEventListener('click', e => {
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
  if (_c && _c.home && _c.home.user) { S.home = _c.home; S.me = _c.home.user; renderList(); }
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
window.__tc = { S, signOut, api, apiRetry, authApi, setToken, openThread, loadHome, onSearchInput, runSearch };
if (window.__tqPendingManager) { S.pendingManager = true; window.__tqPendingManager = false; }
if (window.__tqChatPending) { window.__tqChatPending = false; setTimeout(() => { window.openChat(); if (!S.token && S.pendingManager) managerNeedsAccount(); }, 0); }
})();
