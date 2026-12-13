// sf:outbox (G1-08, ARCHITECTURE §16): a signed-in learner's actions are applied to the UI first,
// queued here and sent in order when the network allows. The server stays the source of truth.
// Each op has a `key` (e.g. "saved:206dzn197"); a newer op with the same key replaces the old one,
// so toggling a word ten times offline sends one request. Ops are tied to the account that made them.
import { KEYS } from './keys.js';
import { apiDelete, apiPost, apiPut } from './api.js';
import { getState } from './store.js';

const KEY = KEYS.outbox;
const SEND = { POST: apiPost, PUT: apiPut, DELETE: apiDelete };
const RETRY_MS = 30000;

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};
const write = (ops) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(ops));
  } catch {
    /* storage full: the op still lives in memory until the page closes */
  }
};

/** Ops still waiting for the current account (oldest first). */
export const pendingOps = () => read().filter((op) => op.phone === getState().account.phone);

// Answers of ops sent from this page, by key, for UI that wants the server's verdict (e.g. round points).
const results = new Map();
/** The server's `data` for an op sent since the page loaded, or undefined (not sent yet / sent earlier). */
export const resultOf = (key) => results.get(key);

/** Queue `{ key, method, path, body? }` for the signed-in account and try to send it at once. */
export function enqueue(op) {
  const phone = getState().account.phone;
  if (!phone) return;
  write([...read().filter((o) => !(o.key === op.key && o.phone === phone)), { ...op, phone, at: Date.now() }]);
  flush();
}

/** Forget every queued op (after sign-out the account's data leaves the device). */
export const clearOutbox = () => write([]);

let running = null;
let timer = null;

/** Send queued ops one by one. Resolves when the queue is empty or sending must wait. Never throws. */
export function flush() {
  if (!running) running = drain().finally(() => (running = null));
  return running;
}

async function drain() {
  clearTimeout(timer);
  for (;;) {
    const phone = getState().account.phone;
    const op = read()[0];
    if (!op) return;
    if (op.phone !== phone || !SEND[op.method]) {
      drop(op); // another account's leftovers, or an op this build no longer knows
      continue;
    }
    try {
      results.set(op.key, await SEND[op.method](op.path, op.body));
      drop(op);
    } catch (e) {
      if (e.status === 0 || e.status === 429 || e.status >= 500) {
        timer = setTimeout(flush, RETRY_MS); // offline or busy: keep it and try later
        return;
      }
      if (e.status === 401) return; // session gone: refreshAccount() signs out; the op waits for this account
      drop(op); // 404/422: the item no longer exists or the op is invalid; resending can't help
    }
  }
}

/** Remove exactly this op (a newer op with the same key, queued meanwhile, stays). */
function drop(op) {
  write(read().filter((o) => !(o.key === op.key && o.phone === op.phone && o.at === op.at)));
}

addEventListener('online', () => flush());
