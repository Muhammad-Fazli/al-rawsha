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

const REQUEST_TIMEOUT_MS = 8000;
const UPLOAD_TIMEOUT_MS = 30000; // slow networks need longer for a photo

async function request(url, { method = 'GET', body, timeout = REQUEST_TIMEOUT_MS } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  const headers = { Accept: 'application/json' };
  const form = body instanceof FormData; // multipart: the browser sets the boundary itself
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && xsrf()) headers['X-XSRF-TOKEN'] = xsrf();
  try {
    const payload = body === undefined || form ? body : JSON.stringify(body);
    return await fetch(url, { method, headers, body: payload, credentials: 'include', signal: ctrl.signal });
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

async function send(method, path, body, timeout) {
  if (apiEnabled && !xsrf()) await request(new URL(BASE).origin + '/sanctum/csrf-cookie').catch(() => {});
  return call(path, { method, body, timeout });
}

/** POST/PATCH/DELETE `/api/v1{path}` (fetch the CSRF cookie first when needed). Return `data`. Throw ApiError. */
export const apiPost = (path, body, timeout) => send('POST', path, body, timeout);
export const apiPatch = (path, body) => send('PATCH', path, body);
export const apiPut = (path, body) => send('PUT', path, body);
export const apiDelete = (path) => send('DELETE', path);
/** Multipart upload (a FormData body); slow networks get more time. */
export const apiUpload = (path, form) => send('POST', path, form, UPLOAD_TIMEOUT_MS);
