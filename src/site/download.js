// Download page: fills version, date, notes and the Android button from /release.json.
// A new release = upload the APK + edit release.json on the server; no rebuild, nothing hard-coded here.
import './site.js';
import { RELEASE_URL } from '../lib/paths.js';

/**
 * @typedef {object} Release
 * @property {string} version          e.g. "1.0.0"
 * @property {string} releasedAt       ISO date, e.g. "2026-12-11" (shown in the Persian calendar)
 * @property {string[]} notes          what changed, one line each
 * @property {{ apkUrl: string, sizeMb: number|null, minAndroid: string }} android
 *           apkUrl empty → the button shows «به‌زودی»
 */

const el = (id) => document.getElementById(id);
const dateFmt = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long', year: 'numeric' });

function formatDate(iso) {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? '' : dateFmt.format(d);
}

/** @param {Release} r */
function render(r) {
  const version = el('release-version');
  version.className = '';
  version.replaceChildren('نسخه‌ی ', Object.assign(document.createElement('bdi'), { textContent: r.version }));
  const date = r.releasedAt && formatDate(r.releasedAt);
  el('release-date').textContent = date ? `(${date})` : '';

  const notes = Array.isArray(r.notes) ? r.notes.filter(Boolean) : [];
  el('release-notes').replaceChildren(
    ...notes.map((n) => Object.assign(document.createElement('li'), { textContent: n })),
  );
  el('release-notes-block').hidden = notes.length === 0;

  const a = r.android || {};
  if (a.apkUrl) {
    const link = el('apk-link');
    link.href = a.apkUrl;
    link.hidden = false;
    el('apk-soon').hidden = true;
  }
  el('apk-meta').textContent = [
    a.apkUrl && a.sizeMb ? `حجم ${a.sizeMb} مگابایت` : '',
    a.minAndroid ? `اندروید ${a.minAndroid} و بالاتر` : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function fail() {
  el('release-title').hidden = true;
  el('release-notes-block').hidden = true;
  el('release-error').classList.remove('hidden');
}

async function load() {
  try {
    const res = await fetch(RELEASE_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    render(await res.json());
  } catch {
    fail();
  } finally {
    el('release').removeAttribute('aria-busy');
  }
}

load();

/* ───────────── Install the web version (PWA) ─────────────
   The site never links into the web app: the only way in is installing it from here. Chrome/Edge/Android give a
   real install prompt; iOS Safari has none, so it gets the «Add to Home Screen» steps instead. */

const INSTALL_HINT = {
  ios: 'در Safari دکمه‌ی اشتراک‌گذاری را بزن و «Add to Home Screen» را انتخاب کن تا الروشه نصب شود.',
  manual: 'مرورگرت پنجره‌ی نصب را باز نکرد. از منوی مرورگر گزینه‌ی «نصب برنامه» یا «Add to Home Screen» را بزن.',
  done: 'الروشه روی دستگاهت نصب شد؛ آیکونش را کنار بقیه‌ی برنامه‌ها پیدا می‌کنی.',
  installed: 'الروشه روی این دستگاه نصب است.',
};

const installBtn = el('install-web');
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
let deferred = null;

function hint(text) {
  el('install-hint-text').textContent = text;
  el('install-hint').classList.replace('hidden', 'flex');
}

if ('serviceWorker' in navigator) {
  // Installability needs the app's service worker; the app registers it too, this just makes /download/ eligible.
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true })).catch(() => {});
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e;
});
window.addEventListener('appinstalled', () => {
  deferred = null;
  installBtn.disabled = true;
  hint(INSTALL_HINT.done);
});

if (isStandalone) {
  installBtn.disabled = true;
  hint(INSTALL_HINT.installed);
} else if (isIos) {
  hint(INSTALL_HINT.ios);
}

installBtn.addEventListener('click', async () => {
  if (deferred) {
    deferred.prompt();
    await deferred.userChoice.catch(() => {});
    deferred = null; // a prompt can be used once
  } else {
    hint(isIos ? INSTALL_HINT.ios : INSTALL_HINT.manual);
  }
});
