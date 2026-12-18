/* sw.js — situs terbuka seketika dari simpanan, versi baru diambil di latar. Data API tidak pernah disimpan di sini. */
const CACHE = 'rfd-1.0.0';
const INTI = ['./', 'css/style.css', 'js/config.js', 'js/ikon.js', 'js/inti.js', 'js/publik.js', 'fonts/playfair.woff2', 'fonts/dmsans.woff2', 'img/hero.webp', 'img/hero-s.webp', 'img/favicon.svg', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(INTI.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const tanda = r => r && (r.headers.get('etag') || r.headers.get('last-modified') || '');
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const buka = caches.open(CACHE), jaring = () => fetch(r, r.mode === 'navigate' ? undefined : { cache: 'no-cache' });
  if (u.pathname.endsWith('/js/config.js')) { // alamat server selalu yang terbaru
    e.respondWith(buka.then(c => jaring().then(x => { if (x.ok) c.put(r, x.clone()); return x; }, () => c.match(r))));
    return;
  }
  const kunci = r.mode === 'navigate' && !/\.\w+$/.test(u.pathname) ? './' : r;
  e.respondWith(buka.then(async c => {
    const ada = await c.match(kunci, { ignoreSearch: true });
    const baru = jaring().then(async x => {
      if (x.ok) {
        const beda = ada && tanda(ada) !== tanda(x) && /(html|css|javascript)/.test(x.headers.get('content-type') || '');
        await c.put(kunci, x.clone());
        if (beda) (await self.clients.matchAll()).forEach(k => k.postMessage('versi-baru'));
      }
      return x;
    });
    if (ada) { e.waitUntil(baru.catch(() => { })); return ada; }
    return baru;
  }));
});
