import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    react({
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
    proxy: (() => {
      const backendUrl = process.env.BACKEND_URL ?? 'http://localhost:8000';
      const backendWsUrl = backendUrl.replace(/^http/, 'ws');
      return {
        '/api': { target: backendUrl, changeOrigin: true, secure: false },
        '/avatars': { target: backendUrl, changeOrigin: true, secure: false },
        '/ws': { target: backendWsUrl, ws: true },
      };
    })(),
    watch: {
      usePolling: true,
    },
    hmr: {
      protocol: 'ws',
      overlay: true,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          router: ['react-router-dom'],
        },
      },
    },
  },
});
