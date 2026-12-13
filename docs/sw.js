// Erst Netz, sonst Zwischenspeicher: immer aktuell, aber auch offline nutzbar.
const C = "lm-v1";
const CORE = ["./", "index.html", "app.html", "catalog.json", "lib/lm.js", "lib/inside.js", "lib/jsQR.js", "manifest.webmanifest", "icon-192.png", "packs/check.enc"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(C).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(C).then((c) => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: r.mode === "navigate" }).then((m) => m || caches.match("index.html")))
  );
});
