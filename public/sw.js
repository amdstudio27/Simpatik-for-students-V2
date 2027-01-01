// Hanya menyimpan gambar. Data siswa tidak disimpan di sini.
const CACHE = 'simpatik-gambar-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !/\.(svg|png|jpe?g|webp)$/i.test(url.pathname)) return;

  // Tampilkan salinan tersimpan dulu, lalu perbarui di belakang layar.
  const cached = caches.open(CACHE).then(cache => cache.match(event.request));
  const fresh = fetch(event.request).then(async response => {
    if (response.ok) {
      const copy = response.clone();
      const cache = await caches.open(CACHE);
      await cache.put(event.request, copy);
    }
    return response;
  });
  event.respondWith(cached.then(hit => hit || fresh));
  event.waitUntil(fresh.catch(() => undefined));
});
