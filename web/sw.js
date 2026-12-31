// Bir kez açılan web sürümü internetsiz de çalışır
const CACHE = 'kelime-okur-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // Sayfanın kendisi önce ağdan (güncelleme gelsin); adında özet olan dosyalar önce önbellekten
    if (request.mode !== 'navigate') {
      const hit = await cache.match(request);
      if (hit) return hit;
    }
    try {
      const res = await fetch(request);
      if (res.ok) {
        if (request.mode === 'navigate') {
          // Yeni sürüm gelince eski paketler silinir
          const old = await cache.match(request);
          const html = await res.clone().text();
          if (old && (await old.text()) !== html) await Promise.all((await cache.keys()).map((k) => cache.delete(k)));
        }
        await cache.put(request, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await cache.match(request);
      if (hit) return hit;
      throw err;
    }
  })());
});
