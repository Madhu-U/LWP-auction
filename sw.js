const home = self.registration.scope
const cacheName = 'lwp-auction-shell'
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      await cache.add(new Request(home, { cache: 'reload' }))
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) =>
  event.waitUntil(self.clients.claim()),
)
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return
  const path = new URL(event.request.url).pathname
  if (
    ![new URL(home).pathname, new URL('index.html', home).pathname].includes(
      path,
    )
  )
    return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      try {
        const response = await fetch(event.request, {
          signal: AbortSignal.timeout(5000),
        })
        if (response.ok) {
          await cache.put(home, response.clone()).catch(() => {})
          return response
        }
        return (await cache.match(home)) ?? response
      } catch {
        return (await cache.match(home)) ?? Response.error()
      }
    })(),
  )
})
