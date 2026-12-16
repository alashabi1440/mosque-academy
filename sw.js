const CACHE_NAME = 'mosque-academy-offline-v1';
const CORE_ASSETS = ['./', './index.html'];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function (cache) {
            return cache.addAll(CORE_ASSETS).catch(function () {});
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(
                keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (!req || req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Audio clips: cache-first for instant offline playback once loaded
    if (url.pathname.indexOf('/audio/') !== -1) {
        event.respondWith(
            caches.match(req).then(function (cached) {
                if (cached) return cached;
                return fetch(req).then(function (res) {
                    if (res && res.ok) {
                        var clone = res.clone();
                        caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); }).catch(function () {});
                    }
                    return res;
                });
            })
        );
        return;
    }

    // Main page & assets: network-first so updates always load, falling back to cache offline
    if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
        event.respondWith(
            fetch(req).then(function (res) {
                if (res && res.ok) {
                    var clone = res.clone();
                    caches.open(CACHE_NAME).then(function (c) { c.put('./index.html', clone); }).catch(function () {});
                }
                return res;
            }).catch(function () {
                return caches.match('./index.html').then(function (cached) {
                    return cached || caches.match('./');
                });
            })
        );
    }
});
