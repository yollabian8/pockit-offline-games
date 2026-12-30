const CACHE = 'pockit-offline-v6';
const PRECACHE = [
  './',
  './index.html',
  './about.html',
  './privacy.html',
  './terms.html',
  './manifest.json',
  './icon-512-plane.png',
  './apple-touch-icon-plane.png',
  './favicon-64-plane.png',
  './styles.css',
  './config.js',
  './engine.js',
  './games-western-hits.js',
  './games-board-words.js',
  './games-classics.js',
  './assets/watersort.jpg',
  './assets/link2248.jpg',
  './assets/wordle.jpg',
  './assets/connect4.jpg',
  './assets/checkers.jpg',
  './assets/blockblast.jpg',
  './assets/dotsboxes.jpg',
  './assets/hangman.jpg',
  './assets/mines.jpg',
  './assets/g2048.jpg'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(
        PRECACHE.map(function (url) {
          return fetch(url, { cache: 'reload' }).then(function (res) {
            if (res && res.ok) return c.put(url, res);
          }).catch(function () {});
        })
      );
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(
        ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  const isMedia = /\.(jpg|jpeg|png|svg|webp)$/i.test(url.pathname);
  if (isMedia) {
    // Cache-first for posters & icons (instant on flights)
    e.respondWith(
      caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
        return hit || fetch(e.request).then(function (res) {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE).then(function (c) { c.put(e.request, clone); }).catch(function () {});
          }
          return res;
        });
      })
    );
    return;
  }

  // Network-first for HTML / CSS / JS / manifest (always fresh when online, full offline fallback!)
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(function (res) {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, clone); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match('./index.html', { ignoreSearch: true });
      });
    })
  );
});
