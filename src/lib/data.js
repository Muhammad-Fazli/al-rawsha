// Data access layer. Small metadata ships with the app shell; big datasets
// (items, lesson bodies) are code-split and loaded on demand, then precached
// by the service worker so they work offline.
import meta from '../data/meta.json';
import topics from '../data/topics.json';
import { apiEnabled, apiGet } from './api.js';
import { norm } from './text.js';
import { useEffect, useState } from 'preact/hooks';

export { meta };

export const lessonOf = (l, h) => meta.levels[l - 1]?.lessons[h - 1];
export const allLessons = meta.levels.flatMap((lv) => lv.lessons.map((ls) => ({ ...ls, l: lv.l })));

/** Vocabulary topics ({ slug, t, icon }), independent of the lessons: each word or verb names its topic (`tp`). */
export const TOPICS = topics.map((t) => ({ ...t }));
export const topicBySlug = (slug) => TOPICS.find((t) => t.slug === slug);

/** Words and verbs (expressions and sentences have their own section); items waiting for a later lesson (`to`) excluded. */
export const isVocab = (d) => (d.s === 'word' || d.s === 'verb') && !d.to;

/**
 * A word the Words section lists. A repeat of another word, or another form of a verb, names that word in `u`
 * (D-53): it stays in its lesson but is shown under its head word, not as an entry of its own.
 */
export const isHeadword = (d) => isVocab(d) && !d.u;

/** head word id → its other forms (repeats, conjugations), for showing under the head word. */
export function formsByHead(items) {
  const out = {};
  for (const d of items || []) if (isVocab(d) && d.u) (out[d.u] ||= []).push(d);
  return out;
}

/** Count of head words per key, e.g. countVocab(items, (d) => d.tp). `where` narrows what is counted (e.g. only learned words). */
export function countVocab(items, keyOf, where = () => true) {
  const out = {};
  for (const d of items || []) if (isHeadword(d) && where(d)) out[keyOf(d)] = (out[keyOf(d)] || 0) + 1;
  return out;
}

/** The section for words of a topic that name no sub-topic (each topic has `subs`: [{ slug, t }]). */
export const OTHER_SUB = { slug: '', t: 'سایر' };

/* ───────────── Lazy datasets ───────────── */

let itemsPromise;
let itemsCache;
export function loadItems() {
  if (!itemsPromise) {
    // Stage 1 of the backend migration: API first, bundled copy as the fallback (offline, API down).
    const bundled = () => import('../data/items.json').then((m) => m.default);
    const fromApi = () =>
      apiGet('/items').then((items) => {
        // The panel's values win: unsorted phrases fall under «سایر», untagged words are «اسم».
        for (const d of items) {
          if (d.s === 'idiom' || d.s === 'sentence') d.pc ||= 'other';
          else if (d.s === 'word') d.r ||= 'اسم';
        }
        return items;
      });
    itemsPromise = (apiEnabled ? fromApi().catch(bundled) : bundled()).then((items) => {
      for (const d of items) d.x = norm(d.a + ' ' + d.m + ' ' + d.e.join(' ') + ' ' + (d.pl || ''));
      itemsCache = items;
      return items;
    });
    itemsPromise.catch(() => (itemsPromise = undefined));
  }
  return itemsPromise;
}

const levelLoaders = {
  1: () => import('../data/lessons/l1.json'),
  2: () => import('../data/lessons/l2.json'),
  3: () => import('../data/lessons/l3.json'),
};
const levelPromises = {};
export function loadLevel(l) {
  if (!levelPromises[l]) {
    levelPromises[l] = levelLoaders[l]().then((m) => m.default);
    levelPromises[l].catch(() => delete levelPromises[l]);
  }
  return levelPromises[l];
}

/** API section → the bundle's section shape ({ k, t, g?, lines | html | ar+fa }). */
const SECTION_KEYS = { dialogue: 'd', grammar: 'g', passage: 'p' };
const toSec = ({ type, title, grammar_cat, body }) => ({
  k: SECTION_KEYS[type],
  t: title,
  ...(grammar_cat === null ? {} : { g: grammar_cat }),
  ...body,
});

/** One lesson's notes ({ key: 'l-h', secs }): from the API when available, else from the bundled level file. */
export function loadLesson(l, h) {
  const key = `${l}-${h}`;
  const bundled = () => loadLevel(l).then((lv) => ({ key, secs: lv[h - 1].secs }));
  if (!apiEnabled) return bundled();
  return apiGet(`/lessons/${key}/sections`)
    .then((secs) => ({ key, secs: secs.map(toSec) }))
    .catch(bundled);
}

/** React-style async hook with retry. state: 'loading' | 'ready' | 'error' */
export function useAsync(fn, deps) {
  const [s, set] = useState({ state: 'loading', data: undefined });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    set((p) => ({ state: 'loading', data: p.data }));
    fn().then(
      (data) => alive && set({ state: 'ready', data }),
      (error) => alive && set({ state: 'error', error }),
    );
    return () => (alive = false);
  }, [...deps, n]);
  return { ...s, retry: () => setN((x) => x + 1) };
}

export const useItems = () => {
  const r = useAsync(() => (itemsCache ? Promise.resolve(itemsCache) : loadItems()), []);
  return itemsCache && r.state === 'loading' ? { state: 'ready', data: itemsCache, retry: r.retry } : r;
};

export function searchItems(items, q, limit = Infinity) {
  const qq = norm(q);
  if (!qq) return [];
  const exact = [];
  const starts = [];
  const rest = [];
  for (const d of items) {
    if (!d.x.includes(qq)) continue;
    const head = norm(d.a);
    const mean = norm(d.m);
    if (head === qq || mean === qq) exact.push(d);
    else if (head.startsWith(qq) || mean.startsWith(qq)) starts.push(d);
    else rest.push(d);
  }
  const all = exact.concat(starts, rest);
  return limit === Infinity ? all : all.slice(0, limit);
}

/** Lesson sections whose title matches (for lesson / grammar search). */
export function searchSections(q) {
  const qq = norm(q);
  if (!qq) return [];
  const out = [];
  for (const lv of meta.levels)
    for (const ls of lv.lessons) {
      if (norm(ls.t).includes(qq)) out.push({ l: lv.l, h: ls.h, s: null, t: ls.t, k: 'lesson' });
      ls.secs.forEach((sec, si) => {
        if (norm(sec.t).includes(qq)) out.push({ l: lv.l, h: ls.h, s: si, t: sec.t, k: sec.k, lesson: ls.t });
      });
    }
  return out;
}

/** Deterministic "word of the day" from level-1/2 words that have an example. */
export function wordOfDay(items, date = new Date()) {
  const pool = items.filter((d) => d.s === 'word' && d.l <= 2 && d.e.length && d.a.length <= 14);
  const seed = Math.floor(date.getTime() / 86400000);
  return pool[(seed * 2654435761) % pool.length >>> 0] || pool[0];
}
