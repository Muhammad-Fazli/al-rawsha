// Expressions and ready-made sentences, grouped by subject (item 12) — kept out of lessons and word lists.
// The id → category map lives in src/data/phrase-cats.json (first pass sorted by meaning; editable later from the admin panel).
import map from '../data/phrase-cats.json';

/** Categories in display order. `icon` is a 3D picture in public/icons/phrases/ (Microsoft Fluent Emoji, MIT). */
export const PHRASE_CATS = [
  { slug: 'greet', t: 'احوال‌پرسی و تعارف' },
  { slug: 'wish', t: 'دعا و آرزو' },
  { slug: 'food', t: 'خوراکی و مهمانی' },
  { slug: 'body', t: 'اعضای بدن' },
  { slug: 'health', t: 'پزشکی و سلامت' },
  { slug: 'animal', t: 'حیوانات' },
  { slug: 'feel', t: 'احساسات' },
  { slug: 'money', t: 'بازار و پول' },
  { slug: 'time', t: 'زمان و آب‌وهوا' },
  { slug: 'slang', t: 'عامیانه و شوخی' },
  { slug: 'other', t: 'سایر' },
].map((c) => ({ ...c, icon: `./icons/phrases/${c.slug}.png` }));

export const phraseCat = (slug) => PHRASE_CATS.find((c) => c.slug === slug);

/** Is this item an expression / sentence (shown in the phrases section rather than in word lists)? */
export const isPhrase = (d) => d.s === 'idiom' || d.s === 'sentence';

/** The category of an expression or sentence; anything unsorted falls under «سایر». */
export const catOf = (d) => map[d.id] || 'other';

/** Count per category, split into idioms and sentences. */
export function phraseCounts(items) {
  const out = Object.fromEntries(PHRASE_CATS.map((c) => [c.slug, { idiom: 0, sentence: 0 }]));
  for (const d of items) if (isPhrase(d)) out[catOf(d)][d.s]++;
  return out;
}
