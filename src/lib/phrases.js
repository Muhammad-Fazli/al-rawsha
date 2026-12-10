// Expressions and ready-made sentences, grouped by subject (item 12) — kept out of lessons and word lists.
// Items from the API carry their group (`pc`, set in the admin panel); src/data/phrase-cats.json is the offline copy.
import map from '../data/phrase-cats.json';
import categories from '../data/categories.json';

/** Categories in display order: the bundled copy, replaced by the panel's list at start-up (lib/content.js). */
export const PHRASE_CATS = categories.phraseCats.map((c) => ({ ...c }));

export const phraseCat = (slug) => PHRASE_CATS.find((c) => c.slug === slug);

/** Is this item an expression / sentence (shown in the phrases section rather than in word lists)? */
export const isPhrase = (d) => d.s === 'idiom' || d.s === 'sentence';

/** The category of an expression or sentence; anything unsorted falls under «سایر». */
export const catOf = (d) => d.pc || map[d.id] || 'other';

/** Count per category, split into idioms and sentences. */
export function phraseCounts(items) {
  const out = Object.fromEntries(PHRASE_CATS.map((c) => [c.slug, { idiom: 0, sentence: 0 }]));
  for (const d of items) if (isPhrase(d)) out[catOf(d)][d.s]++;
  return out;
}
