/**
 * Vite configuration for moviCast React app.
 * Serves as both browser client dev server and Electron renderer source.
 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          livekit: ['livekit-client'],
        },
      },
    },
  },
});
