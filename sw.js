// Offline: de app zelf uit de cache, route en status altijd eerst van het net.
const CACHE = 'skitour-v6';
const SCHIL = ['./', 'index.html', 'lib/leaflet.js', 'lib/leaflet.css', 'icon-180.png', 'manifest.webmanifest',
  'route.json', 'netwerk.json', 'skitour-3-vallees.pdf', 'lib/jspdf.umd.min.js', 'stem/lijst.json', 'stem/stilte.mp3'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SCHIL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.endsWith('-tegels') && k !== 'skitour-stem').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const eigen = url.origin === location.origin;
  const tegel = url.hostname.endsWith('tile.openstreetmap.org');
  if (!eigen && !tegel) return;
  if (eigen && url.pathname.includes('/stem/') && url.pathname.endsWith('.mp3') && !url.pathname.endsWith('stilte.mp3')) return;   // de opnames bewaart de app zelf (cache skitour-stem)
  if (tegel) {  // kaarttegels: cache eerst
    e.respondWith(caches.open('skitour-tegels').then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }))));
    return;
  }
  // eigen bestanden: net eerst, cache als reserve (zonder de ?t= van het verversen)
  const sleutel = url.origin + url.pathname;
  e.respondWith(fetch(req).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(sleutel, k)); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(sleutel)).then(hit => hit || Response.error())));
});
