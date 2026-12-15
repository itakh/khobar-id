// Hanya menghapus cache lama milik aplikasi ini sendiri (awalan khobar-online-): situs itakh.github.io dipakai bersama aplikasi lain, dan audio materi disimpan di cache terpisah.
// Penyimpan sementara agar KHOBAR Kelas Online tetap terbuka saat sinyal lemah. Selalu mencoba versi terbaru dulu (network-first).
var CACHE = 'khobar-online-1.57.0';
var INTI = ['./', './index.html', './manifest.webmanifest', './ikon-192.png', './ikon-512.png', './favicon-48.png', './qr.js'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(INTI); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k.indexOf('khobar-online-') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  // Hanya berkas dari situs ini sendiri. Panggilan data ke script.google.com tidak pernah disentuh.
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    if (r && r.ok) { var salin = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, salin); }); }
    return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('./index.html'); }); }));
});

// Notifikasi HP (Web Push lewat Firebase Cloud Messaging, pesan "data"): ditampilkan di sini, juga saat aplikasi tertutup.
self.addEventListener('push', function (e) {
  var p = {}; try { p = e.data ? e.data.json() : {}; } catch (x) { p = { data: { isi: e.data ? e.data.text() : '' } }; }
  var d = p.data || {}, n = p.notification || {};
  e.waitUntil(self.registration.showNotification(d.judul || n.title || 'KHOBAR', {
    body: d.isi || n.body || '', icon: 'ikon-192.png', badge: 'favicon-48.png', tag: d.tag || 'khobar', renotify: true,
    data: { url: d.url || self.registration.scope }
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (cs[i].url.indexOf(self.registration.scope) === 0 && 'focus' in cs[i]) return cs[i].focus();
    return self.clients.openWindow(url);
  }));
});
