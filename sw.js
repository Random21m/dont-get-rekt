const CACHE = "dont-get-rekt-v11";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./support-qr.svg",
  "./manifest.webmanifest",
  "./src/config.js",
  "./src/audio.js",
  "./src/generator.js",
  "./src/scenarios.js",
  "./src/scorecard.js",
  "./src/app.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first with offline cache fallback so new releases load immediately online
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.ok && new URL(event.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
