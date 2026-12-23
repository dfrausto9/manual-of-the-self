// Service worker for the installable app. build.js writes it to public/sw.js with
// __VERSION__ replaced by a hash of the page, so every deploy gets a fresh cache.
//
// - Pages: network first, so visitors always get the latest site; when offline, the last
//   copy of the page (the free chart runs in the browser, so it still works) or offline.html.
// - Site files and Google Fonts: served from the cache, refreshed in the background.
// - /api/ (forecasts, payments, unlocks) is never cached.
const VERSION = "__VERSION__";
const CACHE = `mots-${VERSION}`;
const PRECACHE = [
  "/",
  "/offline.html",
  "/vendor/astronomy.browser.min.js",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
  "/favicon-32.png",
];
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("mots-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  if (sameOrigin && url.pathname.startsWith("/api/")) return;
  if (sameOrigin && url.pathname.endsWith(".mp4")) return;   // video is streamed in pieces, which the cache cannot store

  if (req.mode === "navigate") {
    event.respondWith(pageFirstFromNetwork(req));
    return;
  }
  if (sameOrigin || FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(cacheThenRefresh(event, req));
  }
});

async function pageFirstFromNetwork(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    const path = new URL(req.url).pathname;
    if (res.ok && path === "/") cache.put("/", res.clone());
    return res;
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true }))
      || (await cache.match("/"))
      || (await cache.match("/offline.html"))
      || Response.error();
  }
}

async function cacheThenRefresh(event, req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req);
  const refresh = fetch(req).then(res => {
    if (res.ok || res.type === "opaque") cache.put(req, res.clone());
    return res;
  }).catch(() => cached);
  if (cached) {
    event.waitUntil(refresh);
    return cached;
  }
  return (await refresh) || Response.error();
}
