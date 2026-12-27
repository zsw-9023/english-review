/* Service worker: app shell offline-first, with bounded network-first updates for text assets. */
const VERSION = 'v5';
const CACHE = `orca-exam-${VERSION}`;
const CORE = [
  './',
  './index.html',
  './assets/styles.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/ui.js',
  './js/store.js',
  './js/data.js',
  './js/dict.js',
  './js/dict-data.js',
  './js/views/home.js',
  './js/views/vocab.js',
  './js/views/cloze.js',
  './js/views/reading.js',
  './js/views/translation.js',
  './js/views/listening.js',
  './js/views/reading-practice.js',
  './js/views/writing.js',
  './js/views/me.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE))
      .then(() => self.skipWaiting())
      .catch((err) => console.warn('[sw] precache failed', err))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith('orca-exam-') && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

const TEXT_RE = /\.(?:html|js|css|json|webmanifest)$/i;

function isCacheable(res) {
  return res && res.status === 200 && res.type === 'basic';
}

// Try network first, but fall back to cached copy after `waitMs` so a flaky/blocked
// connection never blocks the app; the network response still refreshes the cache in background.
async function networkFirst(request, cacheKey, waitMs) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(cacheKey);
  const network = fetch(new Request(request, { cache: 'no-cache' })).then((res) => {
    if (isCacheable(res)) cache.put(cacheKey, res.clone());
    return res;
  });
  if (!cached) return network;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(res);
    };
    const timer = setTimeout(() => finish(cached), waitMs);
    network.then((res) => finish(res)).catch(() => finish(cached));
  });
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (isCacheable(res)) {
    const cache = await caches.open(CACHE);
    cache.put(request, res.clone());
  }
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, './index.html', 2500).catch(() => caches.match('./index.html')));
    return;
  }

  if (TEXT_RE.test(url.pathname) || url.pathname.endsWith('/')) {
    event.respondWith(networkFirst(req, req, 1800).catch(() => caches.match(req)));
    return;
  }

  event.respondWith(cacheFirst(req).catch(() => caches.match(req)));
});
