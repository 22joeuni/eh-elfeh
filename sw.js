const CACHE = 'eh-elfeh-v12';
const ASSETS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/content.js', 'js/sound.js', 'manifest.webmanifest',
  'fonts/baloo-ar.woff2', 'fonts/cairo-ar.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'media/m1-q.jpg', 'media/m2-q.jpg', 'media/m3-q.jpg', 'media/m4-q.jpg', 'media/m5-q.jpg', 'media/m6-q.jpg', 'media/m7-q.jpg',
  'media/m1-a.jpg', 'media/m2-a.jpg', 'media/m3-a.jpg', 'media/m4-a.jpg', 'media/m5-a.jpg',
  'media/m6-poster.jpg', 'media/m7-poster.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
/* الشبكة الأول، والكاش لو مفيش نت: التحديثات توصل فورًا واللعبة تفضل شغالة أوفلاين */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('index.html')))
  );
});
