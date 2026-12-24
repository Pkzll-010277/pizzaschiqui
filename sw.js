/* Pizzas Dominic · Service Worker */
const CACHE_NAME = 'dominic-app-v8';
const CACHE_PREFIX = 'dominic-app-';
const APP_SHELL = [
  './', './index.html', './admin.html', './cajero.html', './manifest.json',
  './data/productos.csv', './data/pizzas.json'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNav = req.mode === 'navigate';
  const isData = url.pathname.endsWith('/data/productos.csv') || url.pathname.endsWith('/data/pizzas.json');
  if (isNav || isData) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cacheKey = isNav ? req : req;
      try {
        const response = await fetch(req);
        if (response && response.ok) await cache.put(cacheKey, response.clone());
        return response;
      } catch (err) {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
        if (isNav) {
          const path = url.pathname;
          const fallback = path.endsWith('/admin.html') ? './admin.html' : path.endsWith('/cajero.html') ? './cajero.html' : './index.html';
          const page = await cache.match(fallback);
          if (page) return page;
        }
        return new Response('Contenido no disponible sin conexión.', {status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    if (cached) return cached;
    try {
      const response = await fetch(req);
      if (response && response.ok) await cache.put(req, response.clone());
      return response;
    } catch (err) {
      if (req.destination === 'image') return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" fill="#d9821b"/><text x="50%" y="50%" fill="#fff" font-size="14" text-anchor="middle" dy=".3em">Imagen no disponible</text></svg>', {headers:{'Content-Type':'image/svg+xml;charset=utf-8'}});
      return new Response('Recurso no disponible sin conexión.', {status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});
    }
  })());
});
