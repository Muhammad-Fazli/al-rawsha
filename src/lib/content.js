// Start-up content from the admin panel (D-50): GET /catalog replaces the bundled copies of the course
// outline, topics, phrase and grammar groups, characters and books, so a publish in the panel shows on the
// next load. The lists are filled in place, so every module that imported them sees the panel's version.
// Offline, or with no API, the bundled copies stay.
import { meta, allLessons, TOPICS, topicOf } from './data.js';
import { PHRASE_CATS } from './phrases.js';
import { GRAMMAR_CATS, LEVELS } from './text.js';
import { CAST } from './cast.js';
import { BOOKS, SHELVES } from './books.js';
import { apiEnabled, apiGet } from './api.js';

const SECTION_KEYS = { dialogue: 'd', grammar: 'g', passage: 'p' };
const KINDS = ['word', 'idiom', 'sentence', 'verb'];
const WAIT_MS = 4000; // past this the app starts with the bundled copy and redraws when the panel's arrives

const refill = (list, items) => list.splice(0, list.length, ...items);

function applyCourse(levels, topics) {
  meta.levels = levels.map((lv) => ({
    l: lv.number,
    intro: lv.intro,
    lessons: [...lv.lessons]
      .sort((a, b) => a.number - b.number)
      .map((ls) => ({
        h: ls.number,
        t: ls.title,
        intro: ls.intro,
        counts: ls.counts,
        secs: ls.sections.map((s) => ({ k: SECTION_KEYS[s.type], t: s.title, ...(s.grammar_cat === null ? {} : { g: s.grammar_cat }) })),
      })),
  }));
  meta.counts = Object.fromEntries(KINDS.map((k) => [k, allOf(meta).reduce((a, ls) => a + ls.counts[k], 0)]));
  meta.total = KINDS.reduce((a, k) => a + meta.counts[k], 0);
  for (const lv of levels) if (LEVELS[lv.number]) LEVELS[lv.number].name = lv.title;
  refill(allLessons, meta.levels.flatMap((lv) => lv.lessons.map((ls) => ({ ...ls, l: lv.l }))));
  refill(TOPICS, topics.map((t) => topicOf({ slug: t.slug, t: t.title, icon: t.icon, L: t.lessons.map((k) => k.split('-').map(Number)) })));
}
const allOf = (m) => m.levels.flatMap((lv) => lv.lessons);

function applyGroups(phraseCats, grammarCats) {
  refill(PHRASE_CATS, phraseCats.map((c) => ({ slug: c.slug, t: c.title })));
  const names = [];
  for (const g of grammarCats) names[g.number] = g.title;
  refill(GRAMMAR_CATS, names);
}

function applyReading(characters, shelves, books) {
  for (const k of Object.keys(CAST)) delete CAST[k];
  for (const [slug, c] of Object.entries(characters)) {
    CAST[slug] = { name: c.name, ar: c.name_is_arabic, ...c.look, ...(c.photo ? { photo: c.photo, pos: c.photo_position } : {}) };
  }
  refill(SHELVES, shelves.map((s) => ({ id: s.slug, t: s.title, s: s.subtitle })));
  refill(BOOKS, books.map((b) => ({
    id: b.slug,
    shelf: b.shelf,
    title: b.title,
    fa: b.title_fa,
    blurb: b.blurb,
    people: b.people,
    cover: b.cover,
    chapters: b.chapters.map((c) => [c.title, c.title_fa]),
    written: b.chapters.map((c) => c.number),
  })));
}

/**
 * Resolves once the panel's content is in place, or after WAIT_MS with the bundled copy; never rejects.
 * If the panel's content arrives later, it is applied then and `onLate` redraws the app.
 */
export function initContent(onLate) {
  if (!apiEnabled) return Promise.resolve(false);
  let started = false;
  const load = apiGet('/catalog').then((d) => {
    applyCourse(d.levels, d.topics);
    applyGroups(d.phrase_categories, d.grammar_categories);
    applyReading(d.characters, d.shelves, d.books);
    if (started) onLate?.();
    return true;
  });
  load.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(() => resolve(false), WAIT_MS));
  return Promise.race([load, timeout])
    .catch(() => false)
    .finally(() => (started = true));
}
