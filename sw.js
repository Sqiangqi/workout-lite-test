/* Workout Lite：无论有无网络，都从手机上的副本打开应用。每次打开还会在后台获取最新页面，
   所以更新在下次打开应用时显示。它只保存应用自己的页面和动作图片；
   用户数据绝不经过这里。
   Ver 0.5c.1：缓存中有标记 PICK 时，同一地址打开 Pilot 页面（index.html，window.__pl）。 */
const STORE = 'test:wlite-page', PAGE = new URL('./', location.href), PICS = new URL('expics.json', PAGE);
const PILOT = new URL('pilot/index.html', PAGE), PICK = new URL('pilot/pick', PAGE), PICS2 = new URL('pilot/expics.json', PAGE);
async function fresh(url) {
  let r = await fetch(url, { cache: 'no-cache' });
  if (r.ok && !r.redirected) {
    if (url === PILOT.href) r = new Response(await r.blob(), { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); // 没有自己的地址：在应用的地址打开

    const c = await caches.open(STORE), u = new URL(url), old = (await c.keys()).filter(k => new URL(k.url).pathname === u.pathname);
    await c.put(url, r.clone());
    await Promise.all(old.filter(k => k.url !== String(url)).map(k => c.delete(k)));
  }
  return r;
}
// 现在要打开的页面：优先已保存的副本（点击图标）或优先最新版本（检查更新）；两者都没有时，用任何可用的页面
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
  } else if (u.pathname === PICS.pathname || u.pathname === PICS2.pathname) e.respondWith(caches.match(u.href).then(r => r || fresh(u.href).catch(x => caches.match(u.href, { ignoreSearch: true }).then(o => o || caches.match((u.pathname === PICS.pathname ? PICS2 : PICS).href, { ignoreSearch: true })).then(o => { if (o) return o; throw x; })))); // 刚更新或切换后就离线：使用已有的图片
});
