// ai.js — طبقة اختيارية بالكامل. من غير مفتاح، التطبيق بيشتغل بالقواعد المحلية.
// لو المستخدم حط مفتاح Gemini بتاعه بنفسه، بنستخدمه في التقسيم والتصحيح المتسامح.
// المفتاح بيتحفظ على الجهاز بس (IndexedDB) ومش بيتحط في أي ملف في الريبو.

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

const SPLIT_SYSTEM = `أنت مدرّس إنجليزي لطالب مصري مبتدئ.
بتاخد نص إنجليزي (ممكن يكون من صورة أو رسالة) وتقسّمه لعناصر تعليمية.
لكل عنصر اختار نوع واحد بس:
- word: كلمة مفردة أو عبارة قصيرة (٢-٣ كلمات) من غير فعل كامل.
- rule: نص بيشرح أو بيمثل قاعدة نحوية (أزمنة، أدوات، حروف جر، صيغ فعل، شرط، if/would/used to، مقارنة...).
- sentence: جملة كاملة.
لكل عنصر اكتب meaning: معنى أو شرح قصير بالمصري (سطر واحد).
ولو العنصر فيه جملة مثال واضحة، حطها في example.
ماتخترعش عناصر مش موجودة في النص، وماتعيدش نفس العنصر مرتين.`;

const SPLIT_SCHEMA = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: {
      type: { type: 'STRING', enum: ['word', 'rule', 'sentence'] },
      text: { type: 'STRING' },
      meaning: { type: 'STRING' },
      example: { type: 'STRING' }
    },
    required: ['type', 'text']
  }
};

const GRADE_SYSTEM = `أنت مدرّس إنجليزي متسامح بيراجع إجابة طالب مصري مبتدئ.
قارن إجابة الطالب بالإجابة الصح. اعتبر الإجابة صح لو:
- الفرق حرف أو اتنين في التهجئة، أو حروف كابيتال/سمول، أو علامة ترقيم.
- الطالب كتب صيغة تانية صحيحة لنفس الكلمة (مثلاً make/made في سياقها الصح).
- الطالب كتب مرادف صح في نفس المعنى.
اعتبرها غلط لو المعنى اتغير أو الكلمة مختلفة.
ارجع JSON فيه correct (true/false) و note: تعليق قصير بالمصري (سطر واحد).`;

const GRADE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    correct: { type: 'BOOLEAN' },
    note: { type: 'STRING' }
  },
  required: ['correct']
};

async function callGemini(key, system, userText, schema, modelIndex = 0) {
  const model = MODELS[modelIndex];
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: userText }] }],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: schema
    }
  };

  const res = await fetch(`${ENDPOINT}${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.text().catch(() => '');
    // موديل مش متاح؟ جرّب اللي بعده
    if (res.status === 404 && modelIndex + 1 < MODELS.length) {
      return callGemini(key, system, userText, schema, modelIndex + 1);
    }
    const e = new Error('gemini ' + res.status);
    e.detail = err.slice(0, 300);
    throw e;
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p) => p.text || '').join('').trim();
  if (!text) throw new Error('empty response');
  return JSON.parse(text);
}

/** يختبر المفتاح برسالة صغيرة. */
export async function aiCheck(key) {
  const out = await callGemini(
    key,
    'رجّع JSON بس.',
    'اكتب {"correct": true} لو الكلمة "hello" إنجليزي.',
    { type: 'OBJECT', properties: { correct: { type: 'BOOLEAN' } }, required: ['correct'] }
  );
  return { ok: !!out };
}

/** تقسيم النص بالذكاء الاصطناعي. بيرجع null لو فشل. */
export async function aiSplit(rawText, key, langName) {
  const chunk = String(rawText || '').slice(0, 4000);
  if (!chunk.trim()) return null;
  const sys = SPLIT_SYSTEM.replace(/إنجليزي/g, langName || 'إنجليزي');
  const out = await callGemini(key, sys, chunk, SPLIT_SCHEMA);
  if (!Array.isArray(out)) return null;
  return out
    .filter((o) => o && o.text)
    .map((o) => ({
      type: ['word', 'rule', 'sentence'].includes(o.type) ? o.type : 'sentence',
      text: String(o.text).trim(),
      meaning: String(o.meaning || '').trim(),
      example: String(o.example || '').trim(),
      confidence: 0.95,
      reason: 'ذكاء اصطناعي',
      source: 'ai'
    }))
    .slice(0, 60);
}

/** تصحيح متسامح لإجابة مكتوبة. بيرجع {correct, note} */
export async function aiGrade({ question, expected, given }, key, langName) {
  const userText = `السؤال/المطلوب: ${question}\nالإجابة الصح: ${expected}\nإجابة الطالب: ${given}`;
  const sys = GRADE_SYSTEM.replace(/إنجليزي/g, langName || 'إنجليزي');
  const out = await callGemini(key, sys, userText, GRADE_SCHEMA);
  return { correct: !!out.correct, note: String(out.note || '') };
}

/** معنى عربي قصير لكلمة أو تعبير بأي لغة. بيرجع نص أو ''. */
const GLOSS_SCHEMA = {
  type: 'OBJECT',
  properties: { meaning: { type: 'STRING' } },
  required: ['meaning']
};

export async function aiGloss(text, langName, key) {
  const system = `أنت مدرّس لغة بيراجع مع طالب مصري. بتاخد كلمة أو تعبير بـ${langName || 'إنجليزي'} وترجّعه معنى قصير بالمصري في سطر واحد، من غير شرح طويل ومن غير نقاط. رجّع JSON فيه meaning بس.`;
  const out = await callGemini(key, system, String(text || '').slice(0, 200), GLOSS_SCHEMA);
  return String((out && out.meaning) || '').trim();
}
