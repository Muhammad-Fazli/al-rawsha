// «کلمات من» on the account (stage 4, API.md §3.4). With a backend, the list needs a login (D-10);
// a guest's old local list is kept but hidden until they sign in (ARCHITECTURE §16, D-11).
// Without a backend (VITE_API_URL unset) the list stays purely local, as before.
import { toast } from '../components/Toast.jsx';
import { apiEnabled } from './api.js';
import { onIntent } from './intent.js';
import { enqueue, pendingOps } from './outbox.js';
import { getState, update, useStore } from './store.js';

const EMPTY = Object.freeze({});

/** True when saving words would first need a login. */
export const myWordsLocked = () => apiEnabled && !getState().account.phone;

/** The visible list: `{ [itemId]: savedAt }`, empty while locked. */
export const savedIdsNow = () => (myWordsLocked() ? EMPTY : getState().saved.ids);

/** Same, as a hook that re-renders on changes to the list or to who is signed in. */
export function useSavedIds() {
  useStore('account');
  useStore('saved');
  return savedIdsNow();
}

/** Save or unsave locally at once, then (signed in) queue the request. */
export function setSaved(id, on) {
  update('saved', (s) => {
    const ids = { ...s.ids };
    if (on) ids[id] = ids[id] || Date.now();
    else delete ids[id];
    return { ids };
  });
  if (apiEnabled && getState().account.phone) {
    enqueue({ key: `saved:${id}`, method: on ? 'PUT' : 'DELETE', path: `/me/saved/${encodeURIComponent(id)}` });
  }
}

/** Replace the cached list with the server's, keeping changes that are still queued on top. */
export function applyServerSaved(list) {
  const old = getState().saved.ids;
  const ids = Object.fromEntries(list.map((id, i) => [id, old[id] || i + 1])); // keep the server's order
  for (const op of pendingOps()) {
    const id = op.key.startsWith('saved:') && op.key.slice(6);
    if (!id) continue;
    if (op.method === 'PUT') ids[id] = old[id] || op.at;
    else delete ids[id];
  }
  update('saved', () => ({ ids }));
}

// Resumed after login (D-10): finish the save the guest started.
onIntent('save', ({ id }) => {
  setSaved(id, true);
  toast({ text: 'به کلمات من اضافه شد' });
});
onIntent('goto', () => {});
