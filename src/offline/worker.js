const prefix = 'ironcalc:' + self.registration.scope + ':'
const name = prefix + VERSION
const urls = FILES.map((f) => new URL(f, self.registration.scope).href)
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(name)
      .then((cache) => cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== name) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  const url =
    e.request.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : e.request.url
  if (urls.includes(url))
    e.respondWith(caches.open(name).then(async (cache) => (await cache.match(url)) || fetch(e.request)))
})
