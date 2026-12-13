// The server's answers copied into the local cache (the store): who is signed in, their profile, and their learning data.
import { importPending } from './deviceData.js';
import { applyServerSaved } from './mywords.js';
import { applyServerRecent } from './recent.js';
import { getState, update } from './store.js';
import { applyTheme } from './theme.js';

const PROFILE_KEYS = ['first_name', 'last_name', 'photo_url', 'province', 'city', 'birth_year', 'age'];
const emptyProfile = Object.fromEntries(PROFILE_KEYS.map((k) => [k, null]));

/** Cache who is signed in, their profile, and (once nothing local is waiting to be imported) their prefs. */
export function applyUser(user, subscription = false) {
  update('account', () => ({ phone: user.phone, at: Date.now(), subscription: !!subscription }));
  update('profile', () => ({ ...emptyProfile, ...Object.fromEntries(PROFILE_KEYS.map((k) => [k, user[k] ?? null])) }));
  // Before the first import the server still has defaults; don't let them overwrite this device's choices.
  if (!importPending()) {
    const set = user.settings || {};
    update('prefs', (p) => ({
      avatar: user.avatar || p.avatar,
      theme: set.theme ?? p.theme,
      showFa: set.showFa ?? p.showFa,
    }));
    applyTheme();
  }
}

export const clearProfile = () => update('profile', () => emptyProfile);

/** Replace the local learning data with the account's (after a successful import). */
export function applyState(st) {
  applyServerSaved(st.saved);
  applyServerRecent(st.recent || []);
  applyStudy(st);
  applyProgress(st);
}

/** Lesson progress and quiz bests from the server (stage 6). */
export function applyProgress(st) {
  const s = getState();
  const ms = (iso) => (iso ? Date.parse(iso) : Date.now());
  const last = st.progress.last;
  const [l, h] = last ? last.key.split('-').map(Number) : [];
  update('progress', () => ({
    last: last ? { l, h, s: last.s ?? 0, at: ms(last.at) } : null,
    visited: Object.fromEntries(st.progress.visited.map((k) => [k, true])),
    done: Object.fromEntries(st.progress.done.map((k) => [k, s.progress.done[k] || Date.now()])),
  }));
  update('quiz', () => ({ best: { ...st.quiz.best } }));
}

/** Leitner cards, active days and score from the server (stage 5). */
export function applyStudy(st) {
  update('srs', () => ({ cards: Object.fromEntries(Object.entries(st.cards).map(([id, c]) => [id, { b: c.b, d: Date.parse(c.d), r: c.r }])) }));
  // The server sends the last 90 days; older local days only matter for history, so keep them.
  // The maximum (not a replacement) keeps a day this device saw before its queued ops reached the server.
  update('activity', (a) => {
    const days = { ...a.days };
    for (const [d, n] of Object.entries(st.activity)) days[d] = Math.max(days[d] || 0, n);
    return { days };
  });
  // Keep the local once-keys (they stop double awards on this device); the total is the server's.
  update('score', (sc) => ({ total: st.score.total, awarded: sc.awarded }));
}
