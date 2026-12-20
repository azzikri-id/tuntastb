import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AppNyata from './AppNyata'
import '../styles/huruf.css'
import '../styles/tokens.css'
import '../styles/base.css'
import '../styles/blister.css'
import '../styles/phone.css'
import '../styles/staff.css'
import '../styles/mobile.css'
import '../styles/forms.css'
import '../styles/app.css'
import '../styles/lebar.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppNyata />
  </StrictMode>,
)

// /app-sw.js hanya ada di hasil build (npm run dev:full), tidak di `npm run dev`
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/app-sw.js', { scope: '/app' })
      // berkas yang sudah terunduh sebelum service worker aktif ikut disimpan, supaya kunjungan pertama pun bisa dibuka tanpa sinyal
      setTimeout(async () => {
        const c = await caches.open('ttb-app-1')
        for (const { name } of performance.getEntriesByType('resource')) {
          const u = new URL(name)
          if (u.origin === location.origin && u.pathname.startsWith('/assets/') && !(await c.match(name))) await c.add(name).catch(() => {})
        }
      }, 4000)
    } catch (e) {
      console.warn('Service worker tidak aktif:', e)
    }
  })
}
