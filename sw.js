const CACHE = "dont-get-rekt-v23";
const ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./theme-init.js",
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
  event.waitUntil(
    caches.open(CACHE).then((c) =>
      c.addAll(ASSETS.map((url) => new Request(url, { cache: "no-cache" })))
    )
  );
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

// Network-first with ETag revalidation (bypassing GitHub Pages 10-min max-age) + offline cache fallback
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const sameOrigin = new URL(event.request.url).origin === self.location.origin;
  event.respondWith(
    fetch(sameOrigin ? event.request.url : event.request, sameOrigin ? { cache: "no-cache" } : undefined)
      .then((res) => {
        if (res && res.ok && sameOrigin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }).then((r) => r || Response.error()))
  );
});
