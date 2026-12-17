// Berjalan sebelum semua endpoint demo /api/*: tolak metode atau alamat yang tidak dikenal dengan JSON,
// supaya permintaan yang salah tidak jatuh ke index.html milik frontend.
import { gagal } from '../../server/lib.js'

const RUTE = {
  '/api/pasien': ['GET', 'POST'],
  '/api/peristiwa': ['POST'],
  '/api/verifikasi': ['POST'],
  '/api/tindak-lanjut': ['POST'],
  '/api/demo/reset': ['POST'],
}

export async function onRequest({ request, next }) {
  const { pathname } = new URL(request.url)
  if (pathname.startsWith('/api/app/')) return next() // sistem asli punya pemeriksaan sendiri di server/app/rute.js
  const metode = RUTE[pathname.replace(/\/$/, '')]
  if (!metode) return gagal(404, 'Endpoint tidak ditemukan.')
  if (!metode.includes(request.method)) {
    const res = gagal(405, `Gunakan ${metode.join(' atau ')}.`)
    res.headers.set('allow', metode.join(', '))
    return res
  }
  return next()
}
