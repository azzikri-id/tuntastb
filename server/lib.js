// Fungsi bersama untuk Pages Functions di folder functions/.

/** "Hari ini" di demo dikunci supaya data selalu konsisten (sama dengan TODAY di frontend). */
export const HARI_INI = '2026-12-14'
export const PETUGAS_DEMO = 'PTG-01'

const SESI_RE = /^[a-z0-9-]{8,64}$/i

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

export function gagal(status, pesan) {
  return json({ ok: false, pesan }, status)
}

/** Sesi demo: id acak dari browser pengunjung. Hanya huruf, angka, dan tanda hubung. */
export function cekSesi(sesi) {
  return typeof sesi === 'string' && SESI_RE.test(sesi) ? sesi : null
}

/** Membaca body JSON dengan batas ukuran supaya endpoint tidak bisa diisi data besar. */
export async function bacaJSON(request, maks = 2048) {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) return null
  const teks = await request.text()
  if (teks.length > maks) return null
  try {
    return JSON.parse(teks)
  } catch {
    return null
  }
}

/**
 * Data pengunjung demo (sesi_demo terisi) dihapus setelah 7 hari supaya database tidak terus membesar.
 * Dijalankan sesekali saja (kira-kira 1 dari 20 penulisan), bukan di setiap permintaan.
 */
export function bersihkanSesiLama(db) {
  if (Math.random() > 0.05) return []
  const batas = `strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days')`
  return [
    db.prepare(`DELETE FROM verifikasi WHERE sesi_demo IS NOT NULL AND dibuat_pada < ${batas}`),
    db.prepare(`DELETE FROM tindak_lanjut WHERE sesi_demo IS NOT NULL AND dibuat_pada < ${batas}`),
    ...hapusPasien(db, `sesi_demo IS NOT NULL AND dibuat_pada < ${batas}`),
  ]
}

/** Hapus pasien yang memenuhi kondisi beserta semua data miliknya (anak dulu, baru pasien). */
export function hapusPasien(db, kondisi, ...ikat) {
  const pilih = `SELECT id FROM pasien WHERE ${kondisi}`
  const anak = ['dosis_harian', 'pmo', 'faktor_risiko', 'jadwal', 'aktivitas', 'tindak_lanjut']
  return [
    ...anak.map((t) => db.prepare(`DELETE FROM ${t} WHERE pasien_id IN (${pilih})`).bind(...ikat)),
    db.prepare(`DELETE FROM pasien WHERE ${kondisi}`).bind(...ikat),
  ]
}

/** Batas data per sesi demo. */
export const MAKS_TINDAKAN_PER_SESI = 300
export const MAKS_PASIEN_PER_SESI = 20

export function tambahHari(iso, n) {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}
