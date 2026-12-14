import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'icon.svg',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png'
        ],
        manifest: {
          id: './',
          name: 'महावितरण 33/11 kV सरतोडी उपकेंद्र (284619)',
          short_name: 'Sartodi Grid',
          description:
            '33/11 kV सरतोडी उपकेंद्र (284619) साठी सिंगल लाईन डायग्राम (SLD), उपकरण नेमप्लेट्स, दैनिक ट्रिपिंग, लॉस कॅल्क्युलेशन, Min-Max, हजेरी पत्रक व अधिकृत मासिक PDF अहवाल.',
          lang: 'mr',
          dir: 'ltr',
          theme_color: '#0f2952',
          background_color: '#0b1f44',
          display: 'standalone',
          display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
          orientation: 'any',
          start_url: './',
          scope: './',
          prefer_related_applications: false,
          categories: ['utilities', 'productivity', 'business'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any'
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ],
          shortcuts: [
            {
              name: 'सिंगल लाईन डायग्राम (SLD)',
              short_name: 'SLD',
              description: '33/11 kV लाईव्ह सिंगल लाईन डायग्राम पहा',
              url: './?view=sld',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }]
            },
            {
              name: 'दैनिक लॉस (10 मीटर्स)',
              short_name: 'दैनिक लॉस',
              description: 'दररोजचे 10 मीटर्स रीडिंग व लॉस % नोंदवा',
              url: './?view=dlosses',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }]
            },
            {
              name: 'ट्रिपिंग / ब्रेकडाउन रजिस्टर',
              short_name: 'ट्रिपिंग',
              description: 'दैनिक ट्रिपिंग व शटडाऊन नोंदी पहा',
              url: './?view=tripping',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }]
            },
            {
              name: 'मासिक हजेरी व ड्युटी चार्ट',
              short_name: 'हजेरी',
              description: 'मासिक हजेरी, ड्युटी चार्ट व नाईट शिफ्ट PDF',
              url: './?view=attendance',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }]
            }
          ]
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2}'],
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365
                },
                cacheableResponse: {
                  statuses: [0, 200]
                }
              }
            }
          ]
        },
        devOptions: {
          enabled: true,
          type: 'module'
        }
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.')
      }
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {}
    }
  };
});
