import { defineConfig } from 'vite'

// Service worker dibangun sendiri menjadi satu berkas dengan nama tetap: dist/app-sw.js
export default defineConfig({
  publicDir: false,
  build: {
    emptyOutDir: false,
    rollupOptions: {
      input: 'src/app/sw.js',
      output: { format: 'iife', entryFileNames: 'app-sw.js' },
    },
  },
})
