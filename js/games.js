// games.js — أربع ألعاب بتشتغل من مكتبة المستخدم، بدون أي خدمة خارجية.
import { EMOJI_DECK } from './seed.js?v=2.6.2';

const MAX_Q = 10;

/* ---------- helpers ---------- */
function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2).toLowerCase(), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) {
    if (kid === null || kid === undefined || kid === false) continue;
    n.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
  }
  return n;
}

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// تطبيع عربي بسيط لمقارنة المعاني (أ/ا، ة/ه، من غير تشكيل)
const normAr = (s) =>
  String(s || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();

// العناصر اللي ليها صورة في ديك الصور: بالمطابقة مع الكلمة الإنجليزية أو المعنى العربي
export function picturePool(items, lang) {
  const out = [];
  const usedEmoji = new Set();
  for (const it of items) {
    if (!it.text) continue;
    const t = String(it.text).toLowerCase().trim();
    const m = normAr(it.meaning);
    for (const [en, emoji, ar] of EMOJI_DECK) {
      const hit = t === en || (m && ar && m.includes(normAr(ar)));
      if (hit && !usedEmoji.has(emoji)) { usedEmoji.add(emoji); out.push({ word: it.text, emoji }); break; }
    }
  }
  // لو مكتبته مفيهاش كلمات ليها صورة (وده العادي في أول الطريق)، بنكمّل من ديك الصور الجاهز
  // ده للإنجليزي بس، عشان مانخلطش لغتين في نفس السؤال
  const isEn = !lang || !lang.id || lang.id === 'en';
  if (isEn && out.length < 8) {
    for (const [en, emoji] of EMOJI_DECK) {
      if (usedEmoji.has(emoji)) continue;
      usedEmoji.add(emoji);
      out.push({ word: en, emoji });
    }
  }
  return out;
}

function shuffle(a) {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function sample(a, n) { return shuffle(a).slice(0, n); }

// النطق: متصفحات كروم/بريف على أندرويد حساسة — cancel() قبل speak() مباشرة
// ممكن يلغي النطق الجديد، والـutterance لو مفيش مرجع ليه ممكن يضيع.
// عشان كده: منلغي إلا لو في صوت شغال فعلًا، ونستنى لحظة، ونحتفظ بمرجع،
// ونعمل resume() جوه نفس لمسة المستخدم.
let _utt = null;
let _voicesReady = false;
function primeVoices() {
  try {
    if (!('speechSynthesis' in window)) return;
    const load = () => { _voicesReady = window.speechSynthesis.getVoices().length > 0; };
    load();
    window.speechSynthesis.addEventListener && window.speechSynthesis.addEventListener('voiceschanged', load);
  } catch (e) { /* ignore */ }
}
primeVoices();
function pickVoice(lang) {
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    const want = (lang || 'en-US').toLowerCase();
    return voices.find((v) => (v.lang || '').toLowerCase() === want)
      || voices.find((v) => (v.lang || '').toLowerCase().startsWith('en-us'))
      || voices.find((v) => /^en[-_]/i.test(v.lang || ''))
      || null;
  } catch (e) { return null; }
}
function speak(text, speechLang) {
  try {
    if (!('speechSynthesis' in window)) return false;
    const clean = String(text || '').replace(/[()]/g, '').trim();
    if (!clean) return false;
    const synth = window.speechSynthesis;
    const utter = () => {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = speechLang || 'en-US';
      u.rate = clean.split(/\s+/).length > 3 ? 0.85 : 0.9;
      u.pitch = 1;
      u.volume = 1;
      const v = pickVoice(u.lang);
      if (v && /^en/i.test(u.lang)) u.voice = v;
      _utt = u; // مرجع ثابت عشان المتصفح ما يرميهوش قبل ما ينطق
      u.onend = u.onerror = () => { if (_utt === u) _utt = null; };
      try { synth.resume(); } catch (e) {}
      synth.speak(u);
      // بريف/كروم ساعات بيعلّق في حالة paused — صحّيه بعد لحظة
      setTimeout(() => { try { if (synth.paused) synth.resume(); } catch (e) {} }, 120);
    };
    if (synth.speaking || synth.pending) {
      synth.cancel();
      setTimeout(utter, 80); // ما تنطقش في نفس لحظة الإلغاء
    } else {
      utter(); // جوه لمسة المستخدم مباشرة
    }
    return true;
  } catch (e) { return false; }
}

/* ---------- تعريف الألعاب ---------- */
export function gameDefs(items, lang) {
  const langName = (lang && lang.name) || 'إنجليزي';
  const words = items.filter((i) => i.type === 'word' && i.text);
  const sentences = items.filter((i) => i.type === 'sentence' && (i.text || '').split(/\s+/).length >= 4);
  const withMeaning = items.filter((i) => i.text && i.meaning);
  return [
    {
      id: 'write-word',
      title: 'اكتب الكلمة',
      icon: '✍️',
      tint: 'var(--word-soft)',
      desc: 'بيوريك المعنى أو جملة ناقصة، وأنت تكتب الكلمة ' + langName + '.',
      count: words.length,
      need: 2
    },
    {
      id: 'sentence',
      title: 'رتّب الجملة',
      icon: '🧩',
      tint: 'var(--sentence-soft)',
      desc: 'كلمات مبعترة، دوس عليها بالترتيب الصح.',
      count: sentences.length,
      need: 2
    },
    {
      id: 'choice',
      title: 'اختار الصح',
      icon: '🎯',
      tint: 'var(--rule-soft)',
      desc: '٤ اختيارات وسؤال واحد، اختار الصح.',
      count: withMeaning.length,
      need: 4
    },
    {
      id: 'pictures',
      title: 'طابق الصورة',
      icon: '🖼️',
      tint: 'var(--brand-soft)',
      desc: 'طابق الكلمة مع الصورة الصح.',
      count: picturePool(items, lang).length,
      need: 4
    }
  ];
}

/* ---------- بناء الأسئلة ---------- */
function weakScore(it) { const s = it.stats || {}; return (s.wrong || 0) * 2 - (s.right || 0) + ((s.seen || 0) === 0 ? 1 : 0); }
function ordered(pool, weakFirst) {
  const r = shuffle(pool);
  if (weakFirst) r.sort((a, b) => weakScore(b) - weakScore(a));
  return r;
}
function buildWriteWord(items, max = MAX_Q, weakFirst = false) {
  const pool = items.filter((i) => i.type === 'word' && i.text && (i.meaning || i.example));
  const qs = [];
  for (const it of ordered(pool, weakFirst)) {
    if (qs.length >= max) break;
    let prompt = '';
    let sub = '';
    if (it.meaning) {
      prompt = it.meaning;
      sub = 'اكتب الكلمة';
    } else if (it.example && it.example.toLowerCase().includes(it.text.toLowerCase())) {
      prompt = it.example.replace(new RegExp(it.text, 'i'), '______');
      sub = 'كمّل الفراغ';
    } else continue;
    qs.push({ kind: 'type', itemId: it.id, prompt, sub, answer: it.text, ltr: false, speakText: it.text });
  }
  return qs;
}

function buildSentence(items) {
  const pool = items.filter((i) => i.type === 'sentence' && (i.text || '').split(/\s+/).length >= 4);
  const qs = [];
  for (const it of shuffle(pool)) {
    if (qs.length >= MAX_Q) break;
    const words = it.text.replace(/\s+/g, ' ').trim().split(' ');
    if (words.length < 4) continue;
    qs.push({ kind: 'order', itemId: it.id, answer: it.text, words, speakText: it.text });
  }
  return qs;
}

function buildChoice(items, max = MAX_Q, weakFirst = false) {
  const pool = items.filter((i) => i.text && (i.meaning || i.example));
  const qs = [];
  for (const it of ordered(pool, weakFirst)) {
    if (qs.length >= max) break;
    const askMeaning = !!it.meaning && Math.random() < 0.5;
    if (askMeaning) {
      const others = sample(pool.filter((x) => x.id !== it.id && x.text && norm(x.text) !== norm(it.text)), 3);
      const opts = shuffle([it, ...others]).map((o) => ({ label: o.text, correct: o.id === it.id, ltr: true }));
      if (opts.length < 3) continue;
      qs.push({ kind: 'choice', itemId: it.id, prompt: it.meaning, sub: 'اختار الكلمة الصح', options: opts, answer: it.text, speakText: it.text });
    } else if (it.example && it.example.toLowerCase().includes(it.text.toLowerCase())) {
      const blanked = it.example.replace(new RegExp(it.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '______');
      const others = sample(pool.filter((x) => x.id !== it.id && x.text && norm(x.text) !== norm(it.text)), 3);
      const opts = shuffle([it, ...others]).map((o) => ({ label: o.text, correct: o.id === it.id, ltr: true }));
      if (opts.length < 3) continue;
      qs.push({ kind: 'choice', itemId: it.id, prompt: blanked, sub: 'اختار اللي يكمّل الجملة', options: opts, answer: it.text, ltr: true, speakText: it.text });
    }
  }
  return qs;
}

function buildPairs(items, lang) {
  const rounds = [];
  const deck = shuffle(picturePool(items, lang));
  for (let r = 0; r < 3; r++) {
    const picked = deck.slice(r * 4, r * 4 + 4);
    if (picked.length < 4) break;
    rounds.push({ kind: 'pairs', pairs: picked.map((p) => ({ word: p.word, emoji: p.emoji })) });
  }
  return rounds;
}

// درس/مراجعة مختلطة: اختيارات + كتابة، الأضعف والمستحق الأول
function buildMixed(items, max = 8) {
  const choice = buildChoice(items, max, true);
  const write = buildWriteWord(items, max, true);
  const qs = []; const used = new Set();
  let ci = 0, wi = 0;
  while (qs.length < max && (ci < choice.length || wi < write.length)) {
    // كل ٣ أسئلة: اتنين اختيارات وواحد كتابة
    const takeWrite = qs.length % 3 === 2 && wi < write.length;
    const q = takeWrite ? write[wi++] : (ci < choice.length ? choice[ci++] : write[wi++]);
    if (!q) break;
    if (used.has(q.itemId)) continue;
    used.add(q.itemId); qs.push(q);
  }
  return qs;
}

/* ---------- التشغيل ---------- */
export function startGame(root, gameId, ctx) {
  const { items, onAnswer, onExit, grade, lang, count, title, onToggleSave, isSaved } = ctx;
  const speechLang = (lang && lang.speech) || 'en-US';
  let qs = [];
  let total = 0;

  if (gameId === 'write-word') qs = buildWriteWord(items);
  else if (gameId === 'sentence') qs = buildSentence(items);
  else if (gameId === 'choice') qs = buildChoice(items);
  else if (gameId === 'pictures') qs = buildPairs(items, lang);
  else if (gameId === 'mixed') qs = buildMixed(items, count || 8);

  const titles = { 'write-word': 'اكتب الكلمة', sentence: 'رتّب الجملة', choice: 'اختار الصح', pictures: 'طابق الصورة', mixed: title || 'مراجعة مختلطة' };

  let idx = 0;
  let right = 0;
  let wrong = 0;

  root.hidden = false;
  root.innerHTML = '';
  const stage = h('div', { class: 'stage' });
  const exitBtn = h('button', { class: 'icon-btn', 'aria-label': 'رجوع', html:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    onclick: () => { root.innerHTML = ''; root.hidden = true; onExit(); } });
  const titleEl = h('div', { class: 'stage-title' }, h('b', { text: titles[gameId] || 'لعبة' }), h('span', { text: '' }));
  const scoreEl = h('div', { class: 'score-chip', text: '✓ ٠' });
  const saveBtn = h('button', { class: 'icon-btn save-btn', type: 'button', 'aria-label': 'احفظ في كلماتي', text: '🔖' });
  saveBtn.addEventListener('click', () => {
    const q = qs[idx];
    if (!q || !q.itemId || typeof onToggleSave !== 'function') return;
    Promise.resolve(onToggleSave(q.itemId)).then((saved) => {
      saveBtn.textContent = saved ? '⭐' : '🔖';
      saveBtn.classList.toggle('saved', !!saved);
    });
  });
  const prog = h('i');
  const body = h('div', { class: 'stage-body' });
  stage.append(
    h('div', { class: 'stage-top' }, exitBtn, titleEl, saveBtn, scoreEl),
    h('div', { class: 'stage-progress' }, prog),
    body
  );
  root.appendChild(stage);

  if (!qs.length) {
    body.appendChild(h('div', { class: 'card' },
      h('h3', { text: 'مش كفاية عناصر للمراجعة دي' }),
      h('p', { class: 'muted', text: 'زوّد عناصر من نوعها في المكتبة الأول، وبعدين ارجع.' })
    ));
    body.appendChild(h('div', { class: 'stage-foot' },
      h('button', { class: 'btn primary block', text: 'رجوع للمراجعة', onclick: () => { root.innerHTML = ''; root.hidden = true; onExit(); } })
    ));
    return;
  }

  total = qs.length;

  function updateTop() {
    const done = Math.min(idx, total);
    titleEl.querySelector('span').textContent = `سؤال ${done + (done < total ? 1 : 0)} من ${total} · صح ${right}`;
    scoreEl.textContent = '✓ ' + right;
    prog.style.width = Math.round((done / total) * 100) + '%';
  }

  const SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18 6a8.5 8.5 0 0 1 0 12"/></svg>';
  function speakBtn(text) {
    const b = h('button', { class: 'speak-btn', type: 'button', 'aria-label': 'اسمع النطق: ' + text, html: SPEAKER });
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); speak(text, speechLang); });
    return b;
  }
  const hasLatin = (s) => /[A-Za-z]/.test(String(s || ''));

  function next() {
    if (idx >= total) return finish();
    updateTop();
    body.innerHTML = '';
    const q = qs[idx];
    const savedNow = !!(q && q.itemId && typeof isSaved === 'function' && isSaved(q.itemId));
    saveBtn.textContent = savedNow ? '⭐' : '🔖';
    saveBtn.classList.toggle('saved', savedNow);
    saveBtn.hidden = !(q && q.itemId);
    if (q.kind === 'type') renderType(q);
    else if (q.kind === 'choice') renderChoice(q);
    else if (q.kind === 'order') renderOrder(q);
    else if (q.kind === 'pairs') renderPairs(q);
  }

  function answered(q, ok, feedbackBox, nextBtn, note) {
    onAnswer && onAnswer(q.itemId, ok, q);
    if (ok) right++; else wrong++;
    scoreEl.textContent = '✓ ' + right;
    titleEl.querySelector('span').textContent = `سؤال ${Math.min(idx + 1, total)} من ${total} · صح ${right}`;
    feedbackBox.className = 'feedback show ' + (ok ? 'ok' : 'bad');
    const main = ok ? 'صح ✔' : 'مش صح ✘';
    feedbackBox.innerHTML = main +
      ' <small>' + escapeHtml(q.answer || '') + '</small>' +
      (note ? '<small>' + escapeHtml(note) + '</small>' : '');
    nextBtn.hidden = false;
    nextBtn.focus({ preventScroll: true });
    // الإجابة الصح تتنطق لوحدها: كلمة في الاختيارات/الكتابة، وجملة كاملة في الترتيب
    if (ok) speak(q.speakText || q.answer, speechLang);
  }

  /* --- سؤال كتابة --- */
  function renderType(q) {
    const letters = String(q.answer || '').split('').map((ch, i) => (i === 0 ? ch : /[A-Za-z]/.test(ch) ? '_' : ch));
    const qBox = h('div', { class: 'q' },
      h('div', { class: 'q-label', text: q.sub }),
      h('div', { class: 'q-big' + (q.ltr ? ' ltr' : ''), text: q.prompt }),
      h('div', { class: 'q-hint', text: letters.join(' ') })
    );
    if (hasLatin(q.prompt)) qBox.appendChild(speakBtn(q.prompt.replace(/______/g, '')));
    const input = h('input', { type: 'text', dir: 'ltr', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'اكتب هنا…' });
    const fb = h('div', { class: 'feedback' });
    const nextBtn = h('button', { class: 'btn primary block', text: 'اللي بعده', hidden: true, onclick: () => { idx++; next(); } });
    const checkBtn = h('button', { class: 'btn primary', text: 'تأكيد' });

    let done = false;
    const doCheck = async () => {
      if (done) return;
      const val = input.value.trim();
      if (!val) return;
      done = true;
      input.disabled = true;
      checkBtn.disabled = true;

      let ok = norm(val) === norm(q.answer);
      let note = '';
      if (!ok && typeof grade === 'function') {
        checkBtn.textContent = 'براجع…';
        try {
          const g = await grade(q, val);
          ok = !!g.correct;
          note = g.note || '';
        } catch (e) { /* يرجع للمقارنة الحرفية */ }
      }
      answered(q, ok, fb, nextBtn, note);
    };
    checkBtn.addEventListener('click', doCheck);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doCheck(); });

    body.append(qBox, h('div', { class: 'answer-row' }, input, checkBtn), fb, h('div', { class: 'stage-foot' }, nextBtn));
    setTimeout(() => input.focus({ preventScroll: true }), 60);
  }

  /* --- اختيار من متعدد --- */
  function renderChoice(q) {
    const qBox = h('div', { class: 'q' },
      h('div', { class: 'q-label', text: q.sub }),
      h('div', { class: 'q-big' + (q.ltr ? ' ltr' : ''), text: q.prompt })
    );
    if (hasLatin(q.prompt)) qBox.appendChild(speakBtn(q.prompt.replace(/______/g, '')));
    const list = h('div', { class: 'choices' });
    const fb = h('div', { class: 'feedback' });
    const nextBtn = h('button', { class: 'btn primary block', text: 'اللي بعده', hidden: true, onclick: () => { idx++; next(); } });
    const letters = ['أ', 'ب', 'ج', 'د'];
    let done = false;
    q.options.forEach((o, i) => {
      const b = h('button', { class: 'choice' + (o.ltr ? ' ltr' : '') },
        h('span', { class: 'k', text: letters[i] || '' }),
        h('span', { class: 'choice-label', text: o.label })
      );
      b.addEventListener('click', () => {
        if (done) return;
        done = true;
        list.querySelectorAll('.choice').forEach((x) => (x.disabled = true));
        b.classList.add(o.correct ? 'ok' : 'bad');
        if (!o.correct) {
          const rightBtn = [...list.querySelectorAll('.choice')][q.options.findIndex((x) => x.correct)];
          rightBtn && rightBtn.classList.add('ok');
        }
        answered(q, o.correct, fb, nextBtn);
      });
      const wrap = h('div', { class: 'choice-wrap' }, b);
      if (hasLatin(o.label)) wrap.appendChild(speakBtn(o.label));
      list.appendChild(wrap);
    });
    body.append(qBox, list, fb, h('div', { class: 'stage-foot' }, nextBtn));
  }

  /* --- ترتيب الجملة --- */
  function renderOrder(q) {
    const qBox = h('div', { class: 'q' },
      h('div', { class: 'q-label', text: 'دوس على الكلمات بالترتيب الصح' }),
      h('div', { class: 'q-sub', text: 'الجملة فيها ' + q.words.length + ' كلمات' })
    );
    const answerLine = h('div', { class: 'order-line', dir: 'ltr' });
    const poolLine = h('div', { class: 'order-pool', dir: 'ltr' });
    const chosen = [];
    const chips = shuffle(q.words.map((w, i) => ({ w, i })));
    const fb = h('div', { class: 'feedback' });
    const nextBtn = h('button', { class: 'btn primary block', text: 'اللي بعده', hidden: true, onclick: () => { idx++; next(); } });
    const checkBtn = h('button', { class: 'btn primary', text: 'تأكيد' });
    let done = false;

    function redraw() {
      answerLine.innerHTML = '';
      if (!chosen.length) answerLine.appendChild(h('span', { class: 'order-ph', text: 'الجملة هتتبني هنا' }));
      chosen.forEach((c, pos) => {
        const chip = h('button', { class: 'wchip in', text: c.w });
        chip.addEventListener('click', () => {
          if (done) return;
          chosen.splice(pos, 1);
          // نرجّع نفس الشريحة اللي اتختارت (الترتيب مبعتر، فالمؤشر الأصلي مش مكانها في الشاشة)
          if (c.el) c.el.classList.remove('used');
          redraw();
        });
        answerLine.appendChild(chip);
      });
      checkBtn.disabled = chosen.length !== q.words.length;
    }

    chips.forEach((c) => {
      const chip = h('button', { class: 'wchip', text: c.w });
      c.el = chip; // كل شريحة مربوطة بعنصرها، فالكلمات المكررة ما تتلخبطش
      chip.addEventListener('click', () => {
        if (done || chip.classList.contains('used')) return;
        chip.classList.add('used');
        chosen.push(c);
        redraw();
      });
      poolLine.appendChild(chip);
    });

    checkBtn.addEventListener('click', () => {
      if (done || chosen.length !== q.words.length) return;
      done = true;
      poolLine.querySelectorAll('.wchip').forEach((x) => (x.disabled = true));
      answerLine.querySelectorAll('.wchip').forEach((x) => (x.disabled = true));
      checkBtn.disabled = true;
      const built = chosen.map((c) => c.w).join(' ');
      answered(q, norm(built) === norm(q.answer), fb, nextBtn);
    });

    redraw();
    body.append(qBox, answerLine, poolLine, h('div', { class: 'answer-row', style: 'margin-top:14px' }, checkBtn), fb, h('div', { class: 'stage-foot' }, nextBtn));
  }

  /* --- لعبة الصور --- */
  function renderPairs(q) {
    const qBox = h('div', { class: 'q' },
      h('div', { class: 'q-label', text: 'طابق الكلمة مع الصورة' }),
      h('div', { class: 'q-sub', text: 'دوس على الصورة وبعدها على الكلمة' })
    );
    const left = h('div', { class: 'pcol' });
    const rightCol = h('div', { class: 'pcol' });
    const grid = h('div', { class: 'pairs' }, left, rightCol);
    const fb = h('div', { class: 'feedback' });
    const nextBtn = h('button', { class: 'btn primary block', text: 'اللي بعده', hidden: true, onclick: () => { idx++; next(); } });
    let selected = null;
    let matched = 0;
    let mistakes = 0;

    const emojis = shuffle(q.pairs);
    const words = shuffle(q.pairs);

    emojis.forEach((p) => {
      const card = h('button', { class: 'pcard emoji', text: p.emoji, 'data-word': p.word });
      card.addEventListener('click', () => {
        if (card.classList.contains('done')) return;
        left.querySelectorAll('.pcard').forEach((x) => x.classList.remove('sel'));
        card.classList.add('sel');
        selected = card;
      });
      left.appendChild(card);
    });

    words.forEach((p) => {
      const card = h('button', { class: 'pcard', text: p.word, 'data-word': p.word });
      card.appendChild(speakBtn(p.word));
      card.addEventListener('click', () => {
        if (!selected || card.classList.contains('done')) return;
        const ok = selected.dataset.word === card.dataset.word;
        if (ok) {
          speak(p.word, speechLang);
          selected.classList.add('done');
          card.classList.add('done');
          selected = null;
          matched++;
          if (matched === q.pairs.length) {
            fb.className = 'feedback show ' + (mistakes === 0 ? 'ok' : 'bad');
            fb.textContent = mistakes === 0 ? 'كله صح من أول مرة ✔' : 'خلصتها، وفيها ' + mistakes + ' غلطة';
            nextBtn.hidden = false;
          }
        } else {
          mistakes++;
          const bad = selected;
          bad.classList.add('err');
          card.classList.add('err');
          setTimeout(() => { bad.classList.remove('err'); card.classList.remove('err'); }, 420);
          selected = null;
        }
      });
      rightCol.appendChild(card);
    });

    body.append(qBox, grid, fb, h('div', { class: 'stage-foot' }, nextBtn));
  }

  function finish() {
    updateTop();
    prog.style.width = '100%';
    body.innerHTML = '';
    const pct = total ? Math.round((right / total) * 100) : 0;
    const msg = pct >= 90 ? 'ممتاز! مستواك ثابت.' : pct >= 60 ? 'كويس، كمّل والفرق بيبان.' : 'محصلش مشكلة، دي مراجعة مش امتحان.';
    body.append(
      h('div', { class: 'result card' },
        h('div', { class: 'score', text: pct + '%' }),
        h('p', { text: `صح ${right} من ${total}` }),
        h('p', { text: msg })
      ),
      h('div', { class: 'stage-foot' },
        h('button', { class: 'btn primary block', text: 'راجعها تاني', onclick: () => startGame(root, gameId, ctx) }),
        h('button', { class: 'btn ghost block', text: 'رجوع للمراجعة', onclick: () => { root.innerHTML = ''; root.hidden = true; onExit(); } })
      )
    );
  }

  next();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export { speak };
