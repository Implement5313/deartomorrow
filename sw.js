/* Dear Tomorrow offline saver.
   Sits beside index.html. On the first visit it stores the page on the iPad;
   every open after that works with no internet. When internet is available and
   an update has been published on the server, the new version is fetched quietly
   and appears on the NEXT open. Recordings are never touched by this file. */
const CACHE = 'dear-tomorrow-v1';

function saveToCache(request) {
  return fetch(request).then(function (res) {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(request, copy); });
    }
    return res;
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(['./', './index.html']); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () {})
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; })
          .map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;                    // block nothing else — page makes no calls anyway
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;     // other origins are never intercepted

  if (req.mode === 'navigate') {
    event.respondWith((async function () {
      const hit = (await caches.match(req)) || (await caches.match('./index.html'));
      if (hit) {
        saveToCache(req).catch(function () {});        // refresh copy for next time, if online
        return hit;                                    // instant open, even offline
      }
      try { return await saveToCache(req); }
      catch (err) { return new Response('Offline and not stored yet — open once with internet.', { status: 503 }); }
    })());
    return;
  }

  event.respondWith((async function () {
    const hit = await caches.match(req);
    if (hit) { saveToCache(req).catch(function () {}); return hit; }
    try { return await saveToCache(req); }
    catch (err) { throw err; }
  })());
});
