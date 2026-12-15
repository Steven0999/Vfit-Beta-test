/* Network-first navigation only. Never cache authenticated app pages, API responses or user records. */
const CACHE = 'vfit-offline-v1';
const FALLBACK = new URL('offline.html', self.registration.scope).href;
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.add(FALLBACK)));
});
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('vfit-offline-') && k !== CACHE).map(k => caches.delete(k)))));
});
self.addEventListener('fetch', event => {
    if (event.request.mode !== 'navigate' || event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
    event.respondWith(fetch(event.request).catch(async () => (await caches.match(FALLBACK)) || new Response('VFit is offline. Reconnect and try again.', {headers:{'Content-Type':'text/plain; charset=utf-8'},status:503})));
});
