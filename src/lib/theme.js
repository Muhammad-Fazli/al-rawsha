import { getState, update } from './store.js';

const mq = matchMedia('(prefers-color-scheme: dark)');

export function resolvedTheme(pref = getState().prefs.theme) {
  return pref === 'dark' || (pref === 'system' && mq.matches) ? 'dark' : 'light';
}

export function applyTheme() {
  const t = resolvedTheme();
  document.documentElement.dataset.theme = t;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', t === 'dark' ? '#14503B' : '#1F7A57'));
}

export function setTheme(theme) {
  update('prefs', () => ({ theme }));
  applyTheme();
}

/** Quick toggle used in headers: flips the *visible* theme. */
export function toggleTheme() {
  setTheme(resolvedTheme() === 'dark' ? 'light' : 'dark');
}

mq.addEventListener?.('change', () => getState().prefs.theme === 'system' && applyTheme());
