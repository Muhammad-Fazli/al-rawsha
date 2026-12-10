import categories from '../data/categories.json';
/** Lesson titles can be Lebanese (level 1): those get lang="ar" so they render in Tajrid. */
export const titleLang = (t) => (/[ً-ْةيك]/.test(t) && !/[یکگچپژ]/.test(t) ? 'ar' : undefined);
export const faNum = (n) => Number(n).toLocaleString('fa-IR');

/** Normalise Arabic/Persian text for tolerant search (same rules as the legacy app + a few more). */
export const norm = (s) =>
  String(s)
    .replace(/[ً-ْٰـ‌‏‎]/g, '') // harakat, tatweel, ZWNJ, marks
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ی')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();

export const KIND = {
  word: { label: 'واژه', plural: 'واژه‌ها' },
  idiom: { label: 'اصطلاح', plural: 'عبارت‌ها و اصطلاحات' },
  sentence: { label: 'جمله', plural: 'جمله‌ها' },
  verb: { label: 'فعل', plural: 'فعل‌ها' },
};

export const SEC_KIND = {
  d: { label: 'گفتگو' },
  g: { label: 'گرامر' },
  p: { label: 'متن' },
};

export const LEVELS = {
  1: { name: 'مبتدی', short: 'سطح ۱', tone: 'secondary' },
  2: { name: 'متوسط', short: 'سطح ۲', tone: 'accent' },
  3: { name: 'پیشرفته', short: 'سطح ۳', tone: 'brand' },
};

/** Grammar group names by grammar_cat number: bundled copy, replaced by the panel's list at start-up (lib/content.js). */
export const GRAMMAR_CATS = [...categories.grammarCats];

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'شب بخیر';
  if (h < 12) return 'صبح بخیر';
  if (h < 17) return 'روز بخیر';
  return 'عصر بخیر';
}

/** Lebanese greeting to pair with the Persian one — a small cultural touch. */
export function greetingAr(d = new Date()) {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'صباحو';
  return 'مساو';
}

/** Latin digits in a string → Persian digits (keeps zero-padding, unlike faNum). */
export const faDigits = (s) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

/** 09123456789 → «۰۹۱۲ ۳۴۵ ۶۷۸۹» (render inside dir="ltr" so the groups keep their order). */
export const formatPhone = (p) => faDigits(`${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}`);
