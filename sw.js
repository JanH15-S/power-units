// Power Units service worker: offline cache + low-units check in the background.
const CACHE = 'power-units-v1';
const FILES = ['./', './index.html', './seed.js', './xlsx.mini.min.js',
  './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

// Cache first, then refresh the cache in the background when online.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => {
      if (r && r.ok) cache.put(e.request, r.clone());
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});

// ---- Background check (Chrome on Android, installed app; best effort) ----
function readState() {
  return new Promise(res => {
    const rq = indexedDB.open('power-units', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onerror = () => res(null);
    rq.onsuccess = () => {
      const db = rq.result;
      const g = db.transaction('kv').objectStore('kv').get('state');
      g.onsuccess = () => res({ db, state: g.result || null });
      g.onerror = () => res(null);
    };
  });
}

async function checkLow() {
  const r = await readState();
  if (!r || !r.state || !r.state.forecast) return;
  const { db, state } = r;
  const f = state.forecast;
  const today = new Date().toISOString().slice(0, 10);
  if (!f.lowDateMs || Date.now() < f.lowDateMs) return;
  if (state.settings.lastNotified === today) return;
  await self.registration.showNotification('Power units running low', {
    body: 'Your units are probably below ' + state.settings.low +
      ' by now. Check the meter and add a reading.',
    icon: 'icon-192.png', badge: 'icon-192.png', tag: 'low-units'
  });
  state.settings.lastNotified = today;
  db.transaction('kv', 'readwrite').objectStore('kv').put(state, 'state');
}

self.addEventListener('periodicsync', e => {
  if (e.tag === 'units-check') e.waitUntil(checkLow());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => {
    if (list.length) return list[0].focus();
    return self.clients.openWindow('./index.html');
  }));
});
