/* Opens the newest page when there is internet, and the last one when there is not. The office data is never kept here. */
const BOX = 'starish-transport-page', FILES = ['./', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))))); });
/* The app's identity always comes from the server: an old kept copy could make the browser take this app for another one on the same address */
self.addEventListener('activate', e => e.waitUntil(caches.open(BOX).then(c => c.delete('app.webmanifest')).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname) || /\/(version\.json|app\.webmanifest)$/.test(u.pathname)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request, kept = () => caches.open(BOX).then(c => c.match(key, { ignoreSearch: true }));
  e.respondWith((async () => {
    const net = fetch(new Request(e.request.mode === 'navigate' ? scope.href : e.request.url, { cache: 'no-cache' })).then(async r => { if (r.ok) { const c = await caches.open(BOX); await c.put(key, r.clone()); } return r; });
    net.catch(() => {});
    /* A slow line must not keep the page closed */
    const slow = new Promise(ok => setTimeout(ok, 8000)).then(kept);
    try { const r = await Promise.race([net, slow.then(k => k || net)]); if (r.ok) return r; return await kept() || r; } catch (x) { return await kept() || Response.error(); }
  })());
});
