/* Workout Lite: opens the app from the copy on the phone, with or without internet. Each opening also fetches the newest page in
   the background, so an update shows the next time the app is opened. It keeps the app's own page and exercise pictures only;
   people's data never goes through here. */
const STORE = 'test:wlite-page', PAGE = new URL('./', location.href), PICS = new URL('expics.json', PAGE);
async function fresh(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (r.ok && !r.redirected) {
    const c = await caches.open(STORE), u = new URL(url), old = (await c.keys()).filter(k => new URL(k.url).pathname === u.pathname);
    await c.put(url, r.clone());
    await Promise.all(old.filter(k => k.url !== String(url)).map(k => c.delete(k)));
  }
  return r;
}
self.addEventListener('install', e => e.waitUntil(fresh(PAGE.href).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== PAGE.origin) return;
  const page = u.pathname === PAGE.pathname || u.pathname === PAGE.pathname + 'index.html';
  if (page) {
    const now = fresh(PAGE.href); e.waitUntil(now.catch(() => {}));
    e.respondWith(e.request.mode === 'navigate' ? caches.match(PAGE.href).then(r => r || now) : now);
  } else if (u.pathname === PICS.pathname) e.respondWith(caches.match(u.href).then(r => r || fresh(u.href).catch(x => caches.match(u.href, { ignoreSearch: true }).then(o => { if (o) return o; throw x; })))); // offline right after an update: the older pictures
});
