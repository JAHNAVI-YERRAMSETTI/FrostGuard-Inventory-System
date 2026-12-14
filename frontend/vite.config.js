import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The dev server proxies /api and /uploads to the Spring Boot backend so the app also works
// from a phone on the same Wi-Fi (http://<laptop-ip>:5173). Change VITE_BACKEND_URL in .env
// if the backend runs on a different port.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.VITE_BACKEND_URL || 'http://localhost:2017';
  return {
    plugins: [react()],
    server: {
      port: Number(env.VITE_PORT || 5173),
      host: true,
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/uploads': { target: backend, changeOrigin: true },
      },
    },
    preview: { port: 4173, host: true },
    build: { chunkSizeWarningLimit: 1600 },
  };
});
