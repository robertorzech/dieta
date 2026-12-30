/* Najpierw sieć (zawsze świeża wersja), bez internetu pamięć podręczna. Zdjęcia i kroje najpierw z pamięci. */
const CACHE = 'cztery-posilki-3';
const FILES = ['./','index.html','styles.css','data.js','store.js','app.js','manifest.webmanifest','icons/dieta-180.png','icons/dieta-192.png','icons/dieta-512.png',
'fonts/figtree-latin-ext-wght-normal.woff2','fonts/figtree-latin-wght-normal.woff2','fonts/source-serif-4-latin-ext-wght-normal.woff2','fonts/source-serif-4-latin-wght-normal.woff2',
'img/a11.webp','img/a12.webp','img/a13.webp','img/a14.webp','img/a21.webp','img/a22.webp','img/a23.webp','img/a24.webp','img/a31.webp','img/a32.webp','img/a33.webp','img/a34.webp','img/a41.webp','img/a42.webp','img/a43.webp','img/a44.webp','img/a51.webp','img/a52.webp','img/a53.webp','img/a54.webp','img/a61.webp','img/a62.webp','img/a63.webp','img/a64.webp','img/a71.webp','img/a72.webp','img/a73.webp','img/a74.webp','img/b31.webp','img/b54.webp','img/b64.webp'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('cztery-posilki-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const net = () => fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; });
  e.respondWith(/\.(webp|woff2|png)$/.test(u.pathname) ? caches.match(e.request).then(r => r || net()) : net().catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
