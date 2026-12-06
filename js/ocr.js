// ocr.js — قراءة الكلام من الصورة على الجهاز نفسه (Tesseract.js) بدون أي خدمة مدفوعة.
// كل الملفات موجودة محليًا في vendor/tesseract، فبيشتغل أوفلاين بعد أول تحميل للتطبيق.

let TesseractLib = null;
// عامل (worker) لكل لغة على حدة: eng للإنجليزي، deu للألماني
const workers = new Map();

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('failed to load ' + src));
    document.head.appendChild(s);
  });
}

const BASE = new URL('../vendor/tesseract/', import.meta.url).href;

async function getWorker(lang, onProgress) {
  if (!TesseractLib) {
    await loadScript(BASE + 'tesseract.min.js');
    TesseractLib = window.Tesseract;
    if (!TesseractLib) throw new Error('tesseract missing');
  }
  const code = lang || 'eng';
  if (workers.has(code)) return workers.get(code);

  const p = TesseractLib.createWorker(code, 1, {
    workerPath: BASE + 'worker.min.js',
    corePath: BASE,                 // يختار simd-lstm أو lstm حسب الجهاز
    langPath: BASE,
    lstmOnly: true,
    workerBlobURL: true,
    logger: (m) => {
      if (onProgress) onProgress(m);
    }
  });
  workers.set(code, p);
  try {
    return await p;
  } catch (e) {
    workers.delete(code);
    throw e;
  }
}

/**
 * يقرا صورة ويرجّع النص.
 * @param {File|Blob} file
 * @param {(p:{status:string,progress:number})=>void} onProgress
 * @param {string} lang كود اللغة في Tesseract: eng أو deu
 */
export async function ocrImage(file, onProgress, lang) {
  const worker = await getWorker(lang, onProgress);
  // تصغير الصور الكبيرة: أسرع وأدق
  const prepared = await shrink(file);
  const { data } = await worker.recognize(prepared);
  return cleanText(data && data.text ? data.text : '');
}

function cleanText(t) {
  return t
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/[|_~`^]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0)
    .join('\n')
    .trim();
}

function shrink(file, maxSide = 1600) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      if (scale >= 0.95) { URL.revokeObjectURL(url); resolve(file); return; }
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => {
        URL.revokeObjectURL(url);
        resolve(b || file);
      }, 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

export async function terminateOcr() {
  for (const [code, p] of workers) {
    try { const w = await p; await w.terminate(); } catch (e) { /* ignore */ }
    workers.delete(code);
  }
}
