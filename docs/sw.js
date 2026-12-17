const cacheName = 'objectif-jap-shell-v9';
const files = [
  './', './index.html', './style.css', './theme.js', './app.js', './data.js', './model.js', './kana.js', './icons.js',
  './kanji.js', './kanji-data.js', './kanji-strokes.js',
  './reference.html', './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png',
  './assets/japon.svg', './assets/papier.svg', './assets/fuji.webp', './assets/dm-sans.woff2', './assets/source-serif-4.woff2'
];
self.addEventListener(
    'install',
    event => event.waitUntil(
        caches.open(cacheName)
            .then(cache => cache.addAll(files.map(path => new Request(path, {cache: 'reload'}))))
            .then(() => self.skipWaiting())));
self.addEventListener(
    'activate',
    event => event.waitUntil(
        caches.keys()
            .then(
                keys => Promise.all(keys.filter(k => k.startsWith('objectif-jap-shell-') && k !== cacheName)
                                        .map(k => caches.delete(k))))
            .then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(event.request, {ignoreSearch: true});
    return cached || fetch(event.request);
  }));
});
