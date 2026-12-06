// db.js — التخزين المحلي على الجهاز (IndexedDB).
// كل عنصر مربوط بلغة (خانة lang)، واللغات نفسها متخزنة في store اسمه langs.
// كل حاجة على الموبايل: مفيش سيرفر ومفيش حساب.

const DB_NAME = 'kelmati';
const DB_VERSION = 2;
const STORE_ITEMS = 'items';
const STORE_INBOX = 'inbox';
const STORE_META = 'meta';
const STORE_LANGS = 'langs';

// اللغة الافتراضية: المكتبة القديمة كلها بتتحول لإنجليزي
export const DEFAULT_LANG = 'en';

// اللغات الجاهزة اللي التطبيق بيعرف يقرا صورها (OCR) وينطقها
export const LANG_PRESETS = [
  { id: 'en', name: 'إنجليزي', ocr: 'eng', speech: 'en-US' },
  { id: 'de', name: 'ألماني', ocr: 'deu', speech: 'de-DE' }
];

export function presetFor(id) {
  return LANG_PRESETS.find((p) => p.id === id) || null;
}

let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const t = req.transaction;

      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        const s = db.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
        s.createIndex('type', 'type');
        s.createIndex('createdAt', 'createdAt');
        s.createIndex('lang', 'lang');
      } else {
        const s = t.objectStore(STORE_ITEMS);
        if (!s.indexNames.contains('lang')) s.createIndex('lang', 'lang');
        // ترحيل: أي عنصر قديم من غير لغة بيبقى إنجليزي
        s.openCursor().onsuccess = (ev) => {
          const c = ev.target.result;
          if (!c) return;
          const v = c.value;
          if (v && !v.lang) { v.lang = DEFAULT_LANG; c.update(v); }
          c.continue();
        };
      }

      if (!db.objectStoreNames.contains(STORE_INBOX)) {
        db.createObjectStore(STORE_INBOX, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'k' });
      }
      if (!db.objectStoreNames.contains(STORE_LANGS)) {
        const ls = db.createObjectStore(STORE_LANGS, { keyPath: 'id' });
        ls.put({ id: 'en', name: 'إنجليزي', ocr: 'eng', speech: 'en-US', createdAt: Date.now(), order: 0 });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode) {
  return open().then((db) => db.transaction(store, mode).objectStore(store));
}

function wrap(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function newId() {
  return 'it_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

export function newLangId() {
  return 'lg_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
}

/* ------- اللغات ------- */
export async function allLangs() {
  const store = await tx(STORE_LANGS, 'readonly');
  const rows = await wrap(store.getAll());
  return rows.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt || 0) - (b.createdAt || 0));
}

export async function putLang(lang) {
  const store = await tx(STORE_LANGS, 'readwrite');
  await wrap(store.put(lang));
  return lang;
}

export async function deleteLang(id) {
  const store = await tx(STORE_LANGS, 'readwrite');
  return wrap(store.delete(id));
}

/* ------- العناصر ------- */
export async function allItems() {
  const store = await tx(STORE_ITEMS, 'readonly');
  const rows = await wrap(store.getAll());
  return rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function putItem(item) {
  const store = await tx(STORE_ITEMS, 'readwrite');
  await wrap(store.put(item));
  return item;
}

export async function putItems(items) {
  const store = await tx(STORE_ITEMS, 'readwrite');
  await Promise.all(items.map((it) => wrap(store.put(it))));
  return items;
}

export async function deleteItem(id) {
  const store = await tx(STORE_ITEMS, 'readwrite');
  return wrap(store.delete(id));
}

export async function clearItems() {
  const store = await tx(STORE_ITEMS, 'readwrite');
  return wrap(store.clear());
}

export async function countItems() {
  const store = await tx(STORE_ITEMS, 'readonly');
  return wrap(store.count());
}

/* ------- صندوق الشير: بيتكتب من الـ service worker ومن الصفحة ------- */
export async function addInbox(entry) {
  const store = await tx(STORE_INBOX, 'readwrite');
  await wrap(store.put(entry));
  return entry;
}

export async function listInbox() {
  const store = await tx(STORE_INBOX, 'readonly');
  return wrap(store.getAll());
}

export async function deleteInbox(id) {
  const store = await tx(STORE_INBOX, 'readwrite');
  return wrap(store.delete(id));
}

/* ------- meta ------- */
export async function getMeta(k, fallback = null) {
  const store = await tx(STORE_META, 'readonly');
  const row = await wrap(store.get(k));
  return row ? row.v : fallback;
}

export async function setMeta(k, v) {
  const store = await tx(STORE_META, 'readwrite');
  return wrap(store.put({ k, v }));
}
