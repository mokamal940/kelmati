// classify.js — تقسيم النص لكلمة / قاعدة / جملة بدون أي ذكاء اصطناعي.
// القواعد إرشادية (heuristics) وبتقول درجة ثقتها، والمستخدم يقدر يعدّل النوع بضغطة.

const AR_RE = /[\u0600-\u06FF]/;
const AR_GLOBAL = /[\u0600-\u06FF][\u0600-\u06FF\s،؛:.\-()"'’]*/g;

// كلمات بتدل إن السطر بيتكلم عن قاعدة (إنجليزي)
const RULE_WORDS_EN = [
  'tense', 'verb', 'noun', 'adjective', 'adverb', 'preposition', 'article',
  'pronoun', 'conjunction', 'plural', 'singular', 'passive', 'active voice',
  'conditional', 'gerund', 'infinitive', 'modal', 'present', 'past', 'future',
  'perfect', 'continuous', 'progressive', 'comparative', 'superlative',
  'countable', 'uncountable', 'phrasal verb', 'clause', 'subject', 'object',
  'grammar', 'rule', 'pattern', 'question form', 'negative form', 'auxiliary',
  'base form', 'past participle', 'irregular', 'regular verb', 'prefix', 'suffix',
  'reported speech', 'direct speech', 'relative clause', 'quantifier', 'determiner',
  'some/any', 'much/many', 'a few', 'a little'
];

// كلمات عربية بتدل على قاعدة
const RULE_WORDS_AR = [
  'قاعدة', 'زمن', 'المضارع', 'الماضي', 'المستقبل', 'حرف جر', 'حروف الجر',
  'أداة', 'أدوات', 'صفة', 'ظرف', 'ضمير', 'جمع', 'مفرد', 'مبني للمجهول',
  'شرط', 'شرطية', 'تصريف', 'مصدر', 'اسم', 'فعل', 'أفعال', 'نفي', 'سؤال',
  'مقارنة', 'تفضيل', 'معدود', 'غير معدود', 'تركيب', 'صيغة'
];

// كلمات ألماني بتدل على قاعدة
const RULE_WORDS_DE = [
  'artikel', 'verb', 'nomen', 'adjektiv', 'adverb', 'präposition', 'pronomen',
  'zeitform', 'perfekt', 'präteritum', 'plusquamperfekt', 'futur', 'konjunktiv',
  'akkusativ', 'dativ', 'genitiv', 'nominativ', 'modalverb', 'hilfsverb',
  'trennbar', 'steigerung', 'komparativ', 'superlativ', 'plural', 'singular',
  'satzbau', 'nebensatz', 'hauptsatz', 'regel', 'grammatik', 'umlaut', 'starke verben'
];

// علامات شكلية بتدل على قاعدة (صيغة تركيبية)
const STRUCT_PATTERNS = [
  /\s\+\s/,                    // have + p.p
  /→|->|=>/,                   // have → had
  /\bV[123]\b/,                // V1 V2 V3
  /\bp\.?\s?p\.?\b/i,          // p.p
  /\b(has|have|had)\s*\+/i,
  /\bto\s*\+\s*verb/i,
  /\bwill\s*\+/i,
  /\bverb\s*\+\s*ing/i,
  /\b(?:a|an|the)\s*\+\s*noun/i,
  /\bif\s*\+/i,
  /\bwould\s*\+/i,
  /\bnot\s*\+\s*verb/i,
  /[a-z]+\s*\/\s*[a-z]+\s*\+/i,  // have/has +
];

// كلمات لاتينية بأي لغة (فيها حروف الألماني كمان زي ä ö ü ß)
const EN_TOKEN = /[A-Za-zÀ-ÖØ-öø-ÿĀ-ž][A-Za-zÀ-ÖØ-öø-ÿĀ-ž'’\-]*/g;
const SENT_END = /[.!?؟]["'”’)]?$/;

function stripBullet(line) {
  return line
    .replace(/^\s*(?:[-*•·▪◦]|\d{1,2}[.)\-]|[①-⑳])\s*/, '')
    .replace(/^\s*[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '')
    .trim();
}

function words(s) {
  return (s.match(EN_TOKEN) || []);
}

function hasRuleSignal(text, lang) {
  const low = ' ' + text.toLowerCase() + ' ';
  const list = lang === 'de' ? RULE_WORDS_DE : lang === 'en' ? RULE_WORDS_EN : RULE_WORDS_EN.concat(RULE_WORDS_DE);
  for (const w of list) {
    // مطابقة كلمة كاملة أو عبارة
    if (w.includes(' ')) { if (low.includes(' ' + w + ' ')) return w; }
    else if (new RegExp('(^|[^a-z])' + w + '([^a-z]|$)', 'i').test(low)) return w;
  }
  if (AR_RE.test(text)) {
    for (const w of RULE_WORDS_AR) {
      if (text.includes(w)) return w;
    }
  }
  return null;
}

function hasStructSignal(text) {
  for (const re of STRUCT_PATTERNS) if (re.test(text)) return true;
  return false;
}

// يفصل "word = معنى" أو "word - معنى" أو "word: معنى"
function splitGloss(line) {
  const m = line.match(/^(.{1,80}?)\s*(?:=|—|–|\s-\s|:|\/)\s*(.+)$/);
  if (!m) return null;
  const left = m[1].trim();
  const right = m[2].trim();
  if (!left || !right) return null;
  const leftHasAr = AR_RE.test(left);
  const rightHasAr = AR_RE.test(right);
  if (leftHasAr === rightHasAr) {
    // الاتنين إنجليزي أو الاتنين عربي: مش معنى، سيبها
    return null;
  }
  return leftHasAr ? { text: right, meaning: left } : { text: left, meaning: right };
}

/**
 * يصنّف سطر واحد.
 * @returns {{type:'word'|'rule'|'sentence', confidence:number, text:string, meaning:string, example:string, reason:string}}
 */
export function classifyLine(raw, lang = 'en') {
  let line = stripBullet(String(raw || ''));
  let meaning = '';

  const g = splitGloss(line);
  if (g) { line = g.text; meaning = g.meaning; }

  // لو لسه فيه عربي جوه السطر، افصله كمعنى
  if (!meaning && AR_RE.test(line)) {
    const arParts = line.match(AR_GLOBAL);
    if (arParts) {
      const ar = arParts.join(' ').replace(/\s+/g, ' ').trim();
      const en = line.replace(AR_GLOBAL, ' ').replace(/\s+/g, ' ').trim();
      if (en && en.length >= 2) {
        meaning = ar.replace(/^[،؛:\-\s]+|[،؛:\-\s]+$/g, '');
        line = en;
      }
    }
  }

  line = line.replace(/\s+/g, ' ').trim();
  const w = words(line);
  const wc = w.length;
  const endsSentence = SENT_END.test(line);
  const ruleWord = hasRuleSignal(line, lang);
  const struct = hasStructSignal(line);

  let type = 'sentence';
  let confidence = 0.5;
  let reason = '';

  if (ruleWord) {
    type = 'rule';
    confidence = wc >= 12 ? 0.65 : 0.9;
    reason = 'فيها كلمة بتدل على قاعدة: ' + ruleWord;
  } else if (struct && wc <= 9) {
    type = 'rule';
    confidence = 0.78;
    reason = 'شكلها صيغة قاعدة (علامات زي + أو →)';
  } else if (wc === 0) {
    type = 'word';
    confidence = 0.3;
    reason = 'مفيش كلمات واضحة';
  } else if (wc === 1) {
    type = 'word';
    confidence = meaning ? 0.95 : 0.88;
    reason = 'كلمة واحدة';
  } else if (wc <= 3 && !endsSentence) {
    type = 'word';
    confidence = meaning ? 0.85 : 0.7;
    reason = 'عبارة قصيرة من غير علامة جملة';
  } else if (endsSentence && wc >= 3) {
    type = 'sentence';
    confidence = wc >= 5 ? 0.9 : 0.72;
    reason = 'فيها علامة نهاية جملة';
  } else if (wc >= 5) {
    type = 'sentence';
    confidence = 0.75;
    reason = 'جملة طويلة من غير علامة ترقيم';
  } else {
    type = 'sentence';
    confidence = 0.45;
    reason = 'مش واضحة، راجعها';
  }

  // لو فيه معنى عربي وكلمة واحدة، دي كلمة بثقة أعلى
  if (meaning && wc <= 3 && type !== 'rule') {
    type = 'word';
    confidence = Math.max(confidence, 0.85);
  }

  return {
    type,
    confidence: Math.round(confidence * 100) / 100,
    text: line,
    meaning,
    example: '',
    reason
  };
}

/**
 * ياخد بلوك نص ويرجّع قائمة عناصر مبدئية.
 */
export function splitBlock(raw, lang = 'en') {
  const text = String(raw || '').replace(/\r\n?/g, '\n').trim();
  if (!text) return [];

  let lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // لو سطر واحد طويل فيه كذا جملة، قسّمه
  if (lines.length === 1) {
    const one = lines[0];
    const sentenceSplit = one.split(/(?<=[.!?])\s+(?=[A-Z"'])/).map((s) => s.trim()).filter(Boolean);
    if (sentenceSplit.length > 1 && sentenceSplit.every((s) => words(s).length >= 3)) {
      lines = sentenceSplit;
    }
  }

  // كل سطر طويل أوي: قسّمه لجمل
  const out = [];
  for (const line of lines) {
    if (words(line).length > 40) {
      const parts = line.split(/(?<=[.!?])\s+(?=[A-Z"'])/).map((s) => s.trim()).filter(Boolean);
      if (parts.length > 1) { out.push(...parts); continue; }
    }
    out.push(line);
  }

  return out
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && words(l).length > 0)
    .slice(0, 60);
}

/** يرجّع شرح قصير بالعربي لنوع العنصر */
export function typeLabel(type) {
  return type === 'word' ? 'كلمة' : type === 'rule' ? 'قاعدة' : 'جملة';
}
