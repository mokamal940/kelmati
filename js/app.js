// app.js — قلب التطبيق: المكتبة، الإضافة، المراجعة، الإعدادات، واللغات.
import * as db from './db.js?v=2.7.0';
import { splitBlock, classifyLine, typeLabel } from './classify.js?v=2.7.0';
import { SEED_ITEMS } from './seed.js?v=2.7.0';
import { gameDefs, startGame, speak } from './games.js?v=2.7.0';
import { ocrImage } from './ocr.js?v=2.7.0';
import { aiSplit, aiGrade, aiCheck, aiGloss } from './ai.js?v=2.7.0';
import { installMohamedWords } from './mohamed-words.js?v=2.7.0';
import { installGrammarSentences } from './grammar-sentences.js?v=2.7.0';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const state = {
  items: [],
  langs: [],
  langId: db.DEFAULT_LANG,
  view: 'library',
  filter: 'all',
  situation: 'all',
  level: null,
  query: '',
  pending: [],
  manualType: 'word',
  editing: null,
  sharedImage: null,
  lastGame: null,
  aiKey: '',
  plan: null
};

/* ================= أدوات ================= */
function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

function dateLabel(ts) {
  try {
    return new Date(ts).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
  } catch (e) { return ''; }
}

function newItem(fields) {
  const now = Date.now();
  return {
    id: db.newId(),
    lang: fields.lang || state.langId,
    type: fields.type || 'word',
    text: (fields.text || '').trim(),
    meaning: (fields.meaning || '').trim(),
    example: (fields.example || '').trim(),
    note: fields.note || '',
    confidence: fields.confidence ?? 1,
    source: fields.source || 'manual',
    level: fields.level || (state.plan && state.plan.level) || 'A1',
    topic: fields.topic || '',
    situation: fields.situation || '',
    grammar: fields.grammar || '',
    createdAt: now,
    updatedAt: now,
    stats: { seen: 0, right: 0, wrong: 0 }
  };
}

async function toggleSaved(id) {
  const it = state.items.find((x) => x.id === id);
  if (!it) return false;
  it.saved = !it.saved;
  it.updatedAt = Date.now();
  await db.putItem(it);
  toast(it.saved ? 'اتحفظت في كلماتي ⭐' : 'اتشالت من كلماتي');
  return it.saved;
}

/* ================= اللغة الحالية ================= */
function currentLang() {
  return state.langs.find((l) => l.id === state.langId)
    || { id: state.langId, name: 'إنجليزي', ocr: 'eng', speech: 'en-US' };
}

function renderLangPill() {
  const el = $('#langName');
  if (el) el.textContent = currentLang().name;
}

async function switchLang(id) {
  if (id === state.langId) { closeLangSheet(); return; }
  state.langId = id;
  await db.setMeta('langId', id);
  const all = await db.allItems();
  state.items = all.filter((it) => (it.lang || db.DEFAULT_LANG) === id);
  state.pending = [];
  $('#preview').hidden = true;
  closeLangSheet();
  renderLangPill();
  renderLibrary();
  renderGamesHome();
  renderSettings();
  toast('بقيت في مكتبة ' + currentLang().name);
}

/* ================= التنقل ================= */
function go(view) {
  state.view = view;
  $$('.view').forEach((v) => { v.hidden = v.dataset.view !== view; });
  $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.goto === view));
  if (view === 'library') renderLibrary();
  if (view === 'games') renderGamesHome();
  if (view === 'review') renderReview();
  if (view === 'settings') renderSettings();
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* ================= المكتبة ================= */
const LEVEL_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1'];
function planLevelItems(items = state.items) {
  const level = state.plan && state.plan.level;
  if (!level) return items;
  const max = LEVEL_ORDER.indexOf(level);
  // محتوى المستوى الحالي واللي قبله، والأعلى مخفي لحد ما المستوى يتغير
  return items.filter((it) => !it.level || LEVEL_ORDER.indexOf(it.level) <= max);
}
function isDue(it) {
  const st = it.stats || {};
  return (st.wrong || 0) > 0 && (st.wrong || 0) >= (st.right || 0);
}
function dueItems() { return state.items.filter((it) => it.type !== 'rule' && isDue(it)); }
/* تقدم الوحدة: كل وحدة ١٠ دروس، وبيتحفظ على الجهاز */
const UNIT_LESSONS = 10;
function loadProgress() {
  try { return JSON.parse(localStorage.getItem('kelmatiProgress') || 'null') || { done: 0, unit: 1, lastDate: '' }; }
  catch (e) { return { done: 0, unit: 1, lastDate: '' }; }
}
function saveProgress(pr) { try { localStorage.setItem('kelmatiProgress', JSON.stringify(pr)); } catch (e) {} }
function completeLesson() {
  const pr = loadProgress();
  pr.done += 1;
  if (pr.done >= UNIT_LESSONS) { pr.done = 0; pr.unit += 1; }
  pr.lastDate = new Date().toDateString();
  saveProgress(pr);
  return pr;
}
function renderStats() {
  const c = { word: 0, rule: 0, sentence: 0 };
  let due = 0;
  for (const it of state.items.filter((x) => (x.level || 'A1') === selectedLevel())) {
    c[it.type] = (c[it.type] || 0) + 1;
    if (isDue(it)) due++;
  }
  $('#statsRow').innerHTML = `
    <div class="stat w"><b>${c.word}</b><span>كلمات</span></div>
    <div class="stat r"><b>${c.rule}</b><span>قواعد</span></div>
    <div class="stat s"><b>${c.sentence}</b><span>جمل</span></div>
    <div class="stat d"><b>${due}</b><span>للمراجعة</span></div>`;
}

function selectedLevel() { return state.level || (state.plan && state.plan.level) || 'A1'; }
function filteredItems() {
  const q = state.query.trim().toLowerCase();
  return state.items.filter((it) => {
    if (state.situation === '__saved') { if (!it.saved) return false; }
    else if ((it.level || 'A1') !== selectedLevel()) return false;
    if (state.filter !== 'all' && it.type !== state.filter) return false;
    if (!q) return true;
    return (it.text || '').toLowerCase().includes(q) || (it.meaning || '').toLowerCase().includes(q);
  });
}

function renderSituationChips() {
  const box = $('#situationChips');
  if (!box) return;
  const levels = ['A1', 'A2', 'B1', 'B2'];
  const count = (lv) => state.items.filter((it) => (it.level || 'A1') === lv).length;
  box.innerHTML = levels.map((lv) =>
    `<button class="chip ${state.situation !== '__saved' && selectedLevel() === lv ? 'active' : ''}" data-level="${lv}">${lv} (${count(lv)})</button>`).join('')
    + `<button class="chip ${state.situation === '__saved' ? 'active' : ''}" data-level="__saved">⭐ كلماتي</button>`;
  $$('#situationChips .chip').forEach((chip) => chip.addEventListener('click', () => {
    if (chip.dataset.level === '__saved') state.situation = '__saved';
    else { state.level = chip.dataset.level; state.situation = 'all'; }
    renderLibrary();
  }));
}
function renderLibrary() {
  renderToday();
  renderStats();
  renderSituationChips();
  const list = $('#itemList');
  const empty = $('#libraryEmpty');
  const rows = filteredItems();

  list.innerHTML = '';
  if (!state.items.length) {
    empty.hidden = false;
    list.hidden = true;
    return;
  }
  empty.hidden = true;
  list.hidden = false;

  if (!rows.length) {
    list.innerHTML = '<div class="card"><p class="muted" style="text-align:center">مفيش نتايج للبحث ده.</p></div>';
    return;
  }

  for (const it of rows) {
    const card = document.createElement('div');
    card.className = 'item';
    card.dataset.id = it.id;
    card.setAttribute('role', 'button');
    card.innerHTML = `
      <span class="item-main">
        <span class="item-en">${escapeHtml(it.text)}</span>
        ${it.meaning ? `<span class="item-ar">${escapeHtml(it.meaning)}</span>` : ''}
      </span>
      <button class="save-mark ${it.saved ? 'saved' : ''}" type="button" aria-label="احفظ في كلماتي">${it.saved ? '⭐' : '🔖'}</button>`;
    card.addEventListener('click', () => openSheet(it.id));
    card.querySelector('.save-mark').addEventListener('click', async (e) => {
      e.stopPropagation();
      await toggleSaved(it.id);
      renderLibrary();
    });
    list.appendChild(card);
  }
}

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ================= نافذة العنصر ================= */
function openSheet(id) {
  const it = state.items.find((x) => x.id === id);
  if (!it) return;
  state.editing = id;
  const wrap = $('#sheetWrap');
  const body = $('#sheetBody');
  const title = $('#sheetTitle');
  if (title) title.textContent = it.type === 'rule' ? 'القاعدة' : it.type === 'sentence' ? 'الجملة' : 'الكلمة';
  const mine = Array.isArray(it.userExamples) ? it.userExamples : [];
  body.innerHTML = `
    <div class="word-view">
      <div class="word-big" dir="ltr">${escapeHtml(it.text)}</div>
      ${it.meaning ? `<div class="word-meaning">${escapeHtml(it.meaning)}</div>` : ''}
      <div class="sheet-actions">
        <button class="btn primary" id="vSpeakWord">🔊 اسمع ${it.type === 'word' ? 'الكلمة' : 'النطق'}</button>
        <button class="btn ghost" id="vSave">${it.saved ? '⭐ في كلماتي' : '🔖 احفظ في كلماتي'}</button>
      </div>
      ${it.example ? `
      <div class="example-box">
        <label>جملة المثال</label>
        <p dir="ltr">${escapeHtml(it.example)}</p>
        <button class="btn ghost" id="vSpeakExample">🔊 اسمع الجملة</button>
      </div>` : ''}
      <div class="example-box">
        <label>أمثلتي أنا</label>
        <div id="vMine">
          ${mine.length ? mine.map((ex) => `
            <div class="my-example" data-exid="${escapeAttr(ex.id)}">
              <p dir="ltr">${escapeHtml(ex.text)}</p>
              <button class="btn ghost small" data-act="speak">🔊</button>
              <button class="btn ghost small danger-text" data-act="del">امسح</button>
            </div>`).join('') : '<p class="muted">لسه ما ضفتش مثال من عندك.</p>'}
        </div>
        <div class="field" style="margin-top:10px">
          <input id="vNewExample" dir="ltr" placeholder="اكتب مثال من عندك…">
        </div>
        <button class="btn ghost block" id="vAddExample">ضيف مثالي</button>
      </div>
    </div>`;
  wrap.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#vSpeakWord', body).addEventListener('click', () => speak(it.text, currentLang().speech));
  const exBtn = $('#vSpeakExample', body);
  if (exBtn) exBtn.addEventListener('click', () => speak(it.example, currentLang().speech));
  $('#vSave', body).addEventListener('click', async () => {
    const saved = await toggleSaved(it.id);
    $('#vSave', body).textContent = saved ? '⭐ في كلماتي' : '🔖 احفظ في كلماتي';
    renderLibrary();
  });
  $$('#vMine .my-example', body).forEach((row) => {
    const ex = mine.find((x) => x.id === row.dataset.exid);
    row.querySelector('[data-act="speak"]').addEventListener('click', () => ex && speak(ex.text, currentLang().speech));
    row.querySelector('[data-act="del"]').addEventListener('click', async () => {
      it.userExamples = (it.userExamples || []).filter((x) => x.id !== row.dataset.exid);
      it.updatedAt = Date.now();
      await db.putItem(it);
      openSheet(it.id);
      toast('اتمسح مثالك');
    });
  });
  $('#vAddExample', body).addEventListener('click', async () => {
    const text = $('#vNewExample', body).value.trim();
    if (!text) { toast('اكتب المثال الأول'); return; }
    it.userExamples = [...(it.userExamples || []), { id: db.newId(), text }];
    it.updatedAt = Date.now();
    await db.putItem(it);
    openSheet(it.id);
    toast('اتضاف مثالك');
  });
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}

function closeSheet() {
  $('#sheetWrap').hidden = true;
  document.body.style.overflow = '';
  state.editing = null;
}

/* ================= الإضافة: نص ================= */
async function startPreview(rawText, source) {
  const lines = splitBlock(rawText, state.langId);
  if (!lines.length) { toast('مفيش كلام مفهوم في النص ده'); return; }
  state.pending = lines.map((l) => ({ ...classifyLine(l, state.langId), source: source || 'text' }));
  renderPreview();

  // لو في مفتاح Gemini، جرّب التقسيم الذكي وبعدين ارجع للقواعد لو فشل
  if (state.aiKey) {
    const box = $('#previewCount');
    box.textContent = 'بحاول أفهم النص…';
    try {
      const ai = await aiSplit(rawText, state.aiKey, currentLang().name);
      if (ai && ai.length) {
        state.pending = ai.map((c) => ({ ...c, source: source || 'text' }));
        renderPreview();
        toast('اتقسّم بالذكاء الاصطناعي');
      } else {
        renderPreview();
      }
    } catch (e) {
      console.warn('ai split failed', e);
      renderPreview();
      toast('الذكاء الاصطناعي مش راضي يرد، استخدمت التقسيم العادي');
    }
  }
}

function renderPreview() {
  const box = $('#preview');
  const list = $('#previewList');
  list.innerHTML = '';
  if (!state.pending.length) { box.hidden = true; return; }
  box.hidden = false;
  $('#previewCount').textContent = state.pending.length + ' عنصر';

  state.pending.forEach((c, i) => {
    const card = document.createElement('div');
    card.className = 'cand';
    const low = c.confidence < 0.6;
    card.innerHTML = `
      <div class="cand-top">
        <div class="cand-text">${escapeHtml(c.text)}</div>
        <button class="cand-del" aria-label="شيل">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
      ${c.meaning ? `<div class="cand-meaning">${escapeHtml(c.meaning)}</div>` : ''}
      <div class="cand-types">
        <button class="chip ${c.type === 'word' ? 'active' : ''}" data-t="word">كلمة</button>
        <button class="chip ${c.type === 'rule' ? 'active' : ''}" data-t="rule">قاعدة</button>
        <button class="chip ${c.type === 'sentence' ? 'active' : ''}" data-t="sentence">جملة</button>
        <span class="conf ${low ? 'low' : ''}">${low ? 'مش متأكد · ' : ''}${Math.round(c.confidence * 100)}%</span>
      </div>`;
    card.querySelectorAll('[data-t]').forEach((b) => {
      b.addEventListener('click', () => {
        state.pending[i].type = b.dataset.t;
        state.pending[i].confidence = 1;
        renderPreview();
      });
    });
    card.querySelector('.cand-del').addEventListener('click', () => {
      state.pending.splice(i, 1);
      renderPreview();
    });
    list.appendChild(card);
  });

  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function savePending() {
  if (!state.pending.length) return;
  const now = Date.now();
  const items = state.pending.map((c) =>
    newItem({ type: c.type, text: c.text, meaning: c.meaning, example: c.example, confidence: c.confidence, source: c.source || 'text' })
  ).map((it) => ({ ...it, createdAt: now + Math.random() }));
  if (state.aiKey) {
    const need = items.filter((it) => !it.meaning && it.type !== 'rule').slice(0, 8);
    if (need.length) {
      toast('بجيب المعاني…', 5000);
      for (const it of need) {
        try {
          const g = await aiGloss(it.text, currentLang().name, state.aiKey);
          if (g) it.meaning = g;
        } catch (e) { /* سيبها من غير معنى */ }
      }
    }
  }
  await db.putItems(items);
  state.items = [...items, ...state.items];
  state.pending = [];
  $('#preview').hidden = true;
  $('#pasteArea').value = '';
  $('#previewList').innerHTML = '';
  renderLibrary();
  go('library');
  toast(`اتحفظ ${items.length} عنصر`);
}

/* ================= الإضافة: صورة ================= */
async function handleImage(file, opts = {}) {
  if (!file) return;
  state.sharedImage = file;
  const wrap = $('#imgPreviewWrap');
  const img = $('#imgPreview');
  img.src = URL.createObjectURL(file);
  wrap.hidden = false;
  $('#ocrRun').hidden = false;
  $('#pickImage').hidden = true;
  setPane('image');
  if (opts.autoRun) await runOcr();
}

async function runOcr() {
  if (!state.sharedImage) return;
  if (!currentLang().ocr) {
    toast('القراءة من الصور مش متاحة للغة دي. الصق النص بإيدك.');
    return;
  }
  const prog = $('#ocrProgress');
  const bar = $('#ocrBar');
  const status = $('#ocrStatus');
  const btn = $('#ocrRun');
  prog.hidden = false;
  btn.disabled = true;
  btn.textContent = 'بقرأ…';
  bar.style.width = '4%';
  status.textContent = 'بحمّل أداة القراءة…';

  const map = {
    'loading tesseract core': 'بحمّل أداة القراءة…',
    'initializing tesseract': 'بجهّز القراءة…',
    'loading language traineddata': 'بحمّل بيانات اللغة…',
    'initializing api': 'بجهّز القراءة…',
    'recognizing text': 'بقرأ الصورة…'
  };

  try {
    const text = await ocrImage(state.sharedImage, (m) => {
      const pct = Math.max(4, Math.round((m.progress || 0) * 100));
      bar.style.width = pct + '%';
      status.textContent = map[m.status] || 'شغال…';
    }, currentLang().ocr || 'eng');
    bar.style.width = '100%';
    status.textContent = 'خلصت';
    btn.hidden = true;
    if (!text || text.replace(/\s/g, '').length < 3) {
      toast('مقدرتش أقرا كلام في الصورة دي. جرّب صورة أوضح.');
      btn.disabled = false;
      btn.textContent = 'جرّب تاني';
      return;
    }
    $('#pasteArea').value = text;
    setPane('text');
    startPreview(text, 'image');
    toast('قريت الصورة، شوف التقسيم');
  } catch (e) {
    console.error(e);
    status.textContent = 'القراءة وقفت';
    btn.disabled = false;
    btn.textContent = 'جرّب تاني';
    toast('حصلت مشكلة في القراءة. ممكن تلصق النص بإيدك.');
  }
}

function setPane(name) {
  $$('#addTabs .seg').forEach((s) => s.classList.toggle('active', s.dataset.tab === name));
  $$('.pane').forEach((p) => { p.hidden = p.dataset.pane !== name; });
}


/* ================= خطة المذاكرة ================= */
const PLAN_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const PLAN_MINUTES = [5, 10, 15, 30, 60];
const PLAN_PURPOSES = [
  ['work', 'شغل'], ['study', 'دراسة'], ['travel', 'سفر'],
  ['daily', 'حياة يومية'], ['exam', 'امتحان / شهادة'], ['fun', 'متعة وهواية']
];
function loadPlan() {
  try { return JSON.parse(localStorage.getItem('kelmatiPlan') || 'null'); } catch (e) { return null; }
}
function savePlan(plan) {
  state.plan = plan;
  try { localStorage.setItem('kelmatiPlan', JSON.stringify(plan)); } catch (e) { /* ignore */ }
  renderToday(); renderPlanSummary(); renderLibrary();
}
function planMinutes() {
  const p = state.plan;
  if (!p) return 15;
  return p.minutes === 'more' ? 90 : (Number(p.minutes) || 15);
}
function planLabel() {
  const p = state.plan;
  if (!p) return 'لسه ما اخترتش خطة';
  const mins = p.minutes === 'more' ? 'أكتر من ساعة' : planMinutes() + ' دقيقة';
  const purpose = (PLAN_PURPOSES.find((x) => x[0] === p.purpose) || [])[1] || '';
  return `مستوى ${p.level} · ${mins} في اليوم${purpose ? ' · عشان ' + purpose : ''}`;
}
function renderPlanSummary() {
  const el = $('#planSummary');
  if (el) el.innerHTML = `<p class="muted">${escapeHtml(planLabel())}</p>`;
}
function renderToday() {
  const mins = planMinutes();
  const pr = loadProgress();
  const doneToday = pr.lastDate === new Date().toDateString();
  const html = `
    <h3>${doneToday ? 'الدرس التالي' : 'درس النهاردة'}</h3>
    <p class="muted">${escapeHtml(planLabel())}</p>
    <p class="unit-progress">الوحدة ${pr.unit}: خلصت ${pr.done} من ${UNIT_LESSONS} دروس</p>
    <div class="unit-bar"><i style="width:${Math.round((pr.done / UNIT_LESSONS) * 100)}%"></i></div>
    <button class="btn primary block" data-today="normal">${doneToday ? 'ابدأ الدرس التالي' : 'ابدأ درسك العادي'} (${mins >= 90 ? 'أكتر من ساعة' : mins + ' دقيقة'})</button>
    <button class="btn busy block" data-today="busy">يومي مضغوط — مراجعة سريعة ٥ دقايق</button>
    <p class="hint">المراجعة السريعة بتجيب أضعف كلماتك والمستحقة الأول، عشان ما تبعدش عن اللغة.</p>`;
  for (const id of ['#todayCard', '#todayCardGames']) {
    const el = $(id);
    if (!el) continue;
    el.innerHTML = html;
    el.querySelector('[data-today="normal"]').addEventListener('click', () => startToday(false));
    el.querySelector('[data-today="busy"]').addEventListener('click', () => startToday(true));
  }
}
function questionsForMinutes(mins) {
  if (mins <= 5) return 10;
  if (mins <= 10) return 20;
  if (mins <= 15) return 30;
  if (mins <= 30) return 60;
  if (mins <= 60) return 100;
  return 130;
}
function startToday(busy) {
  go('games');
  const mins = busy ? 5 : planMinutes();
  runGame('mixed', {
    count: questionsForMinutes(mins),
    title: busy ? 'مراجعة سريعة — يوم مضغوط' : 'درس النهاردة',
    lesson: !busy
  });
}
function openPlanSheet() {
  const body = $('#planBody');
  const cur = state.plan || { level: 'A1', minutes: 15, purpose: 'daily' };
  let level = cur.level, minutes = cur.minutes, purpose = cur.purpose;
  const chip = (group, val, label, active) =>
    `<button class="chip ${active ? 'active' : ''}" data-plan-${group}="${val}">${label}</button>`;
  body.innerHTML = `
    <p class="muted">اختار مستواك ووقتك وهدفك، وهنظبط درسك اليومي على كده. تقدر تعدّلها أي وقت من الإعدادات.</p>
    <label class="lbl">مستواك الحالي</label>
    <div class="chips tight" id="planLevels">${PLAN_LEVELS.map((l) => chip('level', l, l, l === level)).join('')}</div>
    <label class="lbl">فاضي قد إيه في اليوم؟</label>
    <div class="chips tight" id="planMinutes">
      ${PLAN_MINUTES.map((m) => chip('minutes', m, m === 60 ? 'ساعة' : m + ' دقيقة', String(minutes) === String(m))).join('')}
      ${chip('minutes', 'more', 'أكتر من ساعة', minutes === 'more')}
      ${chip('minutes', 'custom', 'عدد تاني…', !PLAN_MINUTES.includes(Number(minutes)) && minutes !== 'more')}
    </div>
    <div class="field" id="planCustomWrap" hidden>
      <label>اكتب عدد الدقايق اللي متاح ليك</label>
      <input id="planCustom" type="number" min="1" max="600" inputmode="numeric" dir="ltr" value="${PLAN_MINUTES.includes(Number(minutes)) || minutes === 'more' ? '' : minutes}">
    </div>
    <label class="lbl">بتذاكر عشان إيه؟</label>
    <div class="chips tight" id="planPurposes">${PLAN_PURPOSES.map(([v, l]) => chip('purpose', v, l, v === purpose)).join('')}</div>
    <div class="sheet-actions">
      <button class="btn ghost" id="planCancel">مش دلوقتي</button>
      <button class="btn primary" id="planSave">احفظ خطتي</button>
    </div>`;
  const customWrap = $('#planCustomWrap', body);
  const syncCustom = () => { customWrap.hidden = minutes !== 'custom'; };
  syncCustom();
  const wire = (sel, attr, set) => $$(sel + ' .chip', body).forEach((c) => c.addEventListener('click', () => {
    set(c.dataset[attr]);
    $$(sel + ' .chip', body).forEach((x) => x.classList.toggle('active', x === c));
    syncCustom();
  }));
  wire('#planLevels', 'planLevel', (v) => { level = v; });
  wire('#planMinutes', 'planMinutes', (v) => { minutes = v === 'more' || v === 'custom' ? v : Number(v); });
  wire('#planPurposes', 'planPurpose', (v) => { purpose = v; });
  $('#planCancel', body).addEventListener('click', closePlanSheet);
  $('#planSave', body).addEventListener('click', () => {
    let mins = minutes;
    if (minutes === 'custom') {
      mins = Math.max(1, Math.min(600, Number($('#planCustom', body).value) || 15));
    }
    savePlan({ level, minutes: mins, purpose });
    closePlanSheet();
    toast('اتحفظت خطتك: ' + planLabel());
  });
  $('#planWrap').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closePlanSheet() {
  $('#planWrap').hidden = true;
  document.body.style.overflow = '';
}

/* ================= قسم المراجعة المستقل ================= */
function renderReview() {
  const box = $('#reviewList');
  const due = dueItems();
  $('#reviewCount').textContent = due.length
    ? 'عندك ' + due.length + ' عنصر محتاج مراجعة'
    : 'مفيش حاجة مستحقة للمراجعة دلوقتي، الله ينور.';
  box.innerHTML = '';
  for (const it of due) {
    const card = document.createElement('div');
    card.className = 'item';
    card.innerHTML = `<span class="item-main"><span class="item-en">${escapeHtml(it.text)}</span>${it.meaning ? `<span class="item-ar">${escapeHtml(it.meaning)}</span>` : ''}</span>`;
    card.addEventListener('click', () => openSheet(it.id));
    box.appendChild(card);
  }
  const btn = $('#reviewTestBtn');
  btn.disabled = due.length < 2;
  btn.onclick = () => {
    go('games');
    runGame('mixed', { items: due.concat(planLevelItems().filter((x) => !due.includes(x)).slice(0, 20)), count: Math.min(30, Math.max(10, due.length * 2)), title: 'اختبار المراجعة' });
  };
}

/* ================= الألعاب ================= */
function renderGamesHome() {
  renderToday();
  const box = $('#gameCards');
  box.innerHTML = '';
  const defs = gameDefs(planLevelItems(), currentLang());
  for (const g of defs) {
    const ok = g.count >= g.need;
    const card = document.createElement('button');
    card.className = 'gcard' + (ok ? '' : ' off');
    card.innerHTML = `
      <span class="gi" style="background:${g.tint}">${g.icon}</span>
      <b>${g.title}</b>
      <small>${g.desc}</small>
      <span class="count">${ok ? g.count + ' عنصر جاهز' : 'محتاج ' + g.need + ' على الأقل'}</span>`;
    card.addEventListener('click', () => {
      if (!ok) { toast('محتاج عناصر أكتر في المكتبة للمراجعة دي'); return; }
      runGame(g.id);
    });
    box.appendChild(card);
  }
  $('#gamesHint').innerHTML = state.items.length
    ? `<p class="muted">الأسئلة بتتاخد من مكتبة ${escapeHtml(currentLang().name)} (${state.items.length} عنصر). كل إجابة بتتسجل، والعناصر اللي بتغلط فيها بتظهر أكتر.</p>`
    : `<p class="muted">مكتبة ${escapeHtml(currentLang().name)} فاضية. ضيف كلمات من تبويب الإضافة أو من المكتبة، وبعدين ارجع هنا.</p>`;
}

function runGame(id, opts = {}) {
  $('#gamesHome').hidden = true;
  const stage = $('#gameStage');
  stage.hidden = false;
  state.lastGame = id;
  const levelItems = opts.items || planLevelItems();
  startGame(stage, id, {
    items: levelItems.length >= 4 ? levelItems : state.items,
    count: opts.count,
    title: opts.title,
    lang: currentLang(),
    langName: currentLang().name,
    onNextLesson: () => startToday(false),
    onFinishLesson: () => { if (opts.lesson) completeLesson(); renderToday(); },
    onExit: () => {
      $('#gamesHome').hidden = false;
      stage.hidden = true;
      renderGamesHome();
    },
    onToggleSave: (itemId) => toggleSaved(itemId),
    isSaved: (itemId) => { const x = state.items.find((i) => i.id === itemId); return !!(x && x.saved); },
    onAnswer: async (itemId, ok) => {
      const it = state.items.find((x) => x.id === itemId);
      if (!it) return;
      const stats = it.stats || { seen: 0, right: 0, wrong: 0 };
      stats.seen += 1;
      if (ok) stats.right += 1; else stats.wrong += 1;
      it.stats = stats;
      await db.putItem(it);
    }
  });
}

/* ================= الإعدادات ================= */
function renderSettings() {
  const c = { word: 0, rule: 0, sentence: 0 };
  let seen = 0, right = 0, wrong = 0;
  for (const it of state.items) {
    c[it.type] = (c[it.type] || 0) + 1;
    const st = it.stats || {};
    seen += st.seen || 0; right += st.right || 0; wrong += st.wrong || 0;
  }
  const pct = seen ? Math.round((right / seen) * 100) : 0;
  $('#aiKey').value = state.aiKey || '';
  $('#aiStatus').textContent = state.aiKey
    ? 'المفتاح محفوظ على الجهاز. التقسيم والمعاني والتصحيح بيستخدموه دلوقتي.'
    : 'مفيش مفتاح: التقسيم بالقواعد المحلية والتصحيح مطابقة حرفية.';
  $('#settingsStats').innerHTML = `
    <span>اللغة الحالية</span><b>${escapeHtml(currentLang().name)}</b>
    <span>كل العناصر</span><b>${state.items.length}</b>
    <span>كلمات</span><b>${c.word}</b>
    <span>قواعد</span><b>${c.rule}</b>
    <span>جمل</span><b>${c.sentence}</b>
    <span>إجابات في المراجعة</span><b>${seen}</b>
    <span>نسبة الصح</span><b>${pct}%</b>`;
  renderLangList();
  renderPlanSummary();
}

async function renderLangList() {
  const box = $('#langList');
  if (!box) return;
  let all = [];
  try { all = await db.allItems(); } catch (e) { /* ignore */ }
  box.innerHTML = '';
  for (const l of state.langs) {
    const n = all.filter((it) => (it.lang || db.DEFAULT_LANG) === l.id).length;
    const b = document.createElement('button');
    b.className = 'lang-row' + (state.langId === l.id ? ' active' : '');
    b.innerHTML = `<span class="lname">${escapeHtml(l.name)}</span><span class="lcount">${n} عنصر</span>`;
    b.addEventListener('click', () => switchLang(l.id));
    box.appendChild(b);
  }
}

/* ================= نافذة إضافة لغة ================= */
function openLangSheet() {
  const body = $('#langBody');
  const presets = db.LANG_PRESETS.filter((p) => !state.langs.some((l) => l.name === p.name));
  body.innerHTML = `
    <p class="muted">كل لغة ليها مكتبتها لوحدها: كلمات وقواعد وجمل. مش بيتخلطوا.</p>
    <div class="chips" id="langPresets" style="margin:0 0 12px">
      ${presets.map((p) => `<button class="chip" data-preset="${p.id}">${p.name}</button>`).join('')}
    </div>
    <div class="field">
      <label>أو اكتب اسم اللغة</label>
      <input id="langNameInput" dir="auto" placeholder="مثلاً: فرنساوي">
    </div>
    <p class="hint">القراءة من الصور شغالة للإنجليزي والألماني. أي لغة تانية بتشتغل عادي في الإضافة والمراجعة، بس الصور هتحتاج تلصق النص بإيدك.</p>
    <div class="sheet-actions">
      <button class="btn ghost" id="langCancel">إلغاء</button>
      <button class="btn primary" id="langSave">ضيف</button>
    </div>`;
  $('#langWrap').hidden = false;
  document.body.style.overflow = 'hidden';
  let picked = '';
  $$('#langPresets .chip', body).forEach((c) => {
    c.addEventListener('click', () => {
      picked = c.dataset.preset;
      $$('#langPresets .chip', body).forEach((x) => x.classList.toggle('active', x === c));
      $('#langNameInput', body).value = c.textContent.trim();
    });
  });
  $('#langCancel', body).addEventListener('click', closeLangSheet);
  $('#langSave', body).addEventListener('click', () => addLanguage($('#langNameInput', body).value, picked));
}

function closeLangSheet() {
  const w = $('#langWrap');
  if (w) w.hidden = true;
  document.body.style.overflow = '';
}

async function addLanguage(name, presetId) {
  const preset = presetId ? db.presetFor(presetId) : null;
  const finalName = (name || '').trim() || (preset ? preset.name : '');
  if (!finalName) { toast('اكتب اسم اللغة'); return; }
  if (state.langs.some((l) => l.name === finalName)) { toast('اللغة دي موجودة عندك'); return; }
  const id = preset && !state.langs.some((l) => l.id === preset.id) ? preset.id : db.newLangId();
  const rec = {
    id,
    name: finalName,
    ocr: preset ? preset.ocr : '',
    speech: preset ? preset.speech : '',
    createdAt: Date.now(),
    order: state.langs.length
  };
  await db.putLang(rec);
  state.langs.push(rec);
  state.langId = rec.id;
  await db.setMeta('langId', rec.id);
  state.items = [];
  closeLangSheet();
  renderLangPill();
  renderLibrary();
  renderGamesHome();
  renderSettings();
  toast('اتضافت لغة ' + finalName + ' — ابدأ ضيف كلماتها');
}

async function exportLibrary(mode = 'all') {
  const all = await db.allItems();
  const only = mode === 'lang';
  const items = only ? all.filter((it) => (it.lang || db.DEFAULT_LANG) === state.langId) : all;
  const langs = only ? state.langs.filter((l) => l.id === state.langId) : state.langs;
  const data = { app: 'kelmati', version: 2, exportedAt: new Date().toISOString(), langs, items };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  a.href = url;
  a.download = `kelmati-${only ? 'lang' : 'all'}-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('الملف اتنزل في التنزيلات');
}

async function importLibrary(file) {
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const rows = Array.isArray(data) ? data : data.items;
    if (!Array.isArray(rows)) throw new Error('bad file');

    // لغات الملف: بتتضاف لو مش موجودة
    const fileLangs = Array.isArray(data.langs) ? data.langs : [];
    for (const l of fileLangs) {
      if (!l || !l.id) continue;
      if (!state.langs.some((x) => x.id === l.id)) {
        const rec = {
          id: l.id, name: l.name || l.id, ocr: l.ocr || '', speech: l.speech || '',
          createdAt: l.createdAt || Date.now(), order: l.order ?? state.langs.length
        };
        await db.putLang(rec);
        state.langs.push(rec);
      }
    }

    const existing = await db.allItems();
    const byId = new Map(existing.map((i) => [i.id, i]));
    let added = 0, updated = 0;
    const touched = [];
    for (const r of rows) {
      if (!r || !r.text) continue;
      const lang = r.lang || db.DEFAULT_LANG;
      if (!state.langs.some((x) => x.id === lang)) {
        const rec = { id: lang, name: lang, ocr: '', speech: '', createdAt: Date.now(), order: state.langs.length };
        await db.putLang(rec);
        state.langs.push(rec);
      }
      const item = {
        ...newItem({ type: r.type, text: r.text, meaning: r.meaning, example: r.example, source: r.source || 'import', lang }),
        ...r,
        lang,
        stats: r.stats || { seen: 0, right: 0, wrong: 0 }
      };
      if (!item.id) item.id = db.newId();
      if (byId.has(item.id)) updated++; else added++;
      byId.set(item.id, item);
      touched.push(item);
    }
    await db.putItems(touched);
    const all = await db.allItems();
    state.items = all.filter((it) => (it.lang || db.DEFAULT_LANG) === state.langId);
    renderLibrary();
    renderSettings();
    renderGamesHome();
    toast(`اتضاف ${added} واتحدّث ${updated}`);
  } catch (e) {
    console.error(e);
    toast('الملف مش مقروء. لازم يكون ملف JSON طالع من التطبيق.');
  }
}

/* ================= صندوق الشير ================= */
async function handleInbox() {
  let entries = [];
  try { entries = await db.listInbox(); } catch (e) { return; }
  if (!entries.length) return;

  const textEntry = entries.find((e) => e.kind === 'text' && (e.text || '').trim());
  const imgEntry = entries.find((e) => e.kind === 'image' && e.blob);

  const banner = $('#shareBanner');
  banner.hidden = false;

  if (imgEntry) {
    $('#shareBannerSub').textContent = 'صورة وصلت — بقرأها دلوقتي';
    go('add');
    await handleImage(imgEntry.blob, { autoRun: true });
  } else if (textEntry) {
    const preview = (textEntry.text || '').slice(0, 40);
    $('#shareBannerSub').textContent = preview;
    go('add');
    setPane('text');
    $('#pasteArea').value = textEntry.text;
    startPreview(textEntry.text, 'share');
  }

  for (const e of entries) await db.deleteInbox(e.id);
  setTimeout(() => { banner.hidden = true; }, 6000);
}


/* ================= التثبيت على الموبايل ================= */
let installPrompt = null;

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

// لوحة التثبيت: زرار واحد لو كروم عرض التثبيت، وإلا خطوات مرقّمة
function renderInstallPanel() {
  const panel = $('#installPanel');
  if (!panel) return;
  if (isInstalled()) { panel.hidden = true; return; }
  panel.hidden = false;
  const oneTap = $('#btnInstallNow');
  const steps = $('#installSteps');
  const sub = $('#installSub');
  if (installPrompt) {
    oneTap.hidden = false;
    steps.hidden = true;
    sub.textContent = 'دوسة واحدة وتلاقي الأيقونة على الشاشة.';
  } else {
    oneTap.hidden = true;
    steps.hidden = false;
    sub.textContent = 'زي أي تطبيق: أيقونة على الشاشة، وبيشتغل من غير إنترنت.';
  }
}

function initInstall() {
  renderInstallPanel();

  // كروم بيبعت الحدث ده لما التطبيق يبقى قابل للتثبيت بضغطة
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    renderInstallPanel();
  });

  const oneTap = $('#btnInstallNow');
  if (oneTap) oneTap.addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch (e) { /* المستخدم قفل النافذة */ }
    installPrompt = null;
    renderInstallPanel();
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    const panel = $('#installPanel');
    if (panel) panel.hidden = true;
    toast('تمام، كلماتي اتثبت على الشاشة');
  });
}

/* ================= service worker ================= */
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // لو وصل إصدار جديد وسيطر على الصفحة، حدّث مرة واحدة عشان يظهر فورًا
  let reloadedForSw = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadedForSw) return;
    reloadedForSw = true;
    location.reload();
  });
  const run = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => { console.log('sw ready', reg.scope); reg.update().catch(() => {}); })
      .catch((e) => console.warn('sw failed', e));
  };
  if (document.readyState === 'complete') run();
  else window.addEventListener('load', run);
}

/* ================= التشغيل ================= */
let booted = false;
async function boot() {
  if (booted) return;
  booted = true;
  // التنقل
  $$('[data-goto]').forEach((b) => b.addEventListener('click', () => go(b.dataset.goto)));
  $('#btnAddTop').addEventListener('click', () => go('add'));
  $('#brandHome').addEventListener('click', () => {
    $('#gameStage').hidden = true;
    $('#gamesHome').hidden = false;
    go('library');
  });
  state.plan = loadPlan();
  $('#btnEditPlan').addEventListener('click', openPlanSheet);
  const ttsBtn = $('#btnTtsTest');
  if (ttsBtn) ttsBtn.addEventListener('click', () => {
    const ok = speak('Hello Mohamed. This is a pronunciation test.', 'en-US');
    const st = $('#ttsStatus');
    if (st) st.textContent = ok
      ? 'لو سمعت الجملة، النطق شغال. لو ما سمعتش، اتأكد إن صوت الموبايل مش صامت وإن المتصفح مسموح له بالصوت.'
      : 'المتصفح ده مش داعم النطق. جرّب كروم.';
  });
  $('#planClose').addEventListener('click', closePlanSheet);
  $('#planBg').addEventListener('click', closePlanSheet);

  // فلاتر البحث
  $$('#filterChips .chip').forEach((c) => {
    c.addEventListener('click', () => {
      state.filter = c.dataset.filter;
      $$('#filterChips .chip').forEach((x) => x.classList.toggle('active', x === c));
      renderLibrary();
    });
  });
  let searchT;
  $('#searchInput').addEventListener('input', (e) => {
    clearTimeout(searchT);
    searchT = setTimeout(() => { state.query = e.target.value; renderLibrary(); }, 120);
  });

  // إضافة: تبويبات
  $$('#addTabs .seg').forEach((s) => s.addEventListener('click', () => setPane(s.dataset.tab)));

  // نص
  $('#pasteSplit').addEventListener('click', () => startPreview($('#pasteArea').value, 'text'));
  $('#pasteClear').addEventListener('click', () => {
    $('#pasteArea').value = '';
    state.pending = [];
    $('#preview').hidden = true;
  });
  $('#previewClose').addEventListener('click', () => { $('#preview').hidden = true; state.pending = []; });
  $('#previewSave').addEventListener('click', savePending);

  // صورة
  $('#pickImage').addEventListener('click', () => $('#imgInput').click());
  $('#imgInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) handleImage(f);
  });
  $('#ocrRun').addEventListener('click', runOcr);

  // يدوي
  $$('#manualType .chip').forEach((c) => {
    c.addEventListener('click', () => {
      state.manualType = c.dataset.type;
      $$('#manualType .chip').forEach((x) => x.classList.toggle('active', x === c));
    });
  });
  $('#manualSave').addEventListener('click', async () => {
    const text = $('#mText').value.trim();
    if (!text) { toast('اكتب العنصر الأول'); return; }
    const item = newItem({
      type: state.manualType,
      text,
      meaning: $('#mMeaning').value,
      example: $('#mExample').value,
      source: 'manual'
    });
    await db.putItem(item);
    state.items.unshift(item);
    $('#mText').value = ''; $('#mMeaning').value = ''; $('#mExample').value = '';
    renderLibrary();
    toast('اتحفظ في المكتبة');
  });

  // مجموعة البداية
  $('#btnSeed').addEventListener('click', async () => {
    const now = Date.now();
    const items = SEED_ITEMS.map((s, i) => ({ ...newItem({ ...s, source: 'seed' }), createdAt: now - i }));
    await db.putItems(items);
    state.items = [...items, ...state.items];
    renderLibrary();
    renderGamesHome();
    toast('اتضافت ' + items.length + ' عنصر');
  });

  // نافذة العنصر
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#sheetBg').addEventListener('click', closeSheet);
  $('#shareBannerClose').addEventListener('click', () => { $('#shareBanner').hidden = true; });

  // إعدادات: مفتاح الذكاء الاصطناعي
  $('#aiSave').addEventListener('click', async () => {
    const key = $('#aiKey').value.trim();
    if (!key) { toast('الصق المفتاح الأول'); return; }
    const btn = $('#aiSave');
    btn.disabled = true;
    btn.textContent = 'بختبر…';
    try {
      await aiCheck(key);
      state.aiKey = key;
      await db.setMeta('aiKey', key);
      $('#aiStatus').textContent = 'المفتاح شغّال ومحفوظ على الجهاز.';
      toast('المفتاح شغّال');
    } catch (e) {
      console.warn(e);
      $('#aiStatus').textContent = 'المفتاح مش شغّال. راجع إنك ناسخه صح وإن الـ API مفعّل.';
      toast('المفتاح مش مقبول');
    }
    btn.disabled = false;
    btn.textContent = 'حفظ المفتاح';
  });
  $('#aiClear').addEventListener('click', async () => {
    state.aiKey = '';
    await db.setMeta('aiKey', '');
    $('#aiKey').value = '';
    $('#aiStatus').textContent = 'مفيش مفتاح: التقسيم بالقواعد المحلية.';
    toast('اتمسح المفتاح');
  });

  // زرار جيب المفتاح: بيفتح صفحة جوجل في تبويب جديد
  $('#btnGetKey').addEventListener('click', () => {
    window.open('https://aistudio.google.com/apikey', '_blank', 'noopener');
  });

  // اللغة
  $('#langBtn').addEventListener('click', openLangSheet);
  $('#btnAddLang').addEventListener('click', openLangSheet);
  $('#langClose').addEventListener('click', closeLangSheet);
  $('#langBg').addEventListener('click', closeLangSheet);

  // إعدادات
  $('#btnExportLang').addEventListener('click', () => exportLibrary('lang'));
  $('#btnExport').addEventListener('click', () => exportLibrary('all'));
  $('#btnImport').addEventListener('click', () => $('#importInput').click());
  $('#importInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) importLibrary(f);
  });
  $('#btnResetLang').addEventListener('click', async () => {
    const nm = currentLang().name;
    if (!confirm('هتمسح كل عناصر مكتبة ' + nm + '. متأكد؟')) return;
    const all = await db.allItems();
    const mine = all.filter((it) => (it.lang || db.DEFAULT_LANG) === state.langId);
    for (const it of mine) await db.deleteItem(it.id);
    state.items = [];
    renderLibrary();
    renderSettings();
    renderGamesHome();
    toast('اتمسحت مكتبة ' + nm);
  });

  $('#btnReset').addEventListener('click', async () => {
    if (!confirm('هتمسح كل حاجة: كل اللغات وكل الكلمات. متأكد؟')) return;
    if (!confirm('آخر تأكيد: مفيش رجوع إلا لو عندك ملف نسخة.')) return;
    await db.clearItems();
    state.items = [];
    renderLibrary();
    renderSettings();
    renderGamesHome();
    toast('اتمسح كل حاجة');
  });

  // تحميل البيانات
  try {
    state.langs = await db.allLangs();
    if (!state.langs.length) {
      const en = { id: 'en', name: 'إنجليزي', ocr: 'eng', speech: 'en-US', createdAt: Date.now(), order: 0 };
      await db.putLang(en);
      state.langs = [en];
    }
    const saved = (await db.getMeta('langId', db.DEFAULT_LANG)) || db.DEFAULT_LANG;
    state.langId = state.langs.some((l) => l.id === saved) ? saved : state.langs[0].id;
    const everything = await db.allItems();
    state.items = everything.filter((it) => (it.lang || db.DEFAULT_LANG) === state.langId);
    state.aiKey = (await db.getMeta('aiKey', '')) || '';
    renderLangPill();
    const added = (await installMohamedWords(db, newItem)) + (await installGrammarSentences(db, newItem));
    if (added && state.langId === 'en') {
      state.items = (await db.allItems()).filter((it) => (it.lang || db.DEFAULT_LANG) === 'en');
    }
  } catch (e) {
    console.error('db failed', e);
    toast('التخزين مش شغال في المتصفح ده');
  }
  renderLibrary();
  renderSettings();
  if (!state.plan) openPlanSheet();

  // فتح من شير أو من اختصار؟
  const params = new URLSearchParams(location.search);
  if (params.has('share')) {
    history.replaceState({}, '', location.pathname);
    await handleInbox();
  } else if (params.get('go') === 'add' || params.get('go') === 'games') {
    go(params.get('go'));
    history.replaceState({}, '', location.pathname);
  }

  // الـ service worker — بيسجّل بدري عشان يشتغل أوفلاين ويستقبل الشير
  registerServiceWorker();
  initInstall();
}

document.addEventListener('DOMContentLoaded', boot);
