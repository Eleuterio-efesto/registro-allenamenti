// Fa funzionare l'app anche senza internet.
// Con rete: scarica la versione aggiornata. Senza rete (o rete lenta oltre 2,5 s): usa la copia salvata.
const CACHE = 'registro-allenamenti-v4';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'jspdf.umd.min.js', 'jspdf.plugin.autotable.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const cached = () => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./'));
  e.respondWith(new Promise(resolve => {
    let done = false;
    const finish = r => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => caches.match(req, { ignoreSearch: true }).then(finish), 2500);
    fetch(req)
      .then(r => {
        if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        clearTimeout(timer); finish(r);
      })
      .catch(() => { clearTimeout(timer); cached().then(r => finish(r || Response.error())); });
  }));
});
