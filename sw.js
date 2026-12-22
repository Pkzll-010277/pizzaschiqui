/* Pizzas Dominic · Service Worker */
const CACHE_NAME = 'curazao-tienda-v9';
const CACHE_PREFIX = 'curazao-tienda-';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './data/productos.csv',
  './data/pizzas.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          // Solo elimina versiones anteriores de la caché de esta tienda.
          // No toca las cachés de otras aplicaciones del mismo dominio.
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isNavigation = request.mode === 'navigate';
  const isCatalog = sameOrigin && (url.pathname.endsWith('/data/productos.csv') || url.pathname.endsWith('/data/pizzas.json'));

  // La página y los catálogos usan red primero; si no hay conexión,
  // se entrega la última copia guardada.
  if (isNavigation || isCatalog) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(isNavigation ? './index.html' : request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await cache.match(isNavigation ? './index.html' : request);
        if (cached) return cached;
        return new Response(isNavigation ? 'Página no disponible sin conexión.' : 'Catálogo no disponible sin conexión.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })());
    return;
  }

  // Recursos estáticos: caché primero y red como alternativa.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && sameOrigin) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      if (request.destination === 'image') {
        return new Response(
          '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" fill="#d9821b"/><text x="50%" y="50%" fill="#fff" font-size="14" text-anchor="middle" dy=".3em">Imagen no disponible</text></svg>',
          { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } }
        );
      }
      return new Response('Recurso no disponible sin conexión.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
