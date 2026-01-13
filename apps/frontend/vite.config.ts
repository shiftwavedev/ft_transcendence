import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react({
      // Fast Refresh pour le développement
      fastRefresh: true,
      // JSX runtime automatique (pas besoin d'importer React)
      jsxRuntime: 'automatic',
      // Babel plugins si nécessaire (pour l'instant aucun)
      babel: {
        plugins: [],
      },
    }),
    tailwindcss(),
  ],
  root: '.',
  server: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true,
    watch: {
      usePolling: true,
    },
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      clientPort: 3000,
      overlay: true, // Afficher les erreurs en overlay
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: true, // Pour le debugging en production
    rollupOptions: {
      output: {
        manualChunks: {
          // Séparer les vendors pour le cache
          react: ['react', 'react-dom'],
          router: ['react-router-dom'],
        },
      },
    },
  },
});
