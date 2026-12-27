self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }

  event.waitUntil(
    self.registration.showNotification(data.title || "TaskPro", {
      body: data.body || "A task is due.",
      icon: "/favicon.svg",
      badge: "/favicon.svg",
      tag: data.tag || "taskpro",
      requireInteraction: true,
      data: { url: data.url || "/tasks" }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const url = new URL(
    event.notification.data?.url || "/tasks",
    self.location.origin
  ).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const client = clients.find((item) =>
          item.url.startsWith(self.location.origin)
        );

        if (client) {
          return client.focus().then(() => client.navigate(url));
        }

        return self.clients.openWindow(url);
      })
  );
});
