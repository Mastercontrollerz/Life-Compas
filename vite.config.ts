/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// base './' zodat de app ook in een submap of als los bestand werkt.
export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Kompas',
        short_name: 'Kompas',
        description: 'Rustig kiezen wat je nu doet, in balans.',
        lang: 'nl',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#15171C',
        theme_color: '#15171C',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallbackDenylist: [/^\/api\//], importScripts: ['notify-sw.js'] }
    })
  ],
  // Tijdens ontwikkelen: de API van de Kompas-server (node server/server.mjs, poort 8799).
  server: { proxy: { '/api': 'http://localhost:8799' } },
  preview: { proxy: { '/api': 'http://localhost:8799' } },
  test: { include: ['tests/**/*.test.ts', 'server/**/*.test.mjs'] }
});
