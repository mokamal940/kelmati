// mohamed-words.js — مجموعة كلمات محمد الـ96 (A1: حصص 1-3) + تركيب آمن مرة واحدة.
// التركيب لا يمسح مكتبة المستخدم: بيضيف الناقص بس، وبيتسجل في meta برقم إصدار.
export const MOHAMED_WORDS_VERSION = 2;

const w = (text, meaning, example) => ({ type: 'word', text, meaning, example, level: 'A1' });

export const MOHAMED_WORDS = [
  w('wake up','يستيقظ','I wake up at 5 a.m.'),
  w('improve','يحسّن / يطوّر','I want to improve my English.'),
  w('busy','مشغول','She is usually busy.'),
  w('explain','يشرح','Can you explain this?'),
  w('decide','يقرّر','We decided to start today.'),
  w('usually','عادةً','I usually wake up early.'),
  w('appointment','موعد رسمي','I have an appointment tomorrow.'),
  w('agree','يوافق','I agree with you.'),
  w('borrow','يستلف (ياخد)','Can I borrow your book?'),
  w('lend','يسلّف (يدي)','I lent my brother 200 pounds.'),
  w('opportunity','فرصة','I am looking for a job opportunity.'),
  w('offer','عرض','It is a good job offer.'),
  w('accept','يقبل','I accept the offer.'),
  w('date','تاريخ','What is the date today?'),
  w('breakfast','فطار','I have breakfast at home.'),
  w('lunch','غدا','We have lunch at 2.'),
  w('dinner','عشا','I have dinner with my family.'),
  w('early','بدري','I go to work early.'),
  w('then','بعدين / ثم','I pray, then I have breakfast.'),
  w('exactly','بالضبط','That is exactly right.'),
  w('pounds','جنيهات','It costs 100 pounds.'),
  w('around','حوالي','I wake up around 5 a.m.'),
  w('sit','يقعد / يجلس','I sit with my family.'),
  w('set','يضبط / يجهّز','Set the time, please.'),
  w('vacation','إجازة','I am on vacation.'),
  w('sleep in','ينام متأخر عن معاده','On vacation I sleep in until 12.'),
  w('go to sleep','يروح ينام','I go to sleep at night.'),
  w('games','ألعاب','I play some games in the evening.'),
  w('family','عيلة','I sit with my family.'),
  w('lawyer','محامي','I am a lawyer.'),
  w('law','قانون / حقوق','I studied law.'),
  w('flexible','مرن','I want a flexible job.'),
  w('personality','شخصية','It suits my personality.'),
  w('routine','روتين','I do not like routine.'),
  w('suits','يناسب','This job suits me.'),
  w('looking for','بيدوّر على','I am looking for a flexible job.'),
  w('value','يقدّر / يعتز بـ','I really value my faith.'),
  w('faith','إيمان / دين','My faith is important to me.'),
  w('enjoy','يستمتع بـ','I enjoy playing football.'),
  w('practicing','ممارسة','I enjoy practicing my religion.'),
  w('religion','دين','I learn about my religion.'),
  w('religious','ديني','I like religious matters.'),
  w('matters','أمور / مسائل','Religious matters are important.'),
  w('free time','وقت فراغ','In my free time I play football.'),
  w('watching','مشاهدة','I like watching football.'),
  w('born','مولود','I was born in Egypt.'),
  w('married','متزوج','I am married.'),
  w('son','ابن','I have a son.'),
  w('called','اسمه / يُدعى','I have a son called Malik.'),
  w('get ready','يستعد','I get ready before work.'),
  w('get tired','يتعب','I get tired after work.'),
  w('get married','يتجوز','They get married next year.'),
  w('take a break','ياخد استراحة','Take a break for ten minutes.'),
  w('spend time','يقضي وقت','I usually spend time with my family in the evening.'),
  w('waste time','يضيّع وقت','Do not waste time.'),
  w('save time','يوفّر وقت','This saves time.'),
  w('evening','المساء / بالليل','In the evening I sit with my family.'),
  w('wife','زوجة','My wife is in the kitchen.'),
  w('husband','زوج','Her husband is a lawyer.'),
  w('parents','الوالدين','My parents live in Alexandria.'),
  w('kitchen','مطبخ','There is one kitchen.'),
  w('bedroom','غرفة النوم','There is one bedroom.'),
  w('bathroom','حمام','The bathroom is small.'),
  w('brother','أخ','My brother lives near me.'),
  w('take care of','يعتني بـ','I take care of my son.'),
  w('child / children','طفل / أطفال','There are two children in the living room.'),
  w('sister','أخت','She is my sister.'),
  w('daughter','ابنة','Their daughter is young.'),
  w('living room','غرفة المعيشة','We sit in the living room.'),
  w('cook','يطبخ','My wife cooks in the kitchen.'),
  w('clean','ينضّف','I clean the house.'),
  w('wash','يغسل','I often wash the dishes.'),
  w('help','يساعد','I often help my wife at home.'),
  w('dishes','الأطباق','I wash the dishes.'),
  w('always','دايماً','I always pray Fajr.'),
  w('often','غالباً','I often help my wife.'),
  w('street','شارع','My street is quiet.'),
  w('bridge','كوبري','The bridge is long.'),
  w('beach','شاطئ','The beach is near my home.'),
  w('sea','بحر','The sea is near my home.'),
  w('hospital','مستشفى','The hospital is far from my home.'),
  w('market','سوق','The market is next to the school.'),
  w('school','مدرسة','The school is behind the market.'),
  w('near','قريب من','The sea is near my home.'),
  w('far from','بعيد عن','The market is far from my home.'),
  w('behind','ورا / خلف','The school is behind the market.'),
  w('on the left','على الشمال','The pharmacy is on the left.'),
  w('on the right','على اليمين','The bakery is on the right.'),
  w('next to','جنب / بجانب','The pharmacy is next to the bakery.'),
  w('in front of','قدام / أمام','The mosque is in front of my home.'),
  w('go straight','امشِ على طول','Go straight, then turn right.'),
  w('turn right','لف يمين','Go straight and then turn right.'),
  w('turn left','لف شمال','Go straight and then turn left.'),
  w('pharmacy','صيدلية','There are two pharmacies near my home.'),
  w('mosque','جامع / مسجد','The mosque is in front of my home.'),
  w('bakery','مخبز','The pharmacy is next to the bakery.'),
];

// يضيف الناقص فقط في مكتبة الإنجليزي، مرة واحدة لكل إصدار، من غير مسح أي حاجة.
export async function installMohamedWords(db, newItem) {
  const key = 'mohamedWordsVersion';
  const done = await db.getMeta(key, 0);
  if (done >= MOHAMED_WORDS_VERSION) return 0;
  const all = await db.allItems();
  const have = new Set(
    all.filter((it) => (it.lang || db.DEFAULT_LANG) === 'en')
       .map((it) => (it.text || '').trim().toLowerCase())
  );
  // تصنيف داخلي بالمستوى للنسخ القديمة (مش بيظهر في الواجهة)
  const mine = new Set(MOHAMED_WORDS.map((s) => s.text.toLowerCase()));
  const backfill = all.filter((it) => (it.lang || db.DEFAULT_LANG) === 'en' && !it.level && mine.has((it.text || '').trim().toLowerCase()));
  if (backfill.length) await db.putItems(backfill.map((it) => ({ ...it, level: 'A1' })));
  const now = Date.now();
  const fresh = MOHAMED_WORDS
    .filter((s) => !have.has(s.text.toLowerCase()))
    .map((s, i) => ({ ...newItem({ ...s, lang: 'en', source: 'mohamed-a1' }), createdAt: now - i }));
  if (fresh.length) await db.putItems(fresh);
  await db.setMeta(key, MOHAMED_WORDS_VERSION);
  return fresh.length;
}
