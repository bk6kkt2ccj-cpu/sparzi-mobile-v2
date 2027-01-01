const ADMIN_CACHE = 'sparzi-admin-pwa-v19';
const ADMIN_ASSETS = [
  './admin.html',
  './admin.webmanifest',
  './admin-icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(ADMIN_CACHE)
      .then((cache) => cache.addAll(ADMIN_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('sparzi-admin-pwa-') && k !== ADMIN_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const match =
    url.pathname.endsWith('/admin.html') ||
    url.pathname.endsWith('/admin.webmanifest') ||
    url.pathname.endsWith('/admin-icon.svg');
  if (!match) return;

  const isDoc = url.pathname.endsWith('/admin.html');
  event.respondWith(
    fetch(req, isDoc ? { cache: 'no-store' } : undefined)
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(ADMIN_CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
