// Sign-in state (stage 2 of the backend migration). The server session is the source of truth;
// `sf:account` only caches who is signed in so the UI can render offline.
// Without a backend (VITE_API_URL unset) the old simulated flow keeps working for the demo build.
import { ApiError, apiEnabled, apiGet, apiPost } from './api.js';
import { applyUser, clearProfile, importPending, pullState } from './me.js';
import { clearOutbox, flush, pendingOps } from './outbox.js';
import { update } from './store.js';
import { faNum } from './text.js';

export const RESEND_SECONDS = 120;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const signedOut = { phone: null, at: null, subscription: false };

/** Send a login code to `phone` (09xxxxxxxxx). Throws ApiError. */
export async function sendCode(phone) {
  if (!apiEnabled) return pause(700);
  await apiPost('/auth/otp', { phone });
}

/** Check the code; on success the session cookie is set and the account cached. Throws ApiError. */
export async function verifyCode(phone, code) {
  if (!apiEnabled) {
    await pause(800);
    if (code === '000000') throw new ApiError(422, 'otp_invalid', null, { attempts_left: 4 });
    return update('account', () => ({ phone, at: Date.now(), subscription: false }));
  }
  const data = await apiPost('/auth/otp/verify', { phone, code });
  applyUser(data.user);
  await pullState().catch(() => {}); // the list loads again on the next start if this fails
}

/** Re-check the session (app start). A 401 means signed out; network errors keep the cached state. */
export async function refreshAccount() {
  if (!apiEnabled) return;
  try {
    const me = await apiGet('/me');
    applyUser(me.user, me.subscription?.active);
    await pullState();
  } catch (e) {
    if (e.status === 401) {
      update('account', () => signedOut);
      clearProfile();
    }
  }
}

/**
 * Send what is still queued, sign out on the server, then drop the account's cached data (§16).
 * Throws ApiError if the server could not be reached or queued changes could not be sent.
 */
export async function signOut() {
  // Data this device could not yet move into the account (the server was unreachable) is still the guest's own: keep it.
  const ownedByAccount = apiEnabled && !importPending();
  if (apiEnabled) {
    await flush();
    if (pendingOps().length) throw new ApiError(0, 'unsynced'); // don't lose changes made offline
    try {
      await apiPost('/auth/logout');
    } catch (e) {
      if (e.status !== 401) throw e; // 401: the session was already gone
    }
  }
  update('account', () => signedOut);
  clearProfile();
  if (ownedByAccount) {
    // The account's synced data leaves the device (§16); it comes back from the server on the next login.
    update('saved', () => ({ ids: {} }));
    update('srs', () => ({ cards: {} }));
    update('recent', () => ({ ids: [] }));
    update('progress', () => ({ last: null, done: {}, visited: {} }));
    update('quiz', () => ({ best: {} }));
    update('score', () => ({ total: 0, awarded: {} }));
  }
  clearOutbox();
}

/** A Persian message for a failed send/verify. */
export function authErrorText(e) {
  if (e.status === 0) return 'اتصال برقرار نشد. اینترنت را بررسی کن و دوباره امتحان کن.';
  if (e.code === 'too_many_requests') {
    const s = e.body?.retry_after;
    return s ? `کمی صبر کن؛ ${faNum(Math.ceil(s / 60))} دقیقه‌ی دیگر دوباره امتحان کن.` : 'درخواست‌ها زیاد شد؛ کمی بعد دوباره امتحان کن.';
  }
  if (e.code === 'otp_invalid') {
    const left = e.body?.attempts_left;
    return left ? `کد وارد شده درست نیست. ${faNum(left)} تلاش دیگر باقی است.` : 'کد وارد شده درست نیست.';
  }
  if (e.code === 'otp_expired') return 'این کد دیگر معتبر نیست؛ کد جدید بگیر.';
  if (e.code === 'validation_failed') return Object.values(e.body?.errors || {})[0]?.[0] || e.message;
  return 'مشکلی پیش آمد. دوباره امتحان کن.';
}
