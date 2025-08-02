import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@/components': resolve(__dirname, 'src/components'),
      '@/services': resolve(__dirname, 'src/services'),
      '@/types': resolve(__dirname, 'src/types'),
      '@/utils': resolve(__dirname, 'src/utils'),
      '@/styles': resolve(__dirname, 'src/styles'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      external: [
        'fs',
        'path',
        'playwright',
        'child_process',
        'os',
        'crypto',
        'util',
        'stream',
        'events',
        'net',
        'tls',
        'http',
        'https',
        'url',
        'zlib',
        'buffer',
        'assert',
        'dns',
        'readline',
        'inspector',
        'async_hooks',
        'http2',
        'tty',
        'constants'
      ]
    }
  },
  server: {
    port: 3000,
    open: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
  },
})