// Entraîneur de bridge — toujours la dernière version avec internet, la dernière copie gardée sans internet.
const CACHE = 'bridge-app-v1';
const key = u => { const x = new URL(u); x.search = ''; x.hash = ''; if (x.pathname.endsWith('/index.html')) x.pathname = x.pathname.slice(0, -10); return x.href; };
async function net(url) {
  const r = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
  if (r.ok) { try { await (await caches.open(CACHE)).put(key(url), r.clone()); } catch (e) { } }
  return r;
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.all(['./', 'manifest.webmanifest'].map(f => net(new URL(f, self.registration.scope).href).catch(() => { })))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== self.location.origin || q.headers.has('range')) return;
  const N = net(q.url); e.waitUntil(N.catch(() => { }));
  e.respondWith((async () => {
    const old = await (await caches.open(CACHE)).match(key(q.url)); if (!old) return N;
    // réseau trop lent : la copie gardée s'ouvre, et la nouvelle version servira à la prochaine ouverture
    const slow = new Promise(r => setTimeout(() => r(old), 8000));
    return Promise.race([N.then(r => r.ok ? r : old, () => old), slow]);
  })());
});
