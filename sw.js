// sw.js — يخلي التطبيق يشتغل أوفلاين، وبيستقبل الشير من أي تطبيق تاني.
const VERSION = '2.7.1';
const SHELL = 'kelmati-shell-' + VERSION;
const RUNTIME = 'kelmati-runtime-' + VERSION;

const ASSETS = [
  './',
  './index.html',
  './css/styles.css?v=2.7.1',
  './manifest.webmanifest',
  './js/app.js?v=2.7.1',
  './js/db.js?v=2.7.1',
  './js/classify.js?v=2.7.1',
  './js/games.js?v=2.7.1',
  './js/seed.js?v=2.7.1',
  './js/ocr.js?v=2.7.1',
  './js/ai.js?v=2.7.1',
  './js/mohamed-words.js?v=2.7.1',
  './js/grammar-sentences.js?v=2.7.1',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // ---- الشير: POST من قائمة الشير في أندرويد ----
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith(handleShare(req));
    return;
  }

  if (req.method !== 'GET') return;
  if (url.origin !== self.location.origin) return; // Gemini API مثلاً بيمشي عادي

  // صفحات: من الكاش الأول، وبعدين الشبكة
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put('./index.html', copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // ملفات الكود (js/css): شبكة أول عشان التحديث يوصل فورًا، والكاش احتياطي أوفلاين.
  // باقي الملفات (صور/أيقونات): كاش أول.
  const isCode = /\.(?:js|css|html|webmanifest)$/.test(url.pathname);
  if (isCode) {
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(SHELL).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }))
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(RUNTIME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});

/* ================= استقبال الشير ================= */
function idb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('kelmati', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('items')) {
        const s = db.createObjectStore('items', { keyPath: 'id' });
        s.createIndex('type', 'type');
        s.createIndex('createdAt', 'createdAt');
      }
      if (!db.objectStoreNames.contains('inbox')) db.createObjectStore('inbox', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function put(store, value) {
  return new Promise((resolve, reject) => {
    const t = store.transaction('inbox', 'readwrite');
    t.objectStore('inbox').put(value);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}

function uid() {
  return 'in_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

async function handleShare(req) {
  const back = new URL('./?share=1', self.registration.scope).href;
  try {
    const form = await req.formData();
    const text = (form.get('text') || '').toString().trim();
    const url = (form.get('url') || '').toString().trim();
    const title = (form.get('title') || '').toString().trim();
    const files = form.getAll('image').filter((f) => f && typeof f === 'object' && 'size' in f && f.size > 0);

    const store = await idb();
    for (const f of files) {
      await put(store, { id: uid(), kind: 'image', blob: f, name: f.name || 'image', ts: Date.now() });
    }
    const combined = [text, url].filter(Boolean).join('\n').trim();
    if (combined) {
      await put(store, { id: uid(), kind: 'text', text: combined, title, ts: Date.now() });
    }
  } catch (err) {
    // حتى لو فشل التخزين، رجّع المستخدم للتطبيق
  }
  return Response.redirect(back, 303);
}
