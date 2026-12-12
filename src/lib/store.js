// Tiny persisted store (no state library needed).
// Light data lives in localStorage; each slice is a separate key so a
// corrupted value never wipes the rest.
import { useEffect, useState } from 'preact/hooks';
import { apiEnabled } from './api.js';

const PREFIX = 'sf:';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full / private mode: keep working in memory */
  }
}

const defaults = {
  prefs: { theme: 'system', showFa: true, avatar: 'arch', voice: 'layla' }, // voice: device-only (not synced)
  // last opened lesson: { l, h, s (section index), at (timestamp) }
  // steps: { 'l-h': { words: true, dialogue: true, dictation: true } } — lesson steps reached (the quiz lives in `quiz`).
  progress: { last: null, done: {}, visited: {}, steps: {} },
  saved: { ids: {} },
  // Recently opened words, newest first (src/lib/recent.js); synced to the account.
  recent: { ids: [] },
  // Leitner: { [itemId]: { b: box 1..5, d: dueTimestamp, r: reviews } }
  srs: { cards: {} },
  activity: { days: {} }, // { 'YYYY-MM-DD': reviewsCount }
  // Score: running total + one-time awards already given (so a lesson can't be farmed).
  score: { total: 0, awarded: {} },
  // Lesson quizzes: best score (0–100) per lesson "l-h".
  quiz: { best: {} },
  // First-run intro (src/pages/Welcome.jsx): shown once, before the first sign-in.
  onboarding: { seen: false },
  // Who is signed in — a cache of the server session (src/lib/auth.js), not the source of truth.
  account: { phone: null, at: null, subscription: false },
  // Profile fields from the server (D-36 … D-40); empty when signed out. See src/lib/me.js.
  profile: { first_name: null, last_name: null, photo_url: null, province: null, city: null, birth_year: null, age: null },
};

const state = {};
const listeners = new Set();
let hadScore = true;
try {
  hadScore = localStorage.getItem(PREFIX + 'score') !== null;
} catch {}
for (const k of Object.keys(defaults)) state[k] = read(k, defaults[k]);

export function getState() {
  return state;
}

export function update(key, fn) {
  state[key] = { ...state[key], ...fn(state[key]) };
  write(key, state[key]);
  listeners.forEach((l) => l(key));
}

export function useStore(key) {
  const [, force] = useState(0);
  useEffect(() => {
    const l = (k) => k === key && force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, [key]);
  return state[key];
}

export function resetAll() {
  for (const k of Object.keys(defaults)) {
    state[k] = defaults[k];
    write(k, state[k]);
    listeners.forEach((l) => l(k));
  }
}

/* ───────────── Personal data lock (D-10) ───────────── */
// With a backend, personal features need a login. A guest's old local data is kept on the device
// (ARCHITECTURE §16) but reads as empty until they sign in. Without a backend nothing is locked.

const EMPTY = Object.freeze({});
export const personalLocked = () => apiEnabled && !state.account.phone;

/** Leitner cards as the UI may show them: `{ [itemId]: { b, d, r } }`, empty while locked. */
export const cardsNow = () => (personalLocked() ? EMPTY : state.srs.cards);
export function useCards() {
  useStore('account');
  useStore('srs');
  return cardsNow();
}

/* ───────────── Domain helpers ───────────── */

export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function setLastLesson(l, h, s = 0) {
  update('progress', (p) => ({
    last: { l, h, s, at: Date.now() },
    visited: { ...p.visited, [`${l}-${h}`]: true },
  }));
}
export function toggleDone(l, h) {
  update('progress', (p) => {
    const done = { ...p.done };
    const k = `${l}-${h}`;
    if (done[k]) delete done[k];
    else done[k] = Date.now();
    return { done };
  });
}
/** Mark a lesson finished (idempotent). Returns the points earned this time (0 if already awarded). */
export function completeLesson(l, h) {
  const k = `${l}-${h}`;
  if (!state.progress.done[k]) update('progress', (p) => ({ done: { ...p.done, [k]: Date.now() } }));
  markActive();
  return addPoints(POINTS.lesson, `lesson:${k}`);
}
export function uncompleteLesson(l, h) {
  update('progress', (p) => {
    const done = { ...p.done };
    delete done[`${l}-${h}`];
    return { done };
  });
}

/** Record that a lesson step (words | dialogue | dictation) was reached. Idempotent. */
export function markStep(l, h, k) {
  const key = `${l}-${h}`;
  if (state.progress.steps?.[key]?.[k]) return;
  update('progress', (p) => ({ steps: { ...p.steps, [key]: { ...p.steps?.[key], [k]: true } } }));
}
/** Has the learner finished this lesson step? (quiz = passed; dialogue also counts a finished lesson) */
export function stepDone(l, h, k) {
  const key = `${l}-${h}`;
  if (k === 'quiz') return (state.quiz.best[key] ?? -1) >= QUIZ_PASS;
  if (k === 'dialogue' && state.progress.done[key]) return true;
  return !!state.progress.steps?.[key]?.[k];
}

/* My Words (favourites): see src/lib/mywords.js (login lock + server sync). */

/* Leitner intervals in days for boxes 1..5 */
const INTERVALS = [0, 1, 3, 7, 16];
const DAY = 86400000;

/** A card counts as "learned" once it reaches this box. */
export const LEARNED_BOX = 3;

/** Returns { learned: true } the first time a card reaches the "learned" box (and awards points). */
export function gradeCard(id, grade) {
  // grade: 'know' | 'review' | 'hard'
  const prev = state.srs.cards[id] || { b: 0, r: 0 };
  let b = prev.b;
  if (grade === 'know') b = Math.min(5, b + 1);
  else if (grade === 'review') b = Math.max(1, b);
  else b = 1;
  const wait = grade === 'hard' ? 10 * 60000 : INTERVALS[b - 1] * DAY || 10 * 60000;
  update('srs', (s) => ({ cards: { ...s.cards, [id]: { b, d: Date.now() + wait, r: prev.r + 1 } } }));
  update('activity', (a) => {
    const t = today();
    return { days: { ...a.days, [t]: (a.days[t] || 0) + 1 } };
  });
  const learned = prev.b < LEARNED_BOX && b >= LEARNED_BOX ? addPoints(POINTS.word, `word:${id}`) > 0 : false;
  return { learned };
}

/* ───────────── Leitner membership ───────────── */

export const inLeitner = (id) => !!cardsNow()[id];

/** Put words into the Leitner box: they become due for review right away. Returns how many were new. */
export function addToLeitner(ids) {
  const list = (Array.isArray(ids) ? ids : [ids]).filter((id) => !state.srs.cards[id]);
  if (!list.length) return 0;
  const now = Date.now();
  update('srs', (s) => {
    const cards = { ...s.cards };
    for (const id of list) cards[id] = { b: 1, d: now, r: 0 };
    return { cards };
  });
  return list.length;
}
export function removeFromLeitner(id) {
  update('srs', (s) => {
    const cards = { ...s.cards };
    delete cards[id];
    return { cards };
  });
}

/** Earliest future due time (for "next review" hints), or null. */
export function nextDueAt(now = Date.now()) {
  let min = null;
  for (const c of Object.values(cardsNow())) if (c.d > now && (min === null || c.d < min)) min = c.d;
  return min;
}

export const learnedCount = () => Object.values(cardsNow()).filter((c) => c.b >= LEARNED_BOX).length;

export function dueIds(now = Date.now()) {
  return Object.entries(cardsNow())
    .filter(([, c]) => c.d <= now)
    .map(([id]) => id);
}

/** Consecutive days (ending today or yesterday) with at least one review or lesson visit. */
export function streak() {
  if (personalLocked()) return 0;
  const days = state.activity.days;
  let n = 0;
  const d = new Date();
  if (!days[today(d)]) d.setDate(d.getDate() - 1);
  while (days[today(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function markActive() {
  update('activity', (a) => {
    const t = today();
    return { days: { ...a.days, [t]: a.days[t] || 0 } };
  });
}

/* ───────────── Score & growth stage ───────────── */
// Deliberately simple: a handful of activities give points; no multipliers, coins or leaderboards.

export const POINTS = { lesson: 10, review: 5, practice: 10, word: 5, quiz: 10 };

/** Lesson quiz pass mark (D-31). */
export const QUIZ_PASS = 70;

/** Save a quiz result. Returns the points earned (only on the first pass of that lesson). */
export function recordQuiz(l, h, pct) {
  const k = `${l}-${h}`;
  if (pct > (state.quiz.best[k] ?? -1)) update('quiz', (q) => ({ best: { ...q.best, [k]: pct } }));
  markActive();
  return pct >= QUIZ_PASS ? addPoints(POINTS.quiz, `quiz:${k}`) : 0;
}

/** Add points. With an `onceKey`, the award is given only the first time. Returns points actually added. */
export function addPoints(n, onceKey) {
  if (onceKey && state.score.awarded[onceKey]) return 0;
  update('score', (s) => ({
    total: s.total + n,
    awarded: onceKey ? { ...s.awarded, [onceKey]: Date.now() } : s.awarded,
  }));
  return n;
}

/**
 * Growth stages — the *learner's* growth, named «مرحله» so it never gets confused
 * with the course's «سطح ۱/۲/۳» (مبتدی/متوسط/پیشرفته).
 */
export const STAGES = [
  { min: 0, name: 'تازه‌کار' },
  { min: 50, name: 'در مسیر' },
  { min: 150, name: 'هم‌صحبت' },
  { min: 300, name: 'آشنا با لهجه' },
  { min: 500, name: 'روان' },
  { min: 800, name: 'شامی‌دان' },
];
export function stageOf(total) {
  let i = 0;
  while (i + 1 < STAGES.length && total >= STAGES[i + 1].min) i++;
  const next = STAGES[i + 1];
  return {
    n: i + 1,
    name: STAGES[i].name,
    next: next ? { n: i + 2, name: next.name, need: next.min - total, span: next.min - STAGES[i].min, into: total - STAGES[i].min } : null,
  };
}

/** Course progress: finished lessons out of all lessons (30). */
export function courseProgress(totalLessons) {
  const done = Object.keys(state.progress.done).length;
  return { done, total: totalLessons, pct: totalLessons ? Math.round((done / totalLessons) * 100) : 0 };
}

/* ───────────── Account (UI only) ───────────── */

// Existing learners shouldn't start from zero: seed the score once from what they already did.
if (!hadScore) {
  const awarded = {};
  let total = 0;
  for (const k of Object.keys(state.progress.done)) {
    awarded[`lesson:${k}`] = 1;
    total += POINTS.lesson;
  }
  for (const [id, c] of Object.entries(state.srs.cards))
    if (c.b >= LEARNED_BOX) {
      awarded[`word:${id}`] = 1;
      total += POINTS.word;
    }
  state.score = { total, awarded };
  write('score', state.score);
}
