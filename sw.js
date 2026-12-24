const C='tq-v16';
const CORE=['.','index.html','js/chat.js','data/daily.json','data/archive.json','data/aqeedah.json','data/exam.json','data/curriculum.json','manifest.webmanifest','assets/logo.png','assets/icon-192.png','assets/icon-512.png','assets/icon-maskable-512.png','assets/apple-touch-icon.png','assets/hero-lake.jpg','assets/sec-quran.jpg','assets/sec-hadith.jpg','assets/sec-book.jpg','assets/sec-science.jpg','assets/sec-seerah.jpg','assets/sec-dua.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))))});
