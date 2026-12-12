// The signed-in learner's profile (D-36 … D-40), the server's learning state, and the one-time move of this device's
// progress into the account (D-11, POST /me/import). Stage 3: after the import the server
// is the source of truth; per-action sync comes in later stages (ARCHITECTURE.md §16).
import { ApiError, apiDelete, apiEnabled, apiGet, apiPatch, apiPost, apiUpload } from './api.js';
import { applyServerSaved } from './mywords.js';
import { applyServerRecent } from './recent.js';
import { flush, pendingOps } from './outbox.js';
import { getState, update } from './store.js';
import { applyTheme } from './theme.js';

const PROFILE_KEYS = ['first_name', 'last_name', 'photo_url', 'province', 'city', 'birth_year', 'age'];
export const emptyProfile = Object.fromEntries(PROFILE_KEYS.map((k) => [k, null]));

/* ───────────── Device bookkeeping (plain localStorage, outside the store) ───────────── */

const DEVICE_KEY = 'sf:device';
const IMPORTED_KEY = 'sf:imported'; // { [phone]: timestamp } — accounts this device already moved its data into
const BACKUP_KEY = 'sf:backup';
// Whose account the cached learning data belongs to. Another account signing in on this device
// must not be offered to import it (G3-15).
const OWNER_KEY = 'sf:owner';
const setOwner = (phone) => localStorage.setItem(OWNER_KEY, phone);

const readJson = (k, fb) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fb;
  } catch {
    return fb;
  }
};
const writeJson = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full: the import still happened on the server */
  }
};

/** A stable id for this device: the server answers a repeated import with the stored summary. */
function deviceImportId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    // randomUUID needs a secure context (https or localhost), which a PWA has anyway.
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    const hex = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    id = crypto.randomUUID?.() || `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

/** Does this device hold anything worth moving into the account? */
export function hasLocalData(s = getState()) {
  return (
    Object.keys(s.saved.ids).length > 0 ||
    Object.keys(s.srs.cards).length > 0 ||
    Object.keys(s.progress.done).length > 0 ||
    Object.keys(s.progress.visited).length > 0 ||
    Object.keys(s.quiz.best).length > 0 ||
    s.score.total > 0
  );
}

/** Should we offer «انتقال پیشرفت این دستگاه»? */
export function importPending(s = getState()) {
  const phone = s.account.phone;
  const owner = localStorage.getItem(OWNER_KEY);
  if (!apiEnabled || !phone || (owner && owner !== phone)) return false;
  return !readJson(IMPORTED_KEY, {})[phone] && hasLocalData(s);
}

/* ───────────── Server → local cache ───────────── */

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
function applyState(st) {
  applyServerSaved(st.saved);
  applyServerRecent(st.recent || []);
  applyStudy(st);
  applyProgress(st);
}

/** Lesson progress and quiz bests from the server (stage 6). */
function applyProgress(st) {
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
function applyStudy(st) {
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

/* ───────────── Actions ───────────── */

/** Move this device's data into the account (idempotent). Returns the server's summary. Throws ApiError. */
export async function importLocal() {
  const s = getState();
  const phone = s.account.phone;
  writeJson(BACKUP_KEY, { at: Date.now(), phone, data: { saved: s.saved, srs: s.srs, progress: s.progress, quiz: s.quiz, activity: s.activity, score: s.score, prefs: s.prefs } });

  const res = await apiPost('/me/import', {
    import_id: deviceImportId(),
    saved: Object.keys(s.saved.ids),
    cards: s.srs.cards,
    progress: {
      last: s.progress.last,
      done: Object.keys(s.progress.done),
      visited: Object.keys(s.progress.visited),
    },
    quiz: { best: s.quiz.best },
    activity: s.activity.days,
    prefs: { theme: s.prefs.theme, showFa: s.prefs.showFa, avatar: s.prefs.avatar },
  });

  writeJson(IMPORTED_KEY, { ...readJson(IMPORTED_KEY, {}), [phone]: Date.now() });
  setOwner(phone);
  applyState(res.state);
  flush();
  applyUser(res.user, s.account.subscription);
  return res.summary;
}

let moving = null;

/**
 * Everything this device holds goes into the account without asking: whoever signs in with a number owns
 * one panel, and what they did here belongs in it. Safe to repeat (the server merges, nothing is deleted, a
 * backup stays on the device). Never throws: if the server can't be reached the data stays pending and the next
 * call (next sign-in, or opening the profile) tries again. One move at a time.
 */
export function moveDeviceDataToAccount() {
  if (!importPending()) return Promise.resolve(false);
  moving ||= importLocal().then(() => true, () => false).finally(() => { moving = null; });
  return moving;
}

/**
 * Bring the account's synced data into the cache (stage 4: «کلمات من»; later stages add the rest).
 * Skipped while this device still has data waiting to be imported, so nothing local is overwritten.
 * Throws ApiError.
 */
export async function pullState() {
  const phone = getState().account.phone;
  if (!apiEnabled || !phone || importPending()) return;
  await flush(); // send queued changes first, so the answer already includes them
  const st = await apiGet('/me/state');
  if (getState().account.phone !== phone) return; // signed out meanwhile
  applyServerSaved(st.saved);
  applyServerRecent(st.recent || []);
  // Cards, score and lesson progress change with every action; while some are still queued, the screen keeps its own view.
  if (!pendingOps().length) {
    applyStudy(st);
    applyProgress(st);
  }
  setOwner(phone);
}

/** PATCH /me with only the changed fields; null clears a field. Throws ApiError (422 → field errors). */
export async function saveProfile(patch) {
  const me = await apiPatch('/me', patch);
  applyUser(me.user, me.subscription?.active);
  return me;
}

/** Save prefs locally at once and, when signed in, on the account too (best effort). */
export function savePrefs(patch) {
  update('prefs', () => patch);
  if (patch.theme) applyTheme();
  if (!apiEnabled || !getState().account.phone || importPending()) return;
  const { avatar, voice, ...settings } = patch; // voice stays on this device (the API only knows theme/showFa)
  const body = { ...(avatar ? { avatar } : {}), ...(Object.keys(settings).length ? { settings } : {}) };
  apiPatch('/me', body).catch(() => {}); // offline: the local choice still stands
}

export async function uploadPhoto(file) {
  const form = new FormData();
  form.append('photo', file);
  await apiUpload('/me/photo', form);
  return refreshProfile();
}

export async function removePhoto() {
  await apiDelete('/me/photo');
  return refreshProfile();
}

async function refreshProfile() {
  const me = await apiGet('/me');
  applyUser(me.user, me.subscription?.active);
  return me;
}

/** The first field error of a 422, or a general Persian message. */
export function profileErrorText(e) {
  if (!(e instanceof ApiError)) return 'مشکلی پیش آمد. دوباره امتحان کن.';
  if (e.status === 0) return 'اتصال برقرار نشد. اینترنت را بررسی کن و دوباره امتحان کن.';
  if (e.code === 'too_many_requests') return 'درخواست‌ها زیاد شد؛ کمی بعد دوباره امتحان کن.';
  if (e.status === 422) return Object.values(e.body?.errors || {})[0]?.[0] || e.message;
  if (e.status === 401) return 'از حساب خارج شده‌ای؛ دوباره وارد شو.';
  return 'مشکلی پیش آمد. دوباره امتحان کن.';
}
