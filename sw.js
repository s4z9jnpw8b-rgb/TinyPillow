
/* TinyPillow service worker */
"use strict";

const TP_BUILD = "2026-11-29-1";
const TP_CACHE = "tinypillow-site-" + TP_BUILD;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(key => key.startsWith("tinypillow-site-") && key !== TP_CACHE)
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;

  event.respondWith((async () => {
    const cache = await caches.open(TP_CACHE);

    try {
      const freshUrl = new URL(request.url);
      freshUrl.searchParams.set("__tp_build", TP_BUILD);

      const response = await fetch(new Request(freshUrl.toString(), {
        method: "GET",
        headers: request.headers,
        cache: "no-store",
        credentials: "same-origin"
      }));

      if (response.ok && response.type !== "opaque") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      return new Response("Offline - please reconnect and reload TinyPillow.", {
        status: 503
      });
    }
  })());
});
