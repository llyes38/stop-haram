/* Service worker StopHaram : reçoit et affiche les notifications. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data.text() };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "StopHaram", {
      body: data.body || "Pense à tes actions du jour.",
      icon: data.icon || "/icon-192.png",
      badge: "/badge.png",
      ...(data.tag ? { tag: data.tag, renotify: true } : {}),
      vibrate: [300, 100, 300],
      data: { url: data.url || "/home" },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/home", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      // Déjà ouverte : on la ramène devant, sans la recharger.
      const open = windows[0];
      return open ? open.focus() : self.clients.openWindow(target.href);
    })
  );
});
