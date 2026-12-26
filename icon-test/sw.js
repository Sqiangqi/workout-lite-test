/* trial: one address, two versions. The choice sits in the cache, because this helper cannot read the page's storage. */
const STORE = 'icontest', PAGE = new URL('./', location.href).href, PILOT = new URL('pilot/index.html', PAGE).href, PICK = PAGE + 'pick';
const save = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await (await caches.open(STORE)).put(u, r.clone()); return r; };
self.addEventListener('install', e => e.waitUntil(Promise.all([save(PAGE), save(PILOT)]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate' || new URL(e.request.url).pathname !== new URL(PAGE).pathname) return;
  e.waitUntil(Promise.all([save(PAGE), save(PILOT)]).catch(() => {}));
  e.respondWith((async () => { const c = await caches.open(STORE), p = await c.match(PICK), u = p && await p.text() === 'pilot' ? PILOT : PAGE; return await c.match(u) || save(u).catch(() => c.match(PAGE)); })());
});
