// Service worker aplikasi /app: membuka aplikasi tanpa sinyal, menampilkan pemberitahuan, dan mengirim antrean di belakang layar.
// Jawaban /api tidak pernah disimpan di cache. Dibangun terpisah menjadi /app-sw.js (vite.sw.config.js).
import { isiAntrean, kirimAntrean } from './antrean'
import { panggil } from './panggil'

const CACHE = 'ttb-app-1'
const AWAL = '/app'

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CACHE).then((c) => c.add(AWAL)).catch(() => {}))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((semua) => Promise.all(semua.filter((k) => k.startsWith('ttb-app-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** Halaman: yang terbaru kalau ada sinyal, kalau tidak (atau lebih dari 4 detik) yang tersimpan. */
async function halaman(request) {
  const c = await caches.open(CACHE)
  try {
    const r = await fetch(request, { signal: AbortSignal.timeout?.(4000) })
    if (r.ok) await c.put(AWAL, r.clone())
    return r
  } catch {
    return (await c.match(AWAL)) ?? Response.error()
  }
}
/** Berkas hasil build punya hash di namanya, jadi yang tersimpan selalu cocok. */
async function berkas(request) {
  const c = await caches.open(CACHE)
  const ada = await c.match(request)
  if (ada) return ada
  const r = await fetch(request)
  if (r.ok) {
    await c.put(request, r.clone())
    // sisa build lama dibuang supaya cache tidak menumpuk
    const semua = await c.keys()
    if (semua.length > 60) await Promise.all(semua.slice(0, semua.length - 60).map((k) => (new URL(k.url).pathname === AWAL ? null : c.delete(k))))
  }
  return r
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return
  if (e.request.mode === 'navigate') e.respondWith(halaman(e.request))
  else if (u.pathname.startsWith('/assets/')) e.respondWith(berkas(e.request))
})

/* ---------- pemberitahuan ---------- */

const tampil = (n) =>
  self.registration.showNotification(n.judul, {
    body: n.isi,
    tag: n.id ? `ttb-${n.id}` : 'ttb',
    icon: '/ikon-192.png',
    badge: '/ikon-kecil.png',
    data: { ke: n.ke ?? '' },
  })

self.addEventListener('push', (e) => {
  e.waitUntil(
    panggil('notif')
      .then(({ notif }) => notif)
      .catch(() => [])
      // browser mewajibkan setiap ketukan menampilkan sesuatu
      .then((list) => Promise.all((list.length ? list : [{ judul: 'Ada kabar baru', isi: 'Buka aplikasi untuk melihatnya.' }]).map(tampil))),
  )
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const tujuan = `/app#${e.notification.data?.ke || '/'}`
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (jendela) => {
      const ada = jendela.find((w) => new URL(w.url).pathname.startsWith('/app'))
      if (!ada) return self.clients.openWindow(tujuan)
      await ada.focus()
      ada.postMessage({ ke: e.notification.data?.ke ?? '' })
    }),
  )
})

/* ---------- kiriman yang tertahan ---------- */

self.addEventListener('sync', (e) => {
  if (e.tag !== 'antrean') return
  e.waitUntil(
    (async () => {
      const [pertama] = await isiAntrean()
      if (!pertama) return
      await kirimAntrean(pertama.akunId)
      const sisa = await isiAntrean()
      if (sisa.some((x) => x.akunId === pertama.akunId)) throw new Error('belum terkirim') // browser mencoba lagi nanti
      for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage({ antrean: true })
    })(),
  )
})
