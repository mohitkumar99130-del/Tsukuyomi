"use strict";
const CACHE = "tsukuyomi-recovery-v1";
const FILES = ["./", "./app.html", "./style.css", "./app.js", "./shared.js", "./mark.svg", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const ASSETS = new Set(FILES.map(path => new URL(path, self.registration.scope).href));
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))));
self.addEventListener("activate", event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("tsukuyomi-recovery-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || !ASSETS.has(event.request.url)) return;
  event.respondWith(fetch(event.request).then(async response => {
    if (response.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(event.request, response.clone());
    }
    return response;
  }).catch(async () => (await caches.match(event.request)) || Response.error()));
});
