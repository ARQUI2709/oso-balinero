import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/oso-balinero/',
  build: { chunkSizeWarningLimit: 900 },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,png,ico,woff2}'],
      },
      manifest: {
        name: 'Oso Balinero',
        short_name: 'Oso Balinero',
        description: 'Un oso de anteojos baja la loma en carro de balineras.',
        lang: 'es-CO',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#2f9be0',
        theme_color: '#2f9be0',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icono-adaptable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
});
