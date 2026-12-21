// grammar-sentences.js — قواعد وجمل مصنفة بالمواقف والقاعدة، والمستوى داخلي فقط
// (مش بيظهر للمستخدم). التركيب آمن مرة واحدة لكل إصدار: يضيف الناقص بس.
export const GRAMMAR_SENTENCES_VERSION = 5;

const r = (text, meaning, example, grammar, level = 'A1') =>
  ({ type: 'rule', text, meaning, example, topic: 'قواعد', grammar, situation: '', level });
const s = (text, meaning, situation, grammar, level = 'A1') =>
  ({ type: 'sentence', text, meaning, example: '', topic: situation, situation, grammar, level });

export const GRAMMAR_RULES = [
  r('Verb to be: am / is / are',
    'فعل «يكون»: I am، وhe/she/it is، وwe/you/they are. بييجي قبل الصفة أو المهنة أو المكان. غلطة شائعة: نسيانه خالص زي «The market next to the school» والصح «The market is next to the school».',
    'I am a lawyer. / She is usually busy. / They are at home.', 'be'),
  r('Present simple + usually',
    'للعادات والحقائق: الفعل في صورته الأساسية، ومع he/she/it نزود s. كلمة usually بتيجي قبل الفعل الأساسي، وبعد فعل be. غلطة شائعة: «She usually is busy» والصح «She is usually busy».',
    'I usually wake up at 5. / He usually goes to work early. / I don\'t usually work on Friday.', 'present-simple'),
  r('There is / There are',
    'للقول إن حاجة موجودة: there is للمفرد، وthere are للجمع. غلطة شائعة: «There are one bedroom» والصح «There is one bedroom».',
    'There is one kitchen. / There are two children in the living room.', 'there-is-are'),
  r('His / Her',
    'الضمير بيتبع صاحب الحاجة مش الحاجة نفسها: his للراجل (زوجته = his wife)، وher للست (زوجها = her husband).',
    'She is his wife. / He is her husband. / She is my sister.', 'his-her'),
  r('Can / Can\'t',
    'للقدرة أو الطلب بأدب: can + فعل من غير to ومن غير s. النفي can\'t. غلطة شائعة: «I can to swim» والصح «I can swim».',
    'I can speak English a little. / Can I borrow your book? / He can\'t come today.', 'can'),
  r('Can + base verb / is playing (application)',
    'بعد can الفعل بييجي في صورته الأساسية من غير ing ومن غير s: He can play football، مش He can playing. ولو عايز تقول بيلعب دلوقتي لازم is قبل playing: He is playing now، و«he playing» لوحدها غلط. ومع he/she/it الفعل العادي بياخد s: He still needs time، مش need.',
    'He can play football very well. / He is playing now. / Malik can\'t walk yet. / He still needs time to learn to walk.', 'can'),
  r('Would like',
    'طلب بأدب بدل want المباشرة: would like + اسم أو to + فعل. في الكلام بتتختصر I\'d like.',
    'I would like some tea, please. / Would you like coffee?', 'would-like'),
  r('Some / Any',
    'some في الجمل المثبتة والعروض، وany في الأسئلة والنفي غالبًا. غلطة شائعة: «I don\'t have some money» والصح «I don\'t have any money».',
    'I want some water. / Do you have any bread? / There isn\'t any milk.', 'some-any'),
  r('Many / Much + some (countable & uncountable)',
    'many مع اللي بيتعد واحدة واحدة (many eggs / many apples)، وmuch مع اللي ما بيتعدش (much milk / much rice). وsome بتيجي مع اللي ما بيتعدش بمعنى شوية: some bread, some cheese. سؤال السعر: How much does it cost? ومع it الفعل بياخد s: It costs 30 pounds مش It cost.',
    'How many eggs do you want? / How much milk do you want? / I would like some bread. / It costs 30 pounds.', 'many-much'),
  r('At + time / On + day',
    'بنقول at قبل الساعة: at 5 o\'clock, at half past nine. وبنقول on قبل اليوم: on Friday, on Saturday، واليوم دايمًا بحرف كبير. ومع he/she/it الفعل بياخد s: He wakes up, Work starts, It costs. وغلطة شائعة: «I be free» والصح «I am free» لأن مع I بنقول am.',
    'I wake up at 5 o\'clock. / Work starts at half past nine. / I am free from work on Friday. / He wakes up at 5 o\'clock every day.', 'at-on-time'),
  r('Past simple + was / were',
    'لأحداث خلصت في الماضي: الفعل المنتظم آخره ed، وفيه أفعال شاذة زي lent وwent. فعل be في الماضي: was للمفرد وwere للجمع. غلطة شائعة: «I born» والصح «I was born».',
    'I studied law. / I was born in Egypt. / They were at home yesterday.', 'past-simple'),
  r('Going to (future plans)',
    'لخطط المستقبل: am/is/are + going to + فعل. غلطة شائعة: نسيان فعل be زي «I going to travel».',
    'I am going to study tonight. / We are going to the beach on Saturday.', 'going-to'),
  r('Present continuous',
    'لحاجة بتحصل دلوقتي: am/is/are + فعل آخره ing. غلطة شائعة: «I am study now» والصح «I am studying now».',
    'I am studying English now. / She is cooking in the kitchen.', 'present-continuous'),
  r('Comparatives (basic)',
    'للمقارنة بين اتنين: صفة قصيرة + er + than، وصفة طويلة more + صفة + than. غلطة شائعة: «more bigger» والصح «bigger».',
    'Alexandria is smaller than Cairo. / This bag is cheaper than that one.', 'comparatives'),
  r('Question formation',
    'السؤال بيبدأ بكلمة سؤال أو فعل مساعد: What/Where/When/How + do/does/is/are + فاعل + فعل. مع does الفعل يرجع لأصله من غير s.',
    'Where do you live? / What time is it? / Does he work on Friday?', 'questions'),
  // مجموعة A2 صغيرة — مخفية لحد ما مستوى الخطة يتغير
  r('Present perfect (have + past participle)',
    'لتجربة أو حدث له أثر دلوقتي من غير وقت محدد: have/has + التصريف التالت. مع for للمدة وsince لنقطة البداية.',
    'I have worked as a lawyer for six years. / Have you ever been to Cairo?', 'present-perfect', 'A2'),
  r('First conditional (if + present, will)',
    'لاحتمال حقيقي في المستقبل: If + مضارع بسيط، وبعدين will + فعل.',
    'If it rains, we will stay at home.', 'first-conditional', 'A2'),
  r('Must / Have to',
    'للإلزام: must من جواك، وhave to من ظروف خارجية. النفي don\'t have to يعني مش لازم، غير mustn\'t يعني ممنوع.',
    'I have to go to work early. / You mustn\'t smoke here.', 'must-have-to', 'A2'),
  r('Relative clauses (who / which / that)',
    'لربط جملتين ووصف اسم: who للناس، وwhich/that للحاجات.',
    'The man who lives next door is a teacher.', 'relative-clauses', 'A2'),
];

export const SITUATION_SENTENCES = [
  // تحيات وتعارف
  s('Hello, how are you?','أهلًا، عامل إيه؟','تحيات وتعارف','be'),
  s('I am fine, thank you.','أنا كويس، شكرًا.','تحيات وتعارف','be'),
  s('My name is Mohamed.','اسمي محمد.','تحيات وتعارف','be'),
  s('Nice to meet you.','سعيد إني قابلتك.','تحيات وتعارف','be'),
  s('Where are you from?','انت منين؟','تحيات وتعارف','questions'),
  s('I am from Alexandria, Egypt.','أنا من إسكندرية، مصر.','تحيات وتعارف','be'),
  s('See you tomorrow.','أشوفك بكرة.','تحيات وتعارف','going-to'),
  s('Have a nice day!','يومك سعيد!','تحيات وتعارف','present-simple'),
  // عيلة وبيت
  s('I live with my wife and my son.','أنا عايش مع مراتي وابني.','عيلة وبيت','present-simple'),
  s('I take care of my son.','أنا بعتني بابني.','عيلة وبيت','present-simple'),
  s('My wife is in the kitchen.','مراتي في المطبخ.','عيلة وبيت','be'),
  s('There is one bedroom in my house.','في أوضة نوم واحدة في بيتي.','عيلة وبيت','there-is-are'),
  s('I often help my wife at home.','أنا غالبًا بساعد مراتي في البيت.','عيلة وبيت','present-simple'),
  s('She is his wife.','هي زوجته.','عيلة وبيت','his-her'),
  s('He is her husband.','هو زوجها.','عيلة وبيت','his-her'),
  s('I usually spend time with my family in the evening.','عادةً بقضي وقت مع عيلتي بالليل.','عيلة وبيت','present-simple'),
  // مدينة واتجاهات
  s('The sea is near my home.','البحر قريب من بيتي.','مدينة واتجاهات','be'),
  s('The market is far from my home.','السوق بعيد عن بيتي.','مدينة واتجاهات','be'),
  s('The pharmacy is next to the bakery.','الصيدلية جنب المخبز.','مدينة واتجاهات','be'),
  s('The mosque is in front of my home.','الجامع قدام بيتي.','مدينة واتجاهات','be'),
  s('The school is behind the market.','المدرسة ورا السوق.','مدينة واتجاهات','be'),
  s('Go straight, then turn right.','امشِ على طول وبعدين لف يمين.','مدينة واتجاهات','present-simple'),
  s('Is there a market near your home?','في سوق قريب من بيتك؟','مدينة واتجاهات','there-is-are'),
  s('There are two pharmacies near my home.','في صيدليتين قريب من بيتي.','مدينة واتجاهات','there-is-are'),
  // أكل وتسوق
  s('I would like some bread, please.','عايز عيش لو سمحت.','أكل وتسوق','would-like'),
  s('How much is this?','ده بكام؟','أكل وتسوق','questions'),
  s('Do you have any milk?','عندك لبن؟','أكل وتسوق','some-any'),
  s('I want a kilo of rice.','عايز كيلو رز.','أكل وتسوق','present-simple'),
  s('This bag is cheaper than that one.','الشنطة دي أرخص من دي.','أكل وتسوق','comparatives'),
  s('Can I pay by card?','ممكن أدفع بالكارت؟','أكل وتسوق','can'),
  s('I am hungry.','أنا جعان.','أكل وتسوق','be'),
  s('The food is delicious.','الأكل لذيذ.','أكل وتسوق','be'),
  // جمل حصة 4 (أكل وتسوق) 2026-12-19
  s('I would like to buy some bread, rice and cheese.','عايز أشتري شوية عيش ورز وجبنة.','أكل وتسوق','would-like'),
  s('How many eggs do you want?','عايز كام بيضة؟','أكل وتسوق','many-much'),
  s('How much milk do you want?','عايز لبن قد إيه؟','أكل وتسوق','many-much'),
  s('How much does one chicken cost?','الفرخة الواحدة بكام؟','أكل وتسوق','many-much'),
  s("That's too expensive, I need a cheaper one.",'ده غالي أوي، عايز واحد أرخص.','أكل وتسوق','comparatives'),
  s('It costs 30 pounds.','تمنه 30 جنيه.','أكل وتسوق','many-much'),
  s('He bought two fish.','هو اشترى سمكتين.','أكل وتسوق','past-simple'),
  s('He paid 50 pounds.','هو دفع 50 جنيه.','أكل وتسوق','past-simple'),
  // وقت ويوم
  s('I usually wake up at 5 a.m.','عادةً بصحى الساعة 5 الفجر.','وقت ويوم','present-simple'),
  s('What time is it?','الساعة كام؟','وقت ويوم','questions'),
  s('Today is Friday.','النهاردة الجمعة.','وقت ويوم','be'),
  s('I am going to study tonight.','أنا هذاكر الليلة.','وقت ويوم','going-to'),
  s('I studied English yesterday.','ذاكرت إنجليزي امبارح.','وقت ويوم','past-simple'),
  s('On vacation I sleep in until 12.','في الإجازة بنام لحد 12.','وقت ويوم','present-simple'),
  s('Take a break for ten minutes.','خد استراحة عشر دقايق.','وقت ويوم','present-simple'),
  s('I don\'t usually work on Friday.','عادةً مش بشتغل يوم الجمعة.','وقت ويوم','present-simple'),
  // حصة 5 (وقت وأرقام وأيام) 2026-12-19
  s('Today is Saturday.','النهاردة يوم السبت.','وقت ويوم','be'),
  s('Tomorrow will be Sunday.','بكرة هيكون يوم الأحد.','وقت ويوم','will'),
  s('I wake up at 5 o\'clock.','بصحى الساعة 5 بالظبط.','وقت ويوم','at-on-time'),
  s('Work starts at half past nine.','الشغل بيبدأ الساعة تسعة ونص.','وقت ويوم','at-on-time'),
  s('I am free from work on Friday.','أنا إجازة من الشغل يوم الجمعة.','وقت ويوم','at-on-time'),
  s('He wakes up at 5 o\'clock every day.','هو بيصحى الساعة 5 بالظبط كل يوم.','وقت ويوم','at-on-time'),
  // جمل حصة 6 (قدرات can/can't) 2026-12-21
  s('I can\'t swim.','أنا ما بعرفش أعوم.','قدرات','can'),
  s('Yes, I can play football, but not very well.','أيوه، أقدر ألعب كرة، بس مش بإتقان أوي.','قدرات','can'),
  s('Malik can\'t walk yet.','مالك لسه ما يقدرش يمشي.','قدرات','can'),
  s('He still needs time to learn to walk.','هو لسه محتاج وقت عشان يتعلم يمشي.','قدرات','present-simple'),
  s('Can you speak German?','تقدر تتكلم ألماني؟','قدرات','can'),
  s('No, I can\'t speak German.','لأ، ما أقدرش أتكلم ألماني.','قدرات','can'),
  s('Sara can cook chicken and rice.','سارة تقدر تطبخ فراخ ورز.','قدرات','can'),
  // صحة
  s('I have a headache.','عندي صداع.','صحة','present-simple'),
  s('My son is sick.','ابني تعبان.','صحة','be'),
  s('I have an appointment with the doctor.','عندي موعد مع الدكتور.','صحة','present-simple'),
  s('Take your medicine.','خد دواك.','صحة','present-simple'),
  s('I am tired after work.','أنا تعبان بعد الشغل.','صحة','be'),
  s('The baby has a fever.','الطفل عنده سخونية.','صحة','present-simple'),
  s('Fruit is healthy.','الفاكهة صحية.','صحة','be'),
  s('My head hurts.','راسي بتوجعني.','صحة','present-simple'),
  // شغل وتليفون
  s('I am a lawyer.','أنا محامي.','شغل وتليفون','be'),
  s('I studied law at Alexandria University.','درست حقوق في جامعة إسكندرية.','شغل وتليفون','past-simple'),
  s('I am looking for a flexible job.','أنا بدوّر على شغل مرن.','شغل وتليفون','present-continuous'),
  s('Can you explain this, please?','ممكن تشرح ده لو سمحت؟','شغل وتليفون','can'),
  s('Sorry, I am busy now.','آسف، أنا مشغول دلوقتي.','شغل وتليفون','be'),
  s('Can I borrow your book?','ممكن أستلف كتابك؟','شغل وتليفون','can'),
  s('I agree with you.','أنا موافق معاك.','شغل وتليفون','present-simple'),
  s('Please call me tomorrow.','كلمني بكرة لو سمحت.','شغل وتليفون','present-simple'),
  // سفر ومواصلات
  s('I go to work by bus.','أنا بروح الشغل بالأتوبيس.','سفر ومواصلات','present-simple'),
  s('Where is the station?','المحطة فين؟','سفر ومواصلات','questions'),
  s('We are going to the beach on Saturday.','احنا رايحين الشاطئ يوم السبت.','سفر ومواصلات','going-to'),
  s('The bus is slow today.','الأتوبيس بطيء النهاردة.','سفر ومواصلات','be'),
  s('I can walk to the market.','أقدر أمشي للسوق.','سفر ومواصلات','can'),
  s('Alexandria is smaller than Cairo.','إسكندرية أصغر من القاهرة.','سفر ومواصلات','comparatives'),
  s('I was born in Egypt.','أنا اتولدت في مصر.','سفر ومواصلات','past-simple'),
  s('They were at home yesterday.','هم كانوا في البيت امبارح.','سفر ومواصلات','past-simple'),
  // A2 — مخفية لحد ما المستوى يتغير
  s('I have worked as a lawyer for six years.','أنا بشتغل محامي من ست سنين.','شغل وتليفون','present-perfect','A2'),
  s('Have you ever been to Cairo?','رحت القاهرة قبل كده؟','سفر ومواصلات','present-perfect','A2'),
  s('If it rains, we will stay at home.','لو مطرت هنقعد في البيت.','وقت ويوم','first-conditional','A2'),
  s('I have to go to work early tomorrow.','لازم أروح الشغل بدري بكرة.','شغل وتليفون','must-have-to','A2'),
  s('You mustn\'t smoke here.','ممنوع تدخن هنا.','أماكن عامة','must-have-to','A2'),
  s('The man who lives next door is a teacher.','الراجل اللي ساكن جنبنا مدرس.','عيلة وبيت','relative-clauses','A2'),
  s('I have just finished my work.','أنا لسه مخلص شغلي.','شغل وتليفون','present-perfect','A2'),
  s('If you study every day, you will improve fast.','لو ذاكرت كل يوم هتتحسن بسرعة.','دراسة','first-conditional','A2'),
  s('We don\'t have to hurry.','مش لازم نستعجل.','وقت ويوم','must-have-to','A2'),
  s('The book that I bought yesterday is interesting.','الكتاب اللي اشتريته امبارح ممتع.','دراسة','relative-clauses','A2'),
  s('She has lived in Alexandria since 2020.','هي عايشة في إسكندرية من 2020.','مدينة واتجاهات','present-perfect','A2'),
  s('If I have time, I will call you.','لو عندي وقت هكلمك.','شغل وتليفون','first-conditional','A2'),
];

const SETS = [
  { items: GRAMMAR_RULES, source: 'grammar-a1' },
  { items: SITUATION_SENTENCES, source: 'sentences-a1' },
];

// يضيف الناقص فقط (حسب النوع + النص) في مكتبة الإنجليزي، مرة واحدة لكل إصدار.
export async function installGrammarSentences(db, newItem) {
  const key = 'grammarSentencesVersion';
  // بنفحص الناقص كل مرة (الدمج بالنوع+النص بيمنع التكرار) عشان الترقية توصل للكل.
  const all = await db.allItems();
  const en = all.filter((it) => (it.lang || db.DEFAULT_LANG) === 'en');
  const have = new Set(en.map((it) => it.type + '|' + (it.text || '').trim().toLowerCase()));
  const now = Date.now();
  const fresh = [];
  for (const set of SETS) {
    for (const sItem of set.items) {
      const k = sItem.type + '|' + sItem.text.toLowerCase();
      if (have.has(k)) continue;
      have.add(k);
      fresh.push({ ...newItem({ ...sItem, lang: 'en', source: set.source }), createdAt: now - fresh.length });
    }
  }
  if (fresh.length) await db.putItems(fresh);
  await db.setMeta(key, GRAMMAR_SENTENCES_VERSION);
  return fresh.length;
}
