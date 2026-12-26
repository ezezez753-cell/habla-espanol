/* بيجيب أحدث نسخة لما يكون فيه نت، والمحفوظة لما مايكونش. Gemini مابيعديش من هنا. */
"use strict";
const CACHE = "habla-app";
const FILES = ["./", "index.html", "manifest.webmanifest", "css/style.css", "js/coach.js", "js/sound.js", "js/app.js", "fonts/arabic.woff2", "fonts/latin.woff2", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch { return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === "navigate" && (await c.match("index.html"))) || Response.error(); }
  })());
});
