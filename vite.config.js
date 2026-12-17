import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // dua halaman: "/" untuk landing dan demo, "/app" untuk sistem asli
      input: { index: 'index.html', app: 'app.html' },
    },
  },
})
