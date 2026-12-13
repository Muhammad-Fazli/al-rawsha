// «اخیراً دیده شده»: the last words the learner opened, newest first. Kept on the account when signed in
// (API.md §3.4a) so the list follows the learner to another device; local only for guests / without a backend.
import { KEYS, migrateKeys } from './keys.js';
import { useEffect, useState } from 'preact/hooks';
import { apiEnabled } from './api.js';
import { enqueue, pendingOps } from './outbox.js';
import { getState, update } from './store.js';

const RECENT_MAX = 20;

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

// «اخیراً دیده شده» on the Words hub shows recently opened sections (a level, a topic, a phrase category…),
// not words. Local only; tiny list of {to, title, kind}, newest first.
const SECTIONS_KEY = KEYS.recentSections;
migrateKeys(); // «sf.recentSections» was renamed to «sf:recentSections»
const SECTIONS_MAX = 10;
const SECTIONS_EVENT = 'sf-recent-sections';

function readSections() {
  try {
    const v = JSON.parse(localStorage.getItem(SECTIONS_KEY));
    // Topic links used to be by position (#/words/topic/3); those topics are gone, so such entries are dropped.
    return Array.isArray(v) ? v.filter((x) => x && x.to && x.title && !/\/words\/topic\/\d+$/.test(x.to)) : [];
  } catch {
    return [];
  }
}

/** Remember that a section (`{to, title, kind}`) was just opened. kind: level | topic | phrase | other. */
export function markSectionSeen({ to, title, kind = 'other' }) {
  const cur = readSections();
  if (cur[0] && cur[0].to === to && cur[0].title === title) return;
  const next = [{ to, title, kind }, ...cur.filter((x) => x.to !== to)].slice(0, SECTIONS_MAX);
  try {
    localStorage.setItem(SECTIONS_KEY, JSON.stringify(next));
  } catch {
    /* private mode / quota: skip */
  }
  try {
    window.dispatchEvent(new Event(SECTIONS_EVENT));
  } catch {
    /* ignore */
  }
}

export function useRecentSections() {
  const [list, setList] = useState(readSections);
  useEffect(() => {
    const sync = () => setList(readSections());
    window.addEventListener(SECTIONS_EVENT, sync);
    window.addEventListener('storage', sync);
    sync();
    return () => {
      window.removeEventListener(SECTIONS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return list;
}
