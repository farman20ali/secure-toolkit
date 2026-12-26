/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const repoName = 'secure-toolkit'

export default defineConfig(({ mode }) => {
  // Tauri builds serve from '/', whereas GitHub Pages serves from '/secure-toolkit/'
  const isTauri = Boolean(process.env.TAURI_ENV_PLATFORM)
  const customBase = process.env.VITE_BASE_PATH
  const base = customBase ?? (isTauri ? '/' : mode === 'production' ? `/${repoName}/` : '/')

  return {
    base,
    clearScreen: false,
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        // Forward /api/* to the local SMTP relay server so the browser
        // never has to make a cross-origin request to port 3001.
        '/api': {
          target: 'http://127.0.0.1:3001',
          changeOrigin: true,
        },
      },
    },
    envPrefix: ['VITE_', 'TAURI_ENV_'],
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
    },
  }
})
