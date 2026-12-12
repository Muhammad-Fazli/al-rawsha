// Minimal history router (clean URLs such as /app/learn/1/1). The app lives under APP_PATH; inside the code all
// routes are written without it ('/learn/1/1'). The host must serve app/index.html for paths below APP_PATH
// (see public/.htaccess); the service worker does the same offline.
import { options } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { APP_PATH } from './paths.js';

const NAV = 'app:navigate';

// Old links of the form /#/learn/1/1 or /app/#/learn/1/1 keep working: turn them into the clean URL.
const fromHash = () => {
  if (!/^#\//.test(location.hash)) return false;
  history.replaceState(null, '', APP_PATH + location.hash.slice(1));
  return true;
};
fromHash();

addEventListener('hashchange', () => fromHash() && dispatchEvent(new Event(NAV)));

/** Strip the APP_PATH prefix: '/app/learn/1' → '/learn/1', '/app' → '/'. */
function inApp(pathname) {
  if (pathname === APP_PATH) return '/';
  return pathname.startsWith(APP_PATH + '/') ? pathname.slice(APP_PATH.length) : pathname;
}

/** The current page as an app route plus query ('/learn/1/1?tab=words'), e.g. to come back to after login. */
export function currentRoute() {
  return inApp(location.pathname) + location.search;
}

function parse() {
  const path = inApp(location.pathname).replace(/\/+$/, '') || '/';
  return {
    path,
    parts: path.split('/').filter(Boolean),
    query: Object.fromEntries(new URLSearchParams(location.search)),
  };
}

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    addEventListener('popstate', on);
    addEventListener(NAV, on);
    return () => {
      removeEventListener('popstate', on);
      removeEventListener(NAV, on);
    };
  }, []);
  return route;
}

export function href(path, query) {
  const qs = query ? new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== '')).toString() : '';
  return `${APP_PATH}${path === '/' ? '/' : path}${qs ? '?' + qs : ''}`;
}

let navigatedInApp = false;

export function navigate(path, query, { replace = false } = {}) {
  const h = href(path, query);
  if (replace) history.replaceState(null, '', h);
  else {
    history.pushState(null, '', h);
    navigatedInApp = true;
  }
  dispatchEvent(new Event(NAV));
}

/** Go back inside the app if possible, otherwise to a sensible parent. */
export function goBack(fallback = '/') {
  if (navigatedInApp) history.back();
  else navigate(fallback);
}

// Track that in-app navigation happened (so Back never leaves the app on a deep link).
addEventListener('popstate', () => (navigatedInApp = true));

// Links in the code are written as href="#/path": render them as clean URLs ("/app/path") …
const prevVnode = options.vnode;
options.vnode = (vnode) => {
  // Image paths in the data are written "./images/…": make them absolute so deep URLs still find them.
  if (vnode.type === 'img' && typeof vnode.props.src === 'string' && vnode.props.src.startsWith('./')) {
    vnode.props.src = vnode.props.src.slice(1);
  }
  if (vnode.type === 'a' && typeof vnode.props.href === 'string' && vnode.props.href.startsWith('#/')) {
    vnode.props.href = APP_PATH + vnode.props.href.slice(1);
  }
  prevVnode?.(vnode);
};

// … and follow same-site links without a page reload.
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const raw = a.getAttribute('href');
  if (raw.startsWith('#')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || /\.[a-z0-9]{2,5}$/i.test(url.pathname)) return;
  // Only links inside the app are ours; the landing / download pages are normal page loads.
  if (url.pathname !== APP_PATH && !url.pathname.startsWith(APP_PATH + '/')) return;
  e.preventDefault();
  navigate(inApp(url.pathname), Object.fromEntries(url.searchParams));
});
