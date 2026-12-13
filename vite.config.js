import { defineConfig, loadEnv } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { APP_PATH, DOWNLOAD_PATH } from './src/lib/paths.js';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// The public address of the site (canonical and og:url in the HTML pages). Set VITE_SITE_URL for another domain.
const DEFAULT_SITE_URL = 'https://raouche.ir';
const siteUrl = (mode) => (loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

// Path tokens in the HTML pages, plus deep links in dev / preview (production does this in public/.htaccess).
function appPaths(site) {
  const rewrite = (req, _res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      const [pathname, query = ''] = (req.url || '').split('?');
      const rest = (u) => (query ? u + '?' + query : u);
      if ((pathname === APP_PATH || pathname.startsWith(APP_PATH + '/')) && !/\.[a-z0-9]+$/i.test(pathname)) {
        req.url = rest(APP_PATH + '/index.html');
      } else if (pathname === DOWNLOAD_PATH.replace(/\/$/, '')) {
        req.url = rest(DOWNLOAD_PATH + 'index.html');
      } else if (pathname === '/blog' || pathname === '/blog/') {
        req.url = rest('/blog/index.html');
      }
    }
    next();
  };
  return {
    name: 'app-paths',
    // `pre`: partials are pasted in first, so their tokens, scripts and assets are processed like the page's own.
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/<!--\s*@include\s+([\w-]+)\s*-->/g, (_, name) => readFileSync(here(`./src/site/partials/${name}.html`), 'utf8'))
          .replaceAll('%SITE_URL%', site)
          .replaceAll('%APP_PATH%', APP_PATH)
          .replaceAll('%DOWNLOAD_PATH%', DOWNLOAD_PATH),
    },
    // Block bodies: a returned value would be taken as a post-middleware hook.
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

// Workbox cache caps (entries). Audio: the clips (public/audio, ~16k in all) are cached as they are played; this keeps
// the 3000 most recently played, which bounds the storage a device spends. It is a storage budget, not a count of clips.
const API_CACHE_ENTRIES = 200;
const AUDIO_CACHE_ENTRIES = 3000;
const IMAGE_CACHE_ENTRIES = 120;
const IMAGE_CACHE_MAX_AGE_S = 60 * 60 * 24 * 60; // 60 days

// Absolute base: with clean URLs (/learn/1/1) relative asset paths would break on deep links. For a sub-folder build set VITE_BASE=/folder/.
// A production build must talk to the live API. A leftover localhost URL (e.g. from .env.production.local) used to ship
// silently, so every login/logout then failed with "check your internet". Preview builds opt in with `--mode preview`.
function liveApiGuard(mode) {
  if (mode !== 'production') return { name: 'live-api-guard' };
  const url = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL || '';
  const bad = !/^https:\/\//.test(url) || /\/\/(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(url);
  return {
    name: 'live-api-guard',
    buildStart() {
      if (bad) {
        throw new Error(
          `VITE_API_URL for a production build must be the live https API (got "${url || 'empty'}"). ` +
            'Set it in .env.production; for a local preview run "npm run build:preview" instead.'
        );
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: process.env.VITE_BASE || '/',
  plugins: [
    liveApiGuard(mode),
    appPaths(siteUrl(mode)),
    preact(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      scope: '/', // lets /download/ be installable; navigations outside the app are never answered from cache (see navigateFallbackAllowlist)
      includeManifestIcons: false, // icons already match globPatterns below
      manifest: {
        id: '/',
        name: 'الروشه — لهجه لبنانی',
        short_name: 'الروشه',
        description: 'آموزش لهجه لبنانی برای فارسی‌زبانان؛ درس، واژه، گرامر و فلش‌کارت — حتی بدون اینترنت.',
        lang: 'fa',
        dir: 'rtl',
        start_url: `${APP_PATH}/`,
        scope: '/', // the download page, which offers the install, lives outside /app/
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F8F7F4',
        theme_color: '#1F7A57',
        categories: ['education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // App shell, hashed JS/CSS, fonts, icons and the (bundled) course data are all precached:
        // the whole course works offline after the first visit.
        // (manifest + its icons are added by the plugin itself)
        globPatterns: ['**/*.{html,js,css,woff2,svg,png,webp,json}'],
        // Take control on the very first visit, so the app works offline without a reload.
        clientsClaim: true,
        skipWaiting: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'app/index.html',
        // Only app routes get the app shell; the landing and download pages are never answered by it.
        navigateFallbackAllowlist: [new RegExp('^' + APP_PATH + '(/|$)')],
        // Landing/download pages and release.json must never be served stale from the precache
        // (release.json is edited on the server without a rebuild).
        globIgnores: ['index.html', 'download/**', 'release.json', 'downloads/**'],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Future API / remote data: network first, fall back to last cached copy.
            urlPattern: ({ url }) => url.pathname.includes('/api/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'api', networkTimeoutSeconds: 4, expiration: { maxEntries: API_CACHE_ENTRIES } },
          },
          {
            // Recorded pronunciation: not precached (≈15 MB+); each clip is kept after its first play.
            urlPattern: ({ url }) => /\/audio\/(?:[^/]+\/)?[^/]+\.mp3$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'audio', expiration: { maxEntries: AUDIO_CACHE_ENTRIES }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: { cacheName: 'images', expiration: { maxEntries: IMAGE_CACHE_ENTRIES, maxAgeSeconds: IMAGE_CACHE_MAX_AGE_S } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    rollupOptions: {
      input: { landing: here('index.html'), download: here('download/index.html'), blog: here('blog/index.html'), app: here('app/index.html') },
    },
  },
}));
