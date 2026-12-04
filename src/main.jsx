import { render } from 'preact';
import { App } from './app.jsx';
import { applyTheme } from './lib/theme.js';
import { loadItems } from './lib/data.js';
import { refreshAccount } from './lib/auth.js';
import './styles/app.css';

applyTheme();
render(<App />, document.getElementById('app'));

// Is the server session still alive? (no-op without a backend)
refreshAccount();

// Warm the big dataset after first paint so search/vocab feel instant.
(window.requestIdleCallback || setTimeout)(() => loadItems().catch(() => {}));

// Service worker (production only): app shell + data precached for offline use.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
