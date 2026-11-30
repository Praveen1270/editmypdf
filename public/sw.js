const CACHE_NAME = 'editmypdf-v3';
const PRECACHE = ['/offline', '/manifest.webmanifest', '/logo.svg', '/icon-192.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(PRECACHE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('editmypdf-') && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.search) return;
  const navigation = req.mode === 'navigate';
  const asset = PRECACHE.includes(url.pathname) || url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/fonts/') || url.pathname === '/pdf.worker.min.mjs';
  if (!navigation && !asset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (!navigation) {
      const cached = await cache.match(req);
      if (cached) return cached;
    }
    try {
      const response = await fetch(req);
      if (response.ok && !response.redirected) {
        const copy = response.clone();
        event.waitUntil(cache.put(req, copy).catch(() => {}));
      }
      return response;
    } catch (error) {
      if (navigation) {
        const fallback = await cache.match(req) || await cache.match('/offline');
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
