/* 살림당번: 인터넷 없이 열기와 폰 알림. 주소 뒤의 번호(?v=)가 배포마다 바뀌어 화면을 새로 받아 둔다 */
const V = 'salim-' + (new URL(location.href).searchParams.get('v') || '0');
const PAGES = ['/', '/groups', '/shopping', '/shopping/mart', '/chores', '/chores/list', '/chores/log', '/chores/start', '/chores/spin', '/chores/split', '/people', '/settings', '/join'];
const assets = html => [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || [])];
async function keep(cache, path) {
  const r = await fetch(path, { cache: 'no-store', credentials: 'same-origin' }); if (!r.ok || r.redirected) return;
  const html = await r.clone().text(); await cache.put(path, r);
  await Promise.all(assets(html).map(async u => { if (await caches.match(u)) return; const a = await fetch(u); if (a.ok) await cache.put(u, a); }));
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(async c => { await keep(c, '/'); await Promise.allSettled([...PAGES.slice(1).map(p => keep(c, p)), c.add('/icon-192.png')]); })); });
// 바로 앞 번호는 남긴다. 열어 둔 화면이 예전 조각을 찾을 수 있다
self.addEventListener('activate', e => e.waitUntil((async () => { const old = (await caches.keys()).filter(k => k.startsWith('salim-') && k !== V); await Promise.all(old.slice(0, -1).map(k => caches.delete(k))); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/auth') return;
  if (u.pathname.startsWith('/_next/static/')) return e.respondWith(caches.match(q.url).then(r => r || fetch(q).then(async f => { if (f.ok) (await caches.open(V)).put(q.url, f.clone()); return f; })));
  if (q.mode !== 'navigate') return;
  // 인터넷이 되면 새 화면, 안 되거나 5초 안에 답이 없으면 받아 둔 화면
  const saved = async () => (await caches.open(V)).match(u.pathname).then(r => r || caches.match(u.pathname)).then(r => r || (u.pathname === '/buy' ? undefined : caches.match('/')));
  e.respondWith((async () => {
    const net = fetch(q); net.catch(() => {});
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 5000))]); } catch { return (await saved()) || net; }
  })());
});
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch { /* 빈 알림 */ } e.waitUntil(self.registration.showNotification(d.title || '살림당번', { body: d.body || '', tag: d.tag, icon: '/icon-192.png', badge: '/badge.png', data: d.url || '/' })); });
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL(e.notification.data || '/', location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { const c = l.find(x => new URL(x.url).pathname !== '/buy'); if (!c) return self.clients.openWindow(url); try { await c.focus(); await c.navigate(url); } catch { await self.clients.openWindow(url); } }));
});
