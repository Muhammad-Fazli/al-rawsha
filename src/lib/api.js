// Thin client for the Laravel API (docs/architecture/API.md). The base URL comes only from
// VITE_API_URL; without it the app keeps running purely on the bundled data (offline PWA).
// The web app signs in with Sanctum's session cookie (G1-03): requests carry cookies, and
// state-changing ones send the XSRF token from the `XSRF-TOKEN` cookie.

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

/** True when this build talks to a backend at all. */
export const apiEnabled = !!BASE;

/** A non-2xx answer: `status` + the API's machine `code` (API.md §0). status 0 = network/timeout. */
export class ApiError extends Error {
  constructor(status, code, message, body = null) {
    super(message || code || `HTTP ${status}`);
    this.status = status;
    this.code = code;
    this.body = body;
  }
}

const xsrf = () => decodeURIComponent(document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)?.[1] || '');

async function request(url, { method = 'GET', body, timeout = 8000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && xsrf()) headers['X-XSRF-TOKEN'] = xsrf();
  try {
    return await fetch(url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), credentials: 'include', signal: ctrl.signal });
  } catch {
    throw new ApiError(0, 'network');
  } finally {
    clearTimeout(timer);
  }
}

async function call(path, options) {
  if (!apiEnabled) throw new ApiError(0, 'api_disabled');
  const res = await request(BASE + path, options);
  if (res.status === 204) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, json?.code, json?.message, json);
  return json?.data;
}

/** GET `/api/v1{path}` and return its `data`. Throws ApiError. */
export const apiGet = (path, options) => call(path, options);

/** POST to `/api/v1{path}` (fetches the CSRF cookie first when needed). Returns `data`. Throws ApiError. */
export async function apiPost(path, body) {
  if (apiEnabled && !xsrf()) await request(new URL(BASE).origin + '/sanctum/csrf-cookie').catch(() => {});
  return call(path, { method: 'POST', body });
}
