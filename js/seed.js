// seed.js — مجموعة البداية + مجموعة صور للعبة الصور
export const SEED_ITEMS = [
  // ---------- كلمات ----------
  { type: 'word', text: 'negotiate', meaning: 'يتفاوض', example: 'We need to negotiate the price.' },
  { type: 'word', text: 'improve', meaning: 'يحسّن', example: 'I want to improve my English.' },
  { type: 'word', text: 'decide', meaning: 'يقرر', example: 'We decided to start today.' },
  { type: 'word', text: 'expensive', meaning: 'غالي', example: 'This phone is too expensive.' },
  { type: 'word', text: 'cheap', meaning: 'رخيص', example: 'I found a cheap ticket.' },
  { type: 'word', text: 'audience', meaning: 'الجمهور', example: 'The audience liked the video.' },
  { type: 'word', text: 'reach', meaning: 'الوصول: عدد الناس اللي شافت الإعلان', example: 'Our reach increased this week.' },
  { type: 'word', text: 'engagement', meaning: 'التفاعل: لايكات وتعليقات ومشاركات', example: 'Engagement is high on this post.' },
  { type: 'word', text: 'brand', meaning: 'العلامة التجارية', example: 'The brand is famous in Egypt.' },
  { type: 'word', text: 'budget', meaning: 'الميزانية', example: 'We have a small budget.' },
  { type: 'word', text: 'customer', meaning: 'العميل', example: 'The customer asked for a discount.' },
  { type: 'word', text: 'profit', meaning: 'الربح', example: 'The shop made a good profit.' },
  { type: 'word', text: 'deliver', meaning: 'يوصّل', example: 'We deliver every day.' },
  { type: 'word', text: 'schedule', meaning: 'جدول المواعيد', example: 'My schedule is full tomorrow.' },
  { type: 'word', text: 'deadline', meaning: 'آخر ميعاد', example: 'The deadline is on Sunday.' },
  { type: 'word', text: 'confident', meaning: 'واثق', example: 'I feel confident when I speak.' },
  { type: 'word', text: 'practice', meaning: 'يتمرّن / تدريب', example: 'Practice English every day.' },
  { type: 'word', text: 'review', meaning: 'يراجع', example: 'I review my words before bed.' },
  { type: 'word', text: 'mistake', meaning: 'غلطة', example: 'Everyone makes mistakes.' },
  { type: 'word', text: 'useful', meaning: 'مفيد', example: 'This app is very useful.' },
  { type: 'word', text: 'although', meaning: 'رغم إن', example: 'Although it was late, I studied.' },
  { type: 'word', text: 'instead', meaning: 'بدلًا من كده', example: 'I drank tea instead.' },
  { type: 'word', text: 'borrow', meaning: 'يستلف', example: 'Can I borrow your pen?' },
  { type: 'word', text: 'lend', meaning: 'يسلّف', example: 'He lent me his car.' },
  { type: 'word', text: 'achieve', meaning: 'يحقق', example: 'You can achieve your goal.' },
  { type: 'word', text: 'skill', meaning: 'مهارة', example: 'Typing is a useful skill.' },
  { type: 'word', text: 'afford', meaning: 'يقدر على تكلفة حاجة', example: "I can't afford a new laptop." },
  { type: 'word', text: 'remind', meaning: 'يفكّر حد بحاجة', example: 'Remind me to call him.' },
  { type: 'word', text: 'expect', meaning: 'يتوقع', example: 'I expect good results.' },
  { type: 'word', text: 'available', meaning: 'متاح', example: 'Is this size available?' },

  // ---------- قواعد ----------
  {
    type: 'rule',
    text: 'Present Perfect = have/has + past participle',
    meaning: 'لحاجة بدأت في الماضي وليها علاقة بالحاضر',
    example: 'I have lived here for five years.'
  },
  {
    type: 'rule',
    text: 'Past Simple = verb + ed (أو التصريف التاني)',
    meaning: 'حاجة خلصت في وقت معروف في الماضي',
    example: 'I watched a movie yesterday.'
  },
  {
    type: 'rule',
    text: 'a / an + noun مفرد',
    meaning: 'a قبل الحرف الساكن، an قبل حرف متحرك (a, e, i, o, u)',
    example: 'I ate an apple and a banana.'
  },
  {
    type: 'rule',
    text: 'if + present simple, will + verb',
    meaning: 'الشرط الأول: حاجة ممكن تحصل في المستقبل',
    example: 'If you study, you will pass.'
  },
  {
    type: 'rule',
    text: 'used to + base verb',
    meaning: 'حاجة كنت بتعملها زمان وبطّلت',
    example: 'I used to play football.'
  },
  {
    type: 'rule',
    text: 'comparative: adjective + er + than',
    meaning: 'المقارنة بين حاجتين',
    example: 'Cairo is bigger than Alexandria.'
  },

  // ---------- جمل ----------
  { type: 'sentence', text: 'I have been learning English for three months.', meaning: '' },
  { type: 'sentence', text: "She doesn't like coffee in the morning.", meaning: '' },
  { type: 'sentence', text: 'We are going to visit my family next Friday.', meaning: '' },
  { type: 'sentence', text: 'Could you send me the file, please?', meaning: '' },
  { type: 'sentence', text: 'He was working when I called him.', meaning: '' },
  { type: 'sentence', text: 'If I had more time, I would practice every day.', meaning: '' }
];

// مجموعة الصور: كلمة إنجليزي + إيموجي (مجاني بالكامل، مفيش أي خدمة)
export const EMOJI_DECK = [
  ['apple', '🍎', 'تفاحة'], ['banana', '🍌', 'موزة'], ['bread', '🍞', 'عيش'], ['milk', '🥛', 'لبن'],
  ['egg', '🥚', 'بيضة'], ['fish', '🐟', 'سمكة'], ['coffee', '☕', 'قهوة'], ['water', '💧', 'مية'],
  ['book', '📚', 'كتاب'], ['pencil', '✏️', 'قلم'], ['scissors', '✂️', 'مقص'], ['letter', '✉️', 'جواب'],
  ['phone', '📱', 'موبايل'], ['camera', '📷', 'كاميرا'], ['clock', '🕐', 'ساعة'], ['key', '🔑', 'مفتاح'],
  ['car', '🚗', 'عربية'], ['bus', '🚌', 'أتوبيس'], ['train', '🚆', 'قطر'], ['plane', '✈️', 'طيارة'],
  ['bicycle', '🚲', 'عجلة'], ['house', '🏠', 'بيت'], ['door', '🚪', 'باب'], ['bed', '🛏️', 'سرير'],
  ['chair', '🪑', 'كرسي'], ['bag', '🎒', 'شنطة'], ['shoes', '👟', 'جزمة'], ['shirt', '👕', 'قميص'],
  ['umbrella', '☂️', 'شمسية'], ['hat', '🎩', 'قبعة'], ['cat', '🐱', 'قطة'], ['dog', '🐶', 'كلب'],
  ['bird', '🐦', 'طير'], ['tree', '🌳', 'شجرة'], ['flower', '🌸', 'وردة'], ['sun', '☀️', 'شمس'],
  ['moon', '🌙', 'قمر'], ['star', '⭐', 'نجمة'], ['rain', '🌧️', 'مطر'], ['snow', '❄️', 'تلج'],
  ['fire', '🔥', 'نار'], ['mountain', '⛰️', 'جبل'], ['map', '🗺️', 'خريطة'], ['money', '💰', 'فلوس'],
  ['heart', '❤️', 'قلب'], ['doctor', '🩺', 'دكتور'], ['teacher', '🧑‍🏫', 'مدرس'], ['toothbrush', '🪥', 'فرشاة سنان']
];
