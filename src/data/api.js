// Klien untuk API Pages Functions (functions/api/*).
import { hydrate } from './patients'

const KUNCI_SESI = 'tuntastb-sesi'

/**
 * Setiap pengunjung demo mendapat id sesi acak yang disimpan di browser.
 * Perubahan (verifikasi, tindak lanjut) disimpan dengan id ini, jadi tetap ada setelah
 * halaman dimuat ulang tanpa mengubah tampilan pengunjung lain.
 */
export function sesiDemo() {
  try {
    let s = localStorage.getItem(KUNCI_SESI)
    if (!s) {
      s = crypto.randomUUID?.() ?? `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(KUNCI_SESI, s)
    }
    return s
  } catch {
    return 'tanpa-penyimpanan'
  }
}

const pad = (n) => String(n).padStart(2, '0')
const jamLokal = (iso) => {
  const d = new Date(iso)
  return `${pad(d.getHours())}.${pad(d.getMinutes())}`
}

export async function ambilPasien() {
  // `npm run dev` hanya menjalankan Vite (tanpa Functions); pakai `npm run dev:full` untuk API + D1 lokal
  if (import.meta.env.DEV) throw new Error('API tidak dijalankan di mode dev')
  const r = await fetch(`/api/pasien?sesi=${encodeURIComponent(sesiDemo())}`, {
    headers: { accept: 'application/json' },
  })
  // tanpa Functions (mis. hosting statis biasa) jawabannya index.html: anggap API tidak tersedia
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('application/json')) {
    throw new Error('API tidak tersedia')
  }
  const { pasien } = await r.json()
  const list = pasien.map(hydrate).sort((a, b) => b.score - a.score)
  const handled = {}
  for (const p of list) if (p.handled) handled[p.id] = { action: p.handled.action, time: jamLokal(p.handled.at) }
  return { pasien: list, handled }
}

async function kirim(path, body) {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sesi: sesiDemo(), ...body }),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok || !data.ok) {
    const e = new Error(data.pesan ?? `Gagal (${r.status})`)
    e.galat = data.galat
    throw e
  }
  return data
}

export const simpanVerifikasi = (pasienId, keputusan) => kirim('/api/verifikasi', { pasienId, keputusan })
export const simpanTindakLanjut = (pasienId, jenis, catatan) =>
  kirim('/api/tindak-lanjut', { pasienId, jenis, catatan })
export const aturUlangDemo = () => kirim('/api/demo/reset', {})
export const daftarkanPasien = (data) => kirim('/api/pasien', data)
