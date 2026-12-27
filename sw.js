// زيزكوكيز · يحفظ واجهة التطبيق ليفتح بسرعة، والبيانات تأتي دائمًا من الخادم
const CACHE = 'ziz-shell-v58';

// تنبيه جاي من الخادم والتطبيق مقفول
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { /* no text */ }
  e.waitUntil(self.registration.showNotification(d.title || 'زيزكوكيز', { body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'push', data: { url: d.url || './' } }));
});

// الضغط على التنبيه يفتح التطبيق على صفحة الاعتماد
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    if (w) { w.navigate(url); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
const SHELL = ['./', './index.html', './config.js', './quality.js', './purchases.js', './transfers.js','./expenses.js','./hr.js', './stock.js', './rep-alert.js', './recipes.js', './orders.js', './push.js', './clients.js','./groups.js','./repclients.js','./leads.js','./skins.js','./looks.js','./looks.css','./look-cookie-1.jpg','./look-cookie-2.jpg','./look-bitfor.jpg', './logo.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// الصفحة نفسها: من الشبكة أولًا (لتصل التحديثات فورًا) ثم من الذاكرة عند انقطاع الاتصال
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
