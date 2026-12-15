const SCOPE_PATH = new URL(self.registration.scope).pathname;

function relativePath(url) {
  return url.pathname.startsWith(SCOPE_PATH) ? url.pathname.slice(SCOPE_PATH.length) : null;
}

async function cacheFirst(request) {
  const cache = await caches.open(cacheName(BUILD));
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.status === 200) await cache.put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(cacheName(BUILD));
    const fallback = request.mode === 'navigate' ? await cache.match('./index.html') : undefined;
    return (await cache.match(request)) ?? fallback ?? Response.error();
  }
}

async function activate() {
  const stale = staleCaches(await caches.keys(), BUILD);
  await Promise.all(stale.map((key) => caches.delete(key)));
  await self.clients.claim();
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName(BUILD)).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activate());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = relativePath(url);
  if (path === null) return;
  const strategy = strategyFor(path, BUILD);
  if (strategy === 'cache-first') event.respondWith(cacheFirst(event.request));
  if (strategy === 'network-first') event.respondWith(networkFirst(event.request));
});
