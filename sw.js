const CACHE = 'pockit-offline-v2';
const FILES = [
  './',
  './index.html',
  './manifest.json',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon-64.png',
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
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, clone); }).catch(function () {});
        }
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
