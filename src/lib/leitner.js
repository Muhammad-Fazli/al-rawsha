// Leitner and study rounds on the account (stage 5, API.md §3.5). The card moves on screen at once
// with the same rule the server uses (D-22); the server's answer is the final word (pullState).
// Guests need a login, except flashcards in a free lesson step, which they play without saving (D-33).
// Without a backend everything stays local, as before.
import { toast } from '../components/Toast.jsx';
import { apiEnabled } from './api.js';
import { onIntent } from './intent.js';
import { pullState } from './me.js';
import { enqueue, flush, pendingOps, resultOf } from './outbox.js';
import { addPoints, addToLeitner, getState, gradeCard, POINTS, removeFromLeitner } from './store.js';
import { faNum } from './text.js';

const online = () => apiEnabled && !!getState().account.phone;

export const newId = () =>
  crypto.randomUUID?.() ||
  '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

/** Put words into Leitner (due now). Returns how many were new on this device. */
export function addCards(ids) {
  const list = (Array.isArray(ids) ? ids : [ids]).filter(Boolean);
  const n = addToLeitner(list);
  if (online() && list.length) {
    // One op per batch; ops with different keys keep their order, so add-then-remove stays right.
    for (let i = 0; i < list.length; i += 500) {
      enqueue({ key: `cards:${newId()}`, method: 'POST', path: '/me/cards', body: { items: list.slice(i, i + 500) } });
    }
  }
  return n;
}

export function removeCard(id) {
  removeFromLeitner(id);
  if (online()) enqueue({ key: `card:${id}`, method: 'DELETE', path: `/me/cards/${encodeURIComponent(id)}` });
}

/** A new round: `{ uuid, deck, lesson?, level? }` as API.md §3.5 expects. */
export function newRound({ deck, l, h }) {
  return { uuid: newId(), deck, ...(deck === 'lesson' ? { lesson: `${l}-${h}` } : {}), ...(deck === 'level' ? { level: +l } : {}) };
}

/** Grade one card in `round`. Returns `{ learned }` for the session's tally. */
export function grade(id, g, round) {
  const res = gradeCard(id, g); // same rule as the server, so the screen doesn't wait
  if (online()) {
    const event = newId();
    enqueue({
      key: `review:${event}`,
      method: 'POST',
      path: '/me/reviews',
      body: { client_event_id: event, item: id, grade: g, at: new Date().toISOString(), round },
    });
  }
  return res;
}

/**
 * Finish a round. Signed in: the server decides the points (daily cap, D-34) and this resolves
 * to `{ points, capped }`, or `{ pending: true }` when offline (scored once the queue is sent).
 * Without a backend: the old local award.
 */
export async function finishRound(round, deck) {
  if (!online()) return { points: addPoints(deck === 'due' ? POINTS.review : POINTS.practice), capped: false };
  const key = `round:${round.uuid}`;
  enqueue({ key, method: 'POST', path: `/me/rounds/${round.uuid}/finish` });
  await flush();
  const res = resultOf(key);
  if (!res) return { pending: pendingOps().some((o) => o.key === key) };
  await pullState().catch(() => {}); // the server's score, cards and days
  return res;
}

// A guest who tapped «افزودن به لایتنر» comes back here after login (D-10).
onIntent('leitner', ({ ids }) => {
  const n = addCards(ids);
  toast({ text: n > 1 ? `${faNum(n)} کلمه به لایتنر اضافه شد` : 'به لایتنر اضافه شد؛ امروز مرورش می‌کنی' });
});
