// دارالحفاظ تفهیم القرآن — offline service worker (tq-v31)
// NETWORK-FIRST lesson data + shell (tq-v31 fix): cache-first data showed
// Saturday's lessons on Sunday. Online, fresh data always wins; offline or
// slow (>4s), the cached copy serves: today + previous days (archive),
// aqeedah, exam, curriculum and all 32 Siraj pages read offline after one
// online open. Images stay cache-first with background revalidation.
// Chat API and weather are network-only (honest: they need internet).
const C = 'tq-v31';
const CORE = [
  '.', 'index.html', 'js/chat.js', 'manifest.webmanifest',
  'data/daily.json', 'data/archive.json', 'data/aqeedah.json',
  'data/exam.json', 'data/curriculum.json', 'data/siraj.json',
  ...Array.from({length:32},(_,i)=>'assets/siraj/p-'+String(i+1).padStart(2,'0')+'.jpg'),
  'assets/logo.png', 'assets/favicon-32.png', 'assets/apple-touch-icon.png',
  'assets/icon-192.png', 'assets/icon-512.png',
  'assets/icon-maskable-192.png', 'assets/icon-maskable-512.png',
  'assets/hero-lake.jpg', 'assets/sec-quran.jpg', 'assets/sec-hadith.jpg',
  'assets/sec-book.jpg', 'assets/sec-science.jpg', 'assets/sec-seerah.jpg',
  'assets/sec-dua.jpg'
];
const TEXTY = /\.(?:html|js|json|webmanifest)$/;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(C);
    // Fetch fresh copies; one missing file must not kill the whole install.
    await Promise.allSettled(CORE.map(async u => {
      const r = await fetch(u, { cache: 'reload' });
      if (r.ok) await cache.put(u, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== C).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'tq-skip-waiting') self.skipWaiting();
});

async function notify(msg) {
  const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  cs.forEach(c => c.postMessage(msg));
}

// Background update: fetch fresh, store it, and tell pages if text changed.
async function revalidate(cache, key, cached) {
  try {
    const r = await fetch(key, { cache: 'no-store' });
    if (!r || !r.ok) return;
    const url = new URL(key);
    if (TEXTY.test(url.pathname)) {
      const [oldText, newText] = await Promise.all([
        cached ? cached.clone().text().catch(() => '') : Promise.resolve(''),
        r.clone().text().catch(() => '')
      ]);
      await cache.put(key, r);
      if (cached && oldText !== newText) {
        notify({ type: url.pathname.includes('/data/') ? 'tq-data-updated' : 'tq-shell-updated', path: url.pathname });
      }
    } else {
      await cache.put(key, r);
    }
  } catch (err) { /* offline: keep serving the cached copy */ }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return; // chat POSTs go straight to network
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // weather etc: network only
  if (url.pathname.includes('/api/')) return; // chat API: network only

  // Cache key ignores query strings (?t=…, ?join=…) so offline hits work.
  const key = url.origin + url.pathname;
  const isNav = req.mode === 'navigate';

  const isShell = isNav || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/js/chat.js');
  e.respondWith((async () => {
    const cache = await caches.open(C);
    // SHELL IS NETWORK-FIRST: cache-first shell trapped phones
    // on the old page — new buttons never arrived and ?v= links were ignored.
    // Online: fresh index/chat.js always. Offline/slow (>3.5s): cached shell.
    if (isShell) {
      const shellKey = isNav ? new URL('index.html', self.location.href).href : key;
      try {
        const r = await Promise.race([
          fetch(shellKey, { cache: 'no-store' }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3500))
        ]);
        if (r && r.ok) { e.waitUntil(cache.put(shellKey, r.clone())); return r; }
        throw new Error('bad');
      } catch (err) {
        const c = await cache.match(shellKey, { ignoreSearch: true })
          || await cache.match('index.html', { ignoreSearch: true });
        if (c) return c;
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    }
    // DATA IS NETWORK-FIRST (tq-v31): daily/archive/aqeedah/exam/curriculum/
    // siraj JSON must never serve yesterday when online. Slow/offline -> cache.
    if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
      try {
        const r = await Promise.race([
          fetch(key, { cache: 'no-store' }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000))
        ]);
        if (r && r.ok) { e.waitUntil(cache.put(key, r.clone())); return r; }
        throw new Error('bad');
      } catch (err) {
        const c = await cache.match(key, { ignoreSearch: true });
        if (c) return c;
        return new Response(JSON.stringify({ error: 'offline' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } });
      }
    }
    let cached = await cache.match(key, { ignoreSearch: true });
    if (!cached && isNav) cached = await cache.match('index.html', { ignoreSearch: true });
    if (cached) {
      e.waitUntil(revalidate(cache, isNav ? new URL('index.html', self.location.href).href : key, cached));
      return cached;
    }
    try {
      const r = await fetch(req);
      if (r && r.ok) e.waitUntil(cache.put(key, r.clone()));
      return r;
    } catch (err) {
      if (isNav) {
        const shell = await cache.match('index.html', { ignoreSearch: true });
        if (shell) return shell;
      }
      if (url.pathname.includes('/data/')) {
        return new Response(JSON.stringify({ error: 'offline' }),
          { status: 503, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
