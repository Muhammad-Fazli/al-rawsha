// The signed-in learner's profile (D-36 … D-40), the server's learning state, and the one-time move of this device's
// progress into the account (D-11, POST /me/import). Stage 3: after the import the server
// is the source of truth; per-action sync comes in later stages (ARCHITECTURE.md §16).
// This file is the API calls; the local cache they fill is src/lib/serverCache.js, and what this device holds
// (ids, backups, ownership) is src/lib/deviceData.js.
import { ApiError, apiDelete, apiEnabled, apiGet, apiPatch, apiPost, apiUpload } from './api.js';
import { deviceImportId, importPending, markImported, setOwner, writeBackup } from './deviceData.js';
import { flush, pendingOps } from './outbox.js';
import { applyServerSaved } from './mywords.js';
import { applyServerRecent } from './recent.js';
import { applyProgress, applyState, applyStudy, applyUser } from './serverCache.js';
import { getState, update } from './store.js';
import { applyTheme } from './theme.js';

export { applyUser, clearProfile } from './serverCache.js';
export { importPending };

/* ───────────── Actions ───────────── */

/** Move this device's data into the account (idempotent). Returns the server's summary. Throws ApiError. */
async function importLocal() {
  const s = getState();
  const phone = s.account.phone;
  writeBackup(phone, { saved: s.saved, srs: s.srs, progress: s.progress, quiz: s.quiz, activity: s.activity, score: s.score, prefs: s.prefs });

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

  markImported(phone);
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
