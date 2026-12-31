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
    resolve: {
      dedupe: ['react', 'react-dom', 'react-router-dom'],
    },
    optimizeDeps: {
      // Pre-bundle all frontend & lazy-tool dependencies upfront so navigating
      // to lazy routes in dev never triggers a mid-session browserHash bump
      // that loads a second copy of React.
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-router-dom',
        '@noble/hashes/hmac.js',
        '@noble/hashes/legacy.js',
        '@noble/hashes/sha2.js',
        '@noble/hashes/sha3.js',
        '@scure/bip39',
        '@scure/bip39/wordlists/english.js',
        '@tauri-apps/api/core',
        '@zxing/library',
        'bcryptjs',
        'js-yaml',
        'jsbarcode',
        'jsqr',
        'otpauth',
        'qrcode',
        'smol-toml',
      ],
    },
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
