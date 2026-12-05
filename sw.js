const CACHE = 'central-v37';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.url.indexOf('gstatic.com/firebasejs') > -1) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => hit)));
    return;
  }
  if (!req.url.startsWith(self.location.origin)) return;
  /* لوحة التحكم: نت أول بأمر، من غير كاش المتصفح، عشان أي تحديث يبان من أول زيارة */
  if (req.url.indexOf('/admin') > -1) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req)));
    return;
  }
  /* صفحات التطبيق: النت الأول عشان أي تحديث ينزل من أول فتحة */
  if (req.mode === 'navigate' || req.url.indexOf('index.html') > -1 || req.url.replace(/\?.*$/, '').slice(-1) === '/') {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) {
        fetch(req).then((res) => {
          if (res && res.ok) caches.open(CACHE).then((c) => c.put(req, res));
        }).catch(() => {});
        return hit;
      }
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { notification: { title: 'Z-PRO', body: (e.data && e.data.text && e.data.text()) || '' } }; }
  const n = d.notification || d;
  const title = n.title || 'Z-PRO';
  const body = n.body || '';
  const url = (d.data && d.data.url) || (n.data && n.data.url) || './';
  e.waitUntil(self.registration.showNotification(title, {
    body: body, icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar', data: { url: url }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { if (c.url.indexOf('mobile-center') >= 0) { try { c.navigate(url); } catch (x) {} return c.focus(); } }
    return clients.openWindow(url);
  }));
});
