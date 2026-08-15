/* 機内で開いても動くように、一度読んだものは全部とっておく */
const CACHE = 'bd-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(CORE.map(u => c.add(u).catch(() => {})))
  ));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// ページから写真の一覧をもらって、それも先に取っておく
self.addEventListener('message', e => {
  const list = e.data && e.data.cache;
  if (!list || !list.length) return;
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all(list.map(u => c.add(u).catch(() => {})))
      .then(() => self.clients.matchAll())
      .then(cs => cs.forEach(c2 => c2.postMessage({ ready: true })))
  ));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(r, copy).catch(() => {}));
      return res;
    }).catch(() => caches.match('./')))
  );
});
