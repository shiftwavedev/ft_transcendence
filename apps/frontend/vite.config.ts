import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react({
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
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      '/avatars': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
      // Proxy WebSocket to backend
      '/ws': {
        target: 'ws://localhost:8000',
        ws: true, // ← Importante: habilita proxy de WebSocket
      },
    },
    watch: {
      usePolling: true,
    },
    hmr: {
      protocol: 'ws',
      // Use 'auto' for host to work with both localhost and network IPs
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
