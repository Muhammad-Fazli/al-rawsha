/**
 * Reading & Listening is a bookshelf, independent of the lessons. Each book lists its chapter titles here
 * (so the shelf and the chapter grid need no extra download); a chapter's text, words and quiz load on demand
 * from content/books/<id>/chNN.json.
 */
const files = import.meta.glob('../../content/books/*/ch*.json');

export const BOOKS = [
  {
    id: 'ihkili',
    shelf: 'books',
    title: 'إحكيلي عن حالك',
    fa: 'از خودت بگو',
    blurb: 'سی پرسش ساده‌ی روزمره، و شش لبنانی که هر کدام با زبان خودشان جواب می‌دهند.',
    people: ['rana', 'jad', 'sahar', 'tarek', 'maya', 'abufadi'],
    cover: ['#0e7490', '#164e63'],
    chapters: [
      ['شو إسمك؟', 'اسمت چیه؟'],
      ['من وين إنت؟', 'اهل کجایی؟'],
      ['قدّيش عمرك؟', 'چند سالته؟'],
      ['وين خلقت؟', 'کجا به دنیا اومدی؟'],
      ['شو بتشتغل؟', 'چیکاره‌ای؟'],
      ['وين ساكن؟', 'کجا زندگی می‌کنی؟'],
      ['متجوّز؟', 'ازدواج کردی؟'],
      ['عندك إخوة؟', 'خواهر برادر داری؟'],
      ['بتحكي لغات أجنبية؟', 'زبان خارجی بلدی؟'],
      ['شو لونك المفضّل؟', 'رنگ موردعلاقه‌ت چیه؟'],
      ['بتلعب رياضة؟', 'ورزش می‌کنی؟'],
      ['شو أكلت عالغدا مبارح؟', 'دیروز ناهار چی خوردی؟'],
      ['أيمتى بتفيق عادةً؟', 'معمولاً کی بیدار می‌شی؟'],
      ['شو أكلتك المفضّلة؟', 'غذای موردعلاقه‌ت چیه؟'],
      ['مين ممثّلك المفضّل؟', 'بازیگر موردعلاقه‌ت کیه؟'],
      ['شو لابس اليوم؟', 'امروز چی پوشیدی؟'],
      ['قدّيش مرّة بالسنة بتمرض؟', 'سالی چند بار مریض می‌شی؟'],
      ['شو عملت اليوم الصبح؟', 'امروز صبح چیکار کردی؟'],
      ['أيّا فصل بتحبّ؟', 'کدوم فصل رو دوست داری؟'],
      ['بتحبّ تغنّي أو ترقص؟', 'دوست داری بخونی یا برقصی؟'],
      ['شو لون عيونك وشعرك؟', 'چشم و موهات چه رنگیه؟'],
      ['شو عيدك المفضّل؟', 'عید موردعلاقه‌ت چیه؟'],
      ['بتعرف تسوق؟', 'رانندگی بلدی؟'],
      ['وين بتتعرّف على رفقاتك؟', 'کجا با دوستات آشنا می‌شی؟'],
      ['في شي ما بتحبّ تاكلو؟', 'چیزی هست که دوست نداری بخوری؟'],
      ['من شو بتخاف؟', 'از چی می‌ترسی؟'],
      ['كيف حاسس حالك اليوم؟', 'امروز حالت چطوره؟'],
      ['شو رح تعمل بكرا؟', 'فردا می‌خوای چیکار کنی؟'],
      ['شو هوايتك؟', 'سرگرمی‌ت چیه؟'],
      ['كيف بتوصف شخصيّتك؟', 'شخصیتت رو چطور توصیف می‌کنی؟'],
    ],
  },
];

/** The shelves of Reading & Listening; a book sits on one shelf. Empty shelves show «به‌زودی». */
export const SHELVES = [
  { id: 'books', t: 'قفسه‌ی کتاب‌ها', s: 'کتاب‌های فصل‌به‌فصل با متن، واژه و آزمون' },
  { id: 'stories', t: 'داستان‌ها', s: 'داستان‌های کوتاه لبنانی' },
  { id: 'listen', t: 'گوش دادن', s: 'شنیدنی‌ها با متن و ترجمه' },
];

export const bookById = (id) => BOOKS.find((b) => b.id === id);

/** Loads one chapter (1-based); resolves to null if it is not written yet. */
export async function loadChapter(id, n) {
  const f = files[`../../content/books/${id}/ch${String(n).padStart(2, '0')}.json`];
  return f ? (await f()).default : null;
}

export const hasChapter = (id, n) => !!files[`../../content/books/${id}/ch${String(n).padStart(2, '0')}.json`];

// Finished chapters, kept on this device: { [bookId]: { [n]: score } }
const KEY = 'sf:books';
export function bookProgress(id) {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}')[id] || {};
  } catch {
    return {};
  }
}
export function saveChapterScore(id, n, score) {
  let all = {};
  try {
    all = JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {}
  all[id] = { ...(all[id] || {}), [n]: Math.max(score, all[id]?.[n] ?? 0) };
  localStorage.setItem(KEY, JSON.stringify(all));
}
