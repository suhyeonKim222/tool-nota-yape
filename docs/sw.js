const scope = new URL(self.registration.scope);
const CACHE_PREFIX = `tool-nota-yape:${scope.pathname}:`;
const CACHE_NAME = `${CACHE_PREFIX}v1`;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/styles.css',
  './css/print.css',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/sample-qr.svg',
  './js/app.js',
  './js/core/calculator.js',
  './js/core/csv.js',
  './js/core/currencies.js',
  './js/core/receipt.js',
  './js/core/templates.js',
  './js/render/canvas-renderer.js',
  './js/render/exporter.js',
  './js/storage/image-compress.js',
  './js/storage/store.js',
  './js/ui/catalog-view.js',
  './js/ui/form-view.js',
  './js/ui/history-view.js',
];

async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const requests = PRECACHE_ASSETS.map(path => new Request(new URL(path, scope), { cache: 'reload' }));
  await cache.addAll(requests);
}

async function activate() {
  const cacheNames = await caches.keys();
  const obsolete = cacheNames.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME);
  await Promise.all(obsolete.map(name => caches.delete(name)));
  await self.clients.claim();
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(request)) ?? fetch(request);
}

self.addEventListener('install', event => event.waitUntil(precache()));
self.addEventListener('activate', event => event.waitUntil(activate()));
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method === 'GET' && url.origin === scope.origin && url.pathname.startsWith(scope.pathname)) {
    event.respondWith(cacheFirst(request));
  }
});
