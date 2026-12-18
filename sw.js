// Cache de l'application pour usage hors ligne (au gym sans réseau).
// Incrémenter VERSION à chaque mise à jour des fichiers.
const VERSION = 'dnd-pr-v3.0.0';
const ASSETS = [
  './', 'index.html', 'styles.css', 'app.js', 'semaine.js', 'badges.js', 'supplements.js', 'manifest.webmanifest', 'assets/ghost.webp',
  'fonts/bangers.woff2', 'fonts/anton.woff2',
  'assets/logo.webp', 'assets/seal.webp', 'assets/seal-line.png', 'assets/dropset.webp',
  'assets/cover-theme.webp', 'assets/cover-appel.webp',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512m.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Garde le cache audio (dnd-audio-*) géré par l'app
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && !k.startsWith('dnd-audio')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Réseau d'abord, cache si hors ligne. L'audio passe directement (Safari exige les requêtes partielles).
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/audio/')) return;
  e.respondWith(
    fetch(e.request)
      .then(res => { if (res.ok && res.status === 200) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
