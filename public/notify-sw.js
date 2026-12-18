// Klik op een melding: Kompas openen op het juiste scherm.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const hash = (event.notification.data && event.notification.data.hash) || '';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.navigate(c.url.split('#')[0] + hash).catch(() => {});
          return c.focus();
        }
      }
      return self.clients.openWindow('./' + hash);
    })
  );
});
