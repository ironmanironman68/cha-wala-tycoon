/* চা-ওয়ালা টাইকুন — offline service worker (v20) */
const VERSION = 'v20';
const SHELL_CACHE = 'cha-wala-shell-' + VERSION;
const RUNTIME_CACHE = 'cha-wala-runtime-' + VERSION;
const SHELL = [
  './',
  './index.html',
  './css/styles.css?v=20',
  './js/app.js?v=20',
  './js/app2.js?v=20',
  './js/scene3d.js?v=20',
  './js/pwa.js?v=20',
  './manifest.webmanifest?v=20',
  './assets/logo.svg?v=20',
  './assets/icon-192.png?v=20',
  './assets/icon-512.png?v=20',
  './assets/icon-maskable-512.png?v=20'
];
/* Cross-origin assets cached at runtime so 3D + fonts work offline
   after the first online load. */
const RUNTIME_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

const CORE = SHELL.filter((u) => !u.includes('/assets/icon-'));
const OPTIONAL = SHELL.filter((u) => u.includes('/assets/icon-'));
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      /* ATOMIC core shell: index+css+app+app2+scene3d+pwa must all land
         together (addAll). If any fails, install fails and the previous
         consistent version keeps serving — never a mixed old/new shell
         (that broke the game: new index with mismatched JS).
         Icons stay best-effort (PNGs are absent on GitHub Pages). */
      .then((cache) => cache.addAll(CORE)
        .then(() => Promise.allSettled(OPTIONAL.map((u) => cache.add(u)))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/* Page can ask a waiting worker to take over immediately (update flow). */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  /* Page navigations: network first, fall back to the cached shell offline. */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true }))
    );
    return;
  }

  /* Same-origin: cache-first (versioned ?v=20 URLs), fill cache on miss. */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: false }).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
    return;
  }

  /* Three.js CDN + Google Fonts: cache-first runtime cache.
     First online load stores them; afterwards 3D works fully offline.
     If never cached and offline, the request fails and the game's
     built-in 2D fallback scene takes over. */
  if (RUNTIME_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return hit;
          return fetch(req).then((res) => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          });
        })
      )
    );
  }
});
