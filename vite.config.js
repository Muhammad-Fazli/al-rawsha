import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// Absolute base: with clean URLs (/learn/1/1) relative asset paths would break on deep links. For a sub-folder build set VITE_BASE=/folder/.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [
    preact(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeManifestIcons: false, // icons already match globPatterns below
      manifest: {
        id: '/',
        name: 'الروشه — لهجه لبنانی',
        short_name: 'الروشه',
        description: 'آموزش لهجه لبنانی برای فارسی‌زبانان؛ درس، واژه، گرامر و فلش‌کارت — حتی بدون اینترنت.',
        lang: 'fa',
        dir: 'rtl',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#F8F7F4',
        theme_color: '#1F4E96',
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
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Future API / remote data: network first, fall back to last cached copy.
            urlPattern: ({ url }) => url.pathname.includes('/api/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'api', networkTimeoutSeconds: 4, expiration: { maxEntries: 200 } },
          },
          {
            // Recorded pronunciation: not precached (≈15 MB+); each clip is kept after its first play.
            urlPattern: ({ url }) => /\/audio\/(?:[^/]+\/)?[^/]+\.mp3$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'audio', expiration: { maxEntries: 3000 }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: { cacheName: 'images', expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 60 } },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  build: {
    target: 'es2020',
    cssCodeSplit: true,
  },
});
