/*
 * Nails by Fufs — service worker.
 *
 * Deliberately minimal: it makes the site installable and shows a friendly
 * "you're offline" page instead of the browser's error when a page can't load.
 * It caches nothing else, so prices, stock, orders and the studio dashboard are
 * always fresh from the server.
 */
const OFFLINE_CACHE = "fufs-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(OFFLINE_CACHE).then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" }))),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== OFFLINE_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  // Only full page loads; everything else goes straight to the network as usual.
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() =>
      caches.open(OFFLINE_CACHE).then((cache) => cache.match(OFFLINE_URL)).then((page) => page || Response.error()),
    ),
  );
});
