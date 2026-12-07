// BNUS Service Worker — Web Push (VAPID), Safe Lock-Screen Display & Instant Drive Image Cache
const IMAGE_CACHE_NAME = 'bnus-drive-images-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' && url.pathname.startsWith('/api/drive/image/')) {
    event.respondWith(
      caches.open(IMAGE_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const res = await fetch(event.request);
        if (res.ok) {
          void cache.put(event.request, res.clone());
        }
        return res;
      })
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = { title: 'bnus.', body: 'Bạn có một khoảnh khắc mới trên bnus.', url: '/' };
  try {
    if (event.data) payload = Object.assign(payload, event.data.json());
  } catch {
    // keep safe generic fallback
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/brand/BNUS_App_Icon_Light_192.png',
      badge: '/brand/BNUS_App_Icon_Light_192.png',
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(self.clients.openWindow(targetUrl));
});
