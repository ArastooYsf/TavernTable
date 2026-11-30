import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './', // relative paths so the build also works from a sub-path, a zip, or the Capacitor/Tauri shells
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2,json}'] }, // precache everything: offline-first
      manifest: {
        name: 'TavernTable', short_name: 'TavernTable', start_url: '.', display: 'standalone',
        background_color: '#0e1512', theme_color: '#1f5f4a',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
    }),
  ],
});
