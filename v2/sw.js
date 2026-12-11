// Service worker: la app funciona sin conexión. Los datos NO pasan por aquí:
// viven en localStorage del móvil tras cargar el Excel.
const PREFIJO = 'mis-series-v2-'; // la v1 usa 'mis-series-vN': prefijos distintos para no borrarse la caché entre sí
const CACHE = PREFIJO + '4'; // súbelo en cada publicación para forzar la actualización
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'src/ui/app.js', 'src/ui/i18n.js', 'src/ui/app.css', 'src/core/index.js', 'src/core/xlsx-reader.js', 'src/core/schema.js', 'src/core/model.js', 'src/core/query.js', 'src/core/stats.js', 'src/core/store.js', 'src/core/tmdb.js', 'src/core/anadidas.js', 'src/core/xlsx-writer.js', 'plantilla.xlsx'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Red primero (para recibir versiones nuevas), caché si no hay conexión.
  e.respondWith(fetch(e.request).then((r) => { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
