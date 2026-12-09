import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [
    react(),
    // Service worker: precaches the app shell, code, fonts and photos so repeat visits load from the device
    // (and the demo keeps working with no connection). New deploys are picked up automatically.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // registered from main.tsx once the page is idle
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webp,woff2}'],
        // non-Latin font subsets and the spreadsheet library are fetched on demand instead (runtime cache below)
        globIgnores: ['**/*-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2', '**/xlsx-*.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/assets\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // hashed build files never change → cache-first
            urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: { cacheName: 'assets', expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname.startsWith('/avatars/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'avatars', expiration: { maxEntries: 80 } },
          },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-dom/client', 'three', '@react-three/fiber', '@react-three/drei', '@react-three/postprocessing', 'postprocessing', 'framer-motion', 'gsap', 'gsap/ScrollTrigger', 'lenis', 'recharts', 'zustand', 'i18next', 'react-i18next', '@tanstack/react-virtual', 'xlsx'],
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          motion: ['framer-motion', 'gsap', 'lenis'],
        },
      },
    },
  },
});
