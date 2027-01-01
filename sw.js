// The next friend comes back by himself, also if the page is closed.
//
// The signal from our server is empty: it has no name and no text. "How is Femi?" comes from this browser,
// where the page has left it. After one signal everything about it is deleted here as well.

const KEPT = "next-friend";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => event.waitUntil(asks()));
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(opens());
});

async function asks() {
  const kept = await caches.open(KEPT).then((box) => box.match("hello")).catch(() => null);
  const hello = (await kept?.text()) || "How did it go?";
  await self.registration.showNotification(hello, { body: "The next AI friend is here.", icon: "icon-180.png", tag: KEPT });
  await caches.delete(KEPT);
  const address = await self.registration.pushManager.getSubscription();
  await address?.unsubscribe();
}

async function opens() {
  const [page] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (!page) return self.clients.openWindow("./");
  page.postMessage("next friend");
  return page.focus();
}
