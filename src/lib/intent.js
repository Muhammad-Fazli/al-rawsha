// D-10: a guest's personal action ⇒ login ⇒ the same action continues (ARCHITECTURE §13).
// The action is kept in sessionStorage (survives the login page and a reload, not a new tab).
import { KEYS } from './keys.js';
import { currentRoute, navigate } from './router.js';

const KEY = KEYS.intent;
const handlers = {};

/** Register how to finish an action of `type` after login, e.g. onIntent('save', ({ id }) => …). */
export function onIntent(type, fn) {
  handlers[type] = fn;
}

/** Remember `{ type, … }` plus the current page, then go to login. */
export function requireLogin(intent) {
  const path = currentRoute();
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...intent, path }));
  } catch {
    /* private mode: login still works, the action just isn't resumed */
  }
  navigate('/login');
}

/** The remembered action (`{ type, path, reason?, … }`) without consuming it, or null. */
export function pendingIntent() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Forget the action (the guest left the login page without signing in). */
export function dropIntent() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

/** After a successful login: run the remembered action once. Returns the page to go back to. */
export function resumeIntent() {
  let intent = null;
  try {
    intent = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
  } catch {}
  if (!intent) return '/';
  handlers[intent.type]?.(intent);
  return intent.path || '/';
}
