// Offline cache for the GitHub Pages build; VERSION and FILES are filled in by pages.yml.
const CACHE = 'gymmane-__VERSION__';
const FILES = __FILES__;
// Pictures keep their own cache, so an update does not download them again.
// shortcut: a changed picture with the same file name is not refreshed; rename it or clear the site data.
const PICTURES = 'gymmane-pictures';
const isPicture = (file) => file.startsWith('assets/assets/art/') || file.startsWith('assets/assets/food/');

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const [main, pictures] = await Promise.all([caches.open(CACHE), caches.open(PICTURES)]);
    // A few at a time so the download does not starve the app; a retry skips what is already there.
    for (let start = 0; start < FILES.length; start += 6) {
      await Promise.all(FILES.slice(start, start + 6).map(async (file) => {
        const cache = isPicture(file) ? pictures : main;
        if (!(await cache.match(file))) await cache.add(new Request(file, { cache: 'no-cache' }));
      }));
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith('gymmane-') && key !== CACHE && key !== PICTURES).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // There is no server here. Answer at once, or the app waits for the network before it starts.
  if (new URL(event.request.url).pathname.includes('/api/')) {
    event.respondWith(new Response(null, { status: 404 }));
    return;
  }
  // The page itself comes from the network first, so fixes arrive at once; offline falls back to the cache.
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request.url, { cache: 'no-cache', signal: AbortSignal.timeout(3000) })
      .then((response) => (response.ok ? response : Promise.reject(new Error(response.status))))
      .catch(() => caches.match('./')));
    return;
  }
  event.respondWith(caches.match(event.request, { ignoreSearch: true })
    .then((hit) => hit || fetch(event.request).then((response) => {
      // Engine variants left out of FILES are cached the first time a browser asks for them.
      if (response.ok && new URL(event.request.url).origin === self.location.origin) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
      }
      return response;
    })));
});
