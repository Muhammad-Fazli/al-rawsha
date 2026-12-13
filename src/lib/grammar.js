/**
 * The grammar course: a standalone, step-by-step course (independent of the 30 lessons).
 * The outline ships with the app shell (content/grammar/outline.json); each lesson loads on demand
 * from content/grammar/NN.json. Spec: content/grammar/SPEC.md.
 */
import { KEYS } from './keys.js';
import outline from '../../content/grammar/outline.json';

const files = import.meta.glob('../../content/grammar/[0-9][0-9].json');
const fileOf = (n) => files[`../../content/grammar/${String(n).padStart(2, '0')}.json`];

export const CHAPTERS = outline.chapters;
export const LESSONS = CHAPTERS.flatMap((c) => c.lessons.map((ls) => ({ ...ls, ch: c.n })));

export const grammarLesson = (n) => LESSONS.find((ls) => ls.n === n);
export const hasGrammarLesson = (n) => !!fileOf(n);

/** One lesson's body ({ n, t, goal, blocks, quiz }); null if it is not written yet. */
export async function loadGrammarLesson(n) {
  const f = fileOf(n);
  return f ? (await f()).default : null;
}

// Best quiz score per lesson, kept on this device: { [n]: { score, total } }
const KEY = KEYS.grammar;
export function grammarProgress() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}
export function saveGrammarScore(n, score, total) {
  const all = grammarProgress();
  if ((all[n]?.score ?? -1) >= score) return;
  all[n] = { score, total };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}
