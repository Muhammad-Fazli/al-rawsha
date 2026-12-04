// «اخیراً دیده شده»: the last words the learner opened, newest first. Kept on the account when signed in
// (API.md §3.4a) so the list follows the learner to another device; local only for guests / without a backend.
import { apiEnabled } from './api.js';
import { enqueue, pendingOps } from './outbox.js';
import { getState, update, useStore } from './store.js';

export const RECENT_MAX = 20;

export function useRecentIds() {
  return useStore('recent').ids;
}

/** Remember that `id` was just opened. */
export function markSeen(id) {
  if (getState().recent.ids[0] === id) return;
  update('recent', (r) => ({ ids: [id, ...r.ids.filter((x) => x !== id)].slice(0, RECENT_MAX) }));
  if (apiEnabled && getState().account.phone) {
    enqueue({ key: `recent:${id}`, method: 'PUT', path: `/me/recent/${encodeURIComponent(id)}` });
  }
}

/** Replace the cache with the server's list, keeping views that are still queued on top. */
export function applyServerRecent(list) {
  const queued = pendingOps()
    .filter((o) => o.key.startsWith('recent:'))
    .map((o) => o.key.slice(7))
    .reverse();
  const ids = [...queued, ...list.filter((x) => !queued.includes(x))].slice(0, RECENT_MAX);
  update('recent', () => ({ ids }));
}
