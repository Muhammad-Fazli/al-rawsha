// Question builders for the lesson exercises (D-28 … D-31). Pure functions over the item list.
// A multiple-choice question: { item, ask, prompt, pLang, answer, options, oLang }.
import { norm } from './text.js';

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sample = (list, n) => shuffle(list).slice(0, n);

// A lesson teaches at most 15 words. A rewritten lesson (level 1, see content/) marks its own
// words with `c` (their order in the «واژه» step; short phrases included). Older lessons take
// their first words + verbs; the rest of a lesson's items stay in the dictionary (واژه‌نامه) only.
export const WORDS_PER_LESSON = 15;
export function lessonItems(items, l, h) {
  const mine = items.filter((d) => d.l === +l && d.h === +h);
  const core = mine.filter((d) => d.c).sort((a, b) => a.c - b.c);
  return (core.length ? core : mine.filter((d) => d.s === 'word' || d.s === 'verb')).slice(0, WORDS_PER_LESSON);
}
/** How many words the lesson's «واژه» step shows (from meta, before the items load). */
export const lessonWordCount = (ls) => (ls.core ? Math.min(WORDS_PER_LESSON, ls.core) : Math.min(WORDS_PER_LESSON, ls.counts.word + ls.counts.verb));

/** Three wrong answers for `field`: same kind from the lesson first, then the lesson, then the level. */
function options(target, field, pool, fallback) {
  const seen = new Set([norm(target[field])]);
  const wrong = [];
  for (const src of [pool.filter((d) => d.s === target.s), pool, fallback]) {
    for (const d of shuffle(src)) {
      if (wrong.length === 3) break;
      const k = norm(d[field]);
      if (!seen.has(k)) {
        seen.add(k);
        wrong.push(d[field]);
      }
    }
  }
  return shuffle([target[field], ...wrong]);
}

/** Lebanese → Persian or Persian → Lebanese. */
function meaningQuestion(d, pool, level, toPersian) {
  return toPersian
    ? { item: d, ask: 'معنی این عبارت چیست؟', prompt: d.a, pLang: 'ar', answer: d.m, options: options(d, 'm', pool, level), oLang: 'fa' }
    : { item: d, ask: 'معادل لبنانی‌اش کدام است؟', prompt: d.m, pLang: 'fa', answer: d.a, options: options(d, 'a', pool, level), oLang: 'ar' };
}

const setup = (items, l, h) => ({ pool: lessonItems(items, l, h), level: items.filter((d) => d.l === l) });

/** Reverse translation (D-28): Persian meaning → pick the Lebanese phrase. */
export function reverseQuestions(items, l, h, n = 10) {
  const { pool, level } = setup(items, l, h);
  return sample(pool, n).map((d) => meaningQuestion(d, pool, level, false));
}

/** The preposition patterns clean enough to quiz on (the rest of the dataset's notes are free-form). */
export const PREPS = ['مفعول مستقیم (بدون حرف جر)', 'ع (به/روی)', 'ب (با/در)', 'مع (با)', 'ل (برای/به)', 'من (از)', 'عن (از)'];

/** Verbs (D-29): verb ↔ meaning, and «which preposition?» for verbs that have a clean pattern. */
export function verbQuestions(items, l, h, n = 10) {
  const verbs = items.filter((d) => d.s === 'verb');
  const pool = lessonItems(verbs, l, h);
  return sample(pool, n).map((d) => {
    if (PREPS.includes(d.p) && Math.random() < 0.5) {
      return {
        item: d,
        ask: `«${d.m}» با کدام حرف اضافه می‌آید؟`,
        prompt: d.a,
        pLang: 'ar',
        answer: d.p,
        options: shuffle([d.p, ...sample(PREPS.filter((p) => p !== d.p), 3)]),
        oLang: 'fa',
      };
    }
    return meaningQuestion(d, pool, verbs, Math.random() < 0.5);
  });
}

/** Lesson quiz (D-31): up to 20 random questions, both directions. */
export function quizQuestions(items, l, h, n = 20) {
  const { pool, level } = setup(items, l, h);
  return sample(pool, n).map((d) => meaningQuestion(d, pool, level, Math.random() < 0.5));
}

/** Dictation (D-30): short items that can actually be played on this device. */
export function dictationItems(items, l, h, canPlay, n = 10) {
  return sample(
    lessonItems(items, l, h).filter((d) => d.s !== 'sentence' && d.a.length <= 24 && canPlay(d.a)),
    n,
  );
}

/** Typed answer check: no harakat, unified alef/hamza, ی/ى, ة/ه, no punctuation. */
const clean = (s) => norm(s).replace(/[؟?!.,،:؛"«»()\-]/g, '').replace(/\s+/g, ' ').trim();
export const sameText = (a, b) => clean(a) === clean(b);
