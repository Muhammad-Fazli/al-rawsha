// Thin client for the Laravel API (docs/architecture/API.md). The base URL comes only from
// VITE_API_URL; without it the app keeps running purely on the bundled data (offline PWA).

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

/** True when this build talks to a backend at all. */
export const apiEnabled = !!BASE;

/** A non-2xx answer: `status` + the API's machine `code` (API.md §0). status 0 = network/timeout. */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code || `HTTP ${status}`);
    this.status = status;
    this.code = code;
  }
}

/** GET `/api/v1{path}` and return its `data`. Throws ApiError. */
export async function apiGet(path, { timeout = 8000 } = {}) {
  if (!apiEnabled) throw new ApiError(0, 'api_disabled');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    res = await fetch(BASE + path, { headers: { Accept: 'application/json' }, signal: ctrl.signal });
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(timer);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body?.code, body?.message);
  return body?.data;
}
