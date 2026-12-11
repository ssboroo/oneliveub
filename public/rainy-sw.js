self.addEventListener('push', (event) => {
  try {
    const data = event.data.json();
    if (!data.title || !data.body) return;
    event.waitUntil(self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.key,
      icon: '/rainy/stadium.webp',
      data: { url: '/#events' }
    }));
  } catch {
    // Invalid push payloads do not produce notifications.
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/#events'));
});
