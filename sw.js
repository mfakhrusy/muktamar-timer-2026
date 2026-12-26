// The complete timer, including the logo and audio, lives in one document.
const cacheName = 'muktamar-timer-v1'
async function download(cache) {
  const response = await fetch('/', {cache: 'no-store'})
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html'))
    throw Error('Timer unavailable')
  const html = await response.clone().text()
  if (!html.includes('id="clock"')) throw Error('Unexpected page')
  await cache.put('/', response.clone())
  return response
}
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(download).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.mode !== 'navigate' || url.origin !== self.location.origin ||
      !['/', '/index.html', '/index'].includes(url.pathname)) return
  const cache = caches.open(cacheName)
  const fresh = cache.then(download)
  event.waitUntil(fresh.then(() => {}, () => {}))
  event.respondWith((async () => {
    const saved = await cache.then(c => c.match('/')).catch(() => null)
    if (!saved) return fresh.catch(() => fetch(event.request))
    // Limit the delay on unreliable venue Wi-Fi.
    return Promise.race([fresh.catch(() => saved), new Promise(resolve => setTimeout(() => resolve(saved), 1200))])
  })())
})
