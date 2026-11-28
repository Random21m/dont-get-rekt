const CACHE = "dont-get-rekt-v8";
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

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
