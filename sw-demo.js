// Minimal network-first Service Worker scoped to preview.html only.
// Always fetches fresh content when online; caches demo assets for offline Home Screen launch.
const CACHE = 'sparzi-beta-pwa-v193';
const DEMO_ASSETS = [
  './preview.html',
  './side-by-side.html',
  './android.html',
  './ipad.html',
  './daily-feed.json',
  './demo.webmanifest',
  './invite-qr.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './favicon-32.png',
  './favicon-16.png',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(DEMO_ASSETS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => (k.startsWith('sparzi-demo-pwa-') || k.startsWith('sparzi-beta-pwa-')) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isDemoAsset =
    url.pathname.endsWith('/preview.html') ||
    url.pathname.endsWith('/side-by-side.html') ||
    url.pathname.endsWith('/android.html') ||
    url.pathname.endsWith('/daily-feed.json') ||
    url.pathname.endsWith('/demo.webmanifest') ||
    url.pathname.endsWith('/invite-qr.png') ||
    /\/photos\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(url.pathname) ||
    /\/(apple-touch-icon|icon-192|icon-512|favicon-32|favicon-16|icon)\.(png|svg)$/.test(url.pathname);
  if (!isDemoAsset) return;

  const isFreshDoc =
    url.pathname.endsWith('/preview.html') ||
    url.pathname.endsWith('/side-by-side.html') ||
    url.pathname.endsWith('/android.html') ||
    url.pathname.endsWith('/daily-feed.json') ||
    url.pathname.endsWith('/release-schedule.json');

  event.respondWith(
    fetch(req, isFreshDoc ? { cache: 'no-store' } : undefined)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
