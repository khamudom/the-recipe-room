// Retire caches created by the old network-first recipe runtime strategy.
self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.delete("offlineCache"),
    caches.delete("start-url"),
  ]));
});
