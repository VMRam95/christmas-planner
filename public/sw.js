/* Christmas Planner service worker.
 * Caches only public assets and product previews. Family photos have unique URLs and a one-year
 * HTTP cache, so the browser keeps them without the worker. Private API data is never cached:
 * offline, the app shows an explanation page. Bump VERSION whenever /art or /icons change. */
const VERSION = 'cp-2026-12-app'
const STATIC = VERSION + '-static'
const IMAGES = 'cp-images'
const OFFLINE = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC).then((cache) => cache.addAll([OFFLINE, '/icons/icon-192.png', '/art/arbol.webp'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== IMAGES && key !== STATIC).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()))
})

async function cacheFirst(request, name) {
  const cache = await caches.open(name)
  const hit = await cache.match(request)
  if (hit) return hit
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const sameOrigin = url.origin === self.location.origin
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE)))
  } else if (sameOrigin && (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/art/') || url.pathname.startsWith('/icons/'))) {
    event.respondWith(cacheFirst(request, STATIC))
  } else if (sameOrigin && url.pathname === '/api/product-image') {
    event.respondWith(cacheFirst(request, IMAGES))
  }
})

self.addEventListener('message', (event) => {
  if (event.data === 'logout') event.waitUntil(caches.delete(IMAGES))
})

self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data && event.data.text() } }
  const link = typeof data.link === 'string' && data.link.startsWith('/') && !data.link.startsWith('//') ? data.link : '/dashboard'
  event.waitUntil(self.registration.showNotification(data.title || 'Christmas Planner', {
    body: data.body || 'Tienes un aviso nuevo',
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: data.tag,
    data: { link },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL((event.notification.data && event.notification.data.link) || '/dashboard', self.location.origin).href
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
    const open = windows.find((client) => new URL(client.url).origin === self.location.origin)
    if (open) return open.focus().then(() => open.navigate(target))
    return self.clients.openWindow(target)
  }))
})
