// BNUS Service Worker — Web Push (VAPID) & Safe Lock-Screen Display (Policy 8A+)
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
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
