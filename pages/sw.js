// Offline cache for the GitHub Pages build; VERSION and FILES are filled in by pages.yml.
const CACHE = 'gymmane-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // A few at a time so the download does not starve the app; a retry skips what is already there.
    for (let start = 0; start < FILES.length; start += 6) {
      await Promise.all(FILES.slice(start, start + 6).map(async (file) => {
        if (!(await cache.match(file))) await cache.add(new Request(file, { cache: 'no-cache' }));
      }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith('gymmane-') && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true })
    .then((hit) => hit || fetch(event.request).then((response) => {
      // Engine variants left out of FILES are cached the first time a browser asks for them.
      if (response.ok && new URL(event.request.url).origin === self.location.origin && !event.request.url.includes('/api/')) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
      }
      return response;
    })));
});
