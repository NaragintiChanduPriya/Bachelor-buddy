import { fileURLToPath, URL } from 'node:url'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  // The one .env file (plus the shell's environment, which wins). The '' prefix also loads
  // non-VITE_ keys like API_PROXY_TARGET; those are only used here, never bundled.
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), '')

  /** The backend (../bachelorbuddy-backend: `uv run uvicorn app.main:app --port 8000`). */
  const apiProxy = {
    target: env.API_PROXY_TARGET || 'http://localhost:8000',
    changeOrigin: true,
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    // `/api` goes to the FastAPI backend in dev and preview, so the browser sees one origin.
    server: { port: 5173, open: false, proxy: { '/api': apiProxy } },
    preview: { proxy: { '/api': apiProxy } },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            query: ['@tanstack/react-query'],
            charts: ['recharts'],
            motion: ['framer-motion'],
            forms: ['react-hook-form', '@hookform/resolvers', 'zod'],
            icons: ['lucide-react'],
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      exclude: ['**/node_modules/**', '**/e2e/**', '**/dist/**'],
    },
  }
})
