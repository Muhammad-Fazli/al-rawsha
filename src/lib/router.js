// Minimal hash router: works offline, on static hosting and from any sub-folder.
import { useEffect, useState } from 'preact/hooks';

function parse() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path: path || '/', parts: path.split('/').filter(Boolean), query: Object.fromEntries(new URLSearchParams(qs)) };
}

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function href(path, query) {
  const qs = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')).toString() : '';
  return `#${path}${qs ? '?' + qs : ''}`;
}

export function navigate(path, query, { replace = false } = {}) {
  const h = href(path, query);
  if (replace) history.replaceState(null, '', h);
  else location.hash = h;
  if (replace) dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Go back inside the app if possible, otherwise to a sensible parent. */
let navigatedInApp = false;
export function goBack(fallback = '/') {
  if (navigatedInApp) history.back();
  else navigate(fallback);
}

// Track that in-app navigation happened (so Back never leaves the app on a deep link).
addEventListener('hashchange', () => (navigatedInApp = true));
