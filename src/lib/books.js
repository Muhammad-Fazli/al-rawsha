/**
 * Reading & Listening is a bookshelf, independent of the lessons. Shelves and books (with chapter titles)
 * come from the panel at start-up (lib/content.js), content/books/shelf.json offline; a chapter's text, words
 * and quiz load on demand from the API, else content/books/<id>/chNN.json.
 */
import { KEYS } from './keys.js';
import shelf from '../../content/books/shelf.json';
import { apiEnabled, apiGet } from './api.js';

const files = import.meta.glob('../../content/books/*/ch*.json');

export const BOOKS = shelf.books.map((b) => ({ ...b }));

/** The shelves of Reading; a book sits on one shelf. Empty shelves show «به‌زودی». */
export const SHELVES = shelf.shelves.map((s) => ({ ...s }));

export const bookById = (id) => BOOKS.find((b) => b.id === id);

/** Loads one chapter (1-based); resolves to null if it is not written yet. */
export async function loadChapter(id, n) {
  const f = files[`../../content/books/${id}/ch${String(n).padStart(2, '0')}.json`];
  const bundled = async () => (f ? (await f()).default : null);
  return apiEnabled ? apiGet(`/books/${id}/chapters/${n}`).catch(bundled) : bundled();
}

/** Written chapters: from the panel (`written`, set at start-up) or, offline, the bundled files. */
export const hasChapter = (id, n) => bookById(id)?.written?.includes(n) ?? !!files[`../../content/books/${id}/ch${String(n).padStart(2, '0')}.json`];

// Finished chapters, kept on this device: { [bookId]: { [n]: score } }
const KEY = KEYS.books;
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
