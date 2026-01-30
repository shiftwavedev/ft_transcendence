import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load env variables
  const env = loadEnv(mode, process.cwd(), '');
  const backendUrl = env.VITE_BACKEND_URL || 'http://100.106.46.88:8000';
  const backendWsUrl = backendUrl.replace('http://', 'ws://').replace('https://', 'wss://');

  return {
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
          target: backendUrl,
          changeOrigin: true,
          secure: false,
        },
        '/avatars': {
          target: backendUrl,
          changeOrigin: true,
          secure: false,
        },
        // Proxy WebSocket to backend
        '/ws': {
          target: backendWsUrl,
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
  };
});
