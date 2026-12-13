// Device bookkeeping for the move of this device's data into an account: plain localStorage, outside the store.
import { KEYS } from './keys.js';
import { apiEnabled } from './api.js';
import { getState } from './store.js';

const DEVICE_KEY = KEYS.device;
const IMPORTED_KEY = KEYS.imported;
const BACKUP_KEY = KEYS.backup;
// Whose account the cached learning data belongs to. Another account signing in on this device
// must not be offered to import it (G3-15).
const OWNER_KEY = KEYS.owner;
export const setOwner = (phone) => localStorage.setItem(OWNER_KEY, phone);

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
export function deviceImportId() {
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
function hasLocalData(s = getState()) {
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

/** Keep a copy of the local learning data before it is moved into the account. */
export function writeBackup(phone, data) {
  writeJson(BACKUP_KEY, { at: Date.now(), phone, data });
}

/** Remember that this device's data has been moved into `phone`'s account. */
export function markImported(phone) {
  writeJson(IMPORTED_KEY, { ...readJson(IMPORTED_KEY, {}), [phone]: Date.now() });
}
