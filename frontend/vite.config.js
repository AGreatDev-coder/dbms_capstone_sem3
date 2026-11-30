import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const backendTarget = process.env.VITE_BACKEND_URL || 'http://127.0.0.1:5001';

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          icons: ['lucide-react'],
        },
      },
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': { target: backendTarget, changeOrigin: true },
      '/auth': { target: backendTarget, changeOrigin: true },
      '/blood-requests': { target: backendTarget, changeOrigin: true },
      '/blood-bank': { target: backendTarget, changeOrigin: true },
      '/hospitals': { target: backendTarget, changeOrigin: true },
      '/donors': { target: backendTarget, changeOrigin: true },
      '/patients': { target: backendTarget, changeOrigin: true },
      '/camps': { target: backendTarget, changeOrigin: true },
      '/organ': { target: backendTarget, changeOrigin: true },
      '/dashboard': { target: backendTarget, changeOrigin: true },
      '/sql-lab': { target: backendTarget, changeOrigin: true },
      '/dbms-lab': { target: backendTarget, changeOrigin: true },
      '/health': { target: backendTarget, changeOrigin: true },
    },
  },
});
