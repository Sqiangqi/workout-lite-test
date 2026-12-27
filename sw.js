/* Workout Lite: opens the app from the copy on the phone, with or without internet. Each opening also fetches the newest page in
   the background, so an update shows the next time the app is opened. It keeps the app's own page and exercise pictures only;
   people's data never goes through here.
   Ver 0.5c.1: while the mark PICK is in the cache, the same address opens the Pilot page (index.html, window.__pl). */
const STORE = 'test:wlite-page', PAGE = new URL('./', location.href), PICS = new URL('expics.json', PAGE);
const PILOT = new URL('pilot/index.html', PAGE), PICK = new URL('pilot/pick', PAGE), PICS2 = new URL('pilot/expics.json', PAGE);
async function fresh(url) {
  let r = await fetch(url, { cache: 'no-cache' });
  if (r.ok && !r.redirected) {
    if (url === PILOT.href) r = new Response(await r.blob(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); // without its own address: it opens at the app's

    const c = await caches.open(STORE), u = new URL(url), old = (await c.keys()).filter(k => new URL(k.url).pathname === u.pathname);
    await c.put(url, r.clone());
    await Promise.all(old.filter(k => k.url !== String(url)).map(k => c.delete(k)));
  }
  return r;
}
// the page to open now: saved copy first (a tap on the icon) or newest first (the update check); without either, whichever page there is
async function open(first, now, url) {
  const c = first && await caches.match(url); if (c) return c;
  try { const r = await now; if (r.ok || !first || url === PAGE.href) return r; } catch (x) { if (!first) throw x; }
  return (await caches.match(PAGE.href)) || (await caches.match(PILOT.href)) || fetch(PAGE.href);
}
self.addEventListener('install', e => e.waitUntil(fresh(PAGE.href).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== PAGE.origin) return;
  const page = u.pathname === PAGE.pathname || u.pathname === PAGE.pathname + 'index.html';
  if (page) {
    const url = caches.match(PICK.href).then(p => (p ? PILOT : PAGE).href), now = url.then(fresh); e.waitUntil(now.catch(() => {}));
    e.respondWith(url.then(h => open(e.request.mode === 'navigate', now, h)));
  } else if (u.pathname === PICS.pathname || u.pathname === PICS2.pathname) e.respondWith(caches.match(u.href).then(r => r || fresh(u.href).catch(x => caches.match(u.href, { ignoreSearch: true }).then(o => o || caches.match((u.pathname === PICS.pathname ? PICS2 : PICS).href, { ignoreSearch: true })).then(o => { if (o) return o; throw x; })))); // offline right after an update or a switch: the pictures there are
});
