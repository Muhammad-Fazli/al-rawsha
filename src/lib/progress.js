// Lesson progress and the lesson quiz on the account (stage 6, API.md §3.6–§3.7).
// The screen changes at once with the same rules as before; for a signed-in learner the request goes
// through sf:outbox and the server's answer is final (points once per lesson, quiz graded on the server).
// Guests and builds without a backend keep everything on this device, as before.
import { apiEnabled } from './api.js';
import { newId } from './leitner.js';
import { pullState } from './me.js';
import { enqueue, flush, pendingOps, resultOf } from './outbox.js';
import { completeLesson, getState, markActive, recordQuiz, setLastLesson, uncompleteLesson } from './store.js';

const online = () => apiEnabled && !!getState().account.phone;
const keyOf = (l, h) => `${l}-${h}`;

/** The learner is on section `s` of lesson l-h. One queued op per lesson: only the latest section is sent. */
export function openLesson(l, h, s = 0) {
  setLastLesson(l, h, s);
  markActive();
  if (online()) {
    enqueue({ key: `open:${keyOf(l, h)}`, method: 'POST', path: `/me/lessons/${keyOf(l, h)}/open`, body: { section: s } });
  }
}

/** Finish a lesson. Resolves to the points earned (the server decides once signed in; 0 while still offline). */
export async function finishLesson(l, h) {
  const local = completeLesson(l, h);
  if (!online()) return local;
  const key = `complete:${keyOf(l, h)}`;
  enqueue({ key, method: 'POST', path: `/me/lessons/${keyOf(l, h)}/complete` });
  await flush();
  const res = resultOf(key);
  pullState().catch(() => {}); // the server's score and progress
  return res?.points ?? 0;
}

/** Mark a lesson unfinished again; points already earned stay (API.md §3.6). */
export function unfinishLesson(l, h) {
  uncompleteLesson(l, h);
  if (online()) enqueue({ key: `uncomplete:${keyOf(l, h)}`, method: 'DELETE', path: `/me/lessons/${keyOf(l, h)}/complete` });
}

/**
 * Send a finished quiz. `answers`: `[{ item, dir: 'ar_fa'|'fa_ar', choice }]`, `pct`: the score on screen.
 * Signed in, the server grades it and resolves to `{ points, score?, pending? }`; otherwise the local award.
 */
export async function submitQuiz(l, h, answers, pct) {
  const local = recordQuiz(l, h, pct);
  if (!online()) return { points: local };
  const event = newId();
  const key = `quiz:${event}`;
  enqueue({ key, method: 'POST', path: '/me/quizzes', body: { client_event_id: event, lesson: keyOf(l, h), answers } });
  await flush();
  const res = resultOf(key);
  if (!res) return { points: 0, pending: pendingOps().some((o) => o.key === key) };
  pullState().catch(() => {});
  return { points: res.points, score: res.score };
}
