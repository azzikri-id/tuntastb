// Fungsi bersama untuk Pages Functions di folder functions/.

/** "Hari ini" di demo dikunci supaya data selalu konsisten (sama dengan TODAY di frontend). */
export const HARI_INI = '2026-12-14'
export const PETUGAS_DEMO = 'PTG-01'
export const DOKTER_DEMO = 'PTG-02'
export const KADER_DEMO = 'PTG-03'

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
  return hapusSesi(db, `sesi_demo IS NOT NULL AND dibuat_pada < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-7 days')`)
}

/** Tabel yang diisi pengunjung demo. "pasien" terakhir: data turunannya ikut terhapus lewat ON DELETE CASCADE. */
const TABEL_SESI = [
  'verifikasi',
  'tindak_lanjut',
  'laporan_dosis',
  'laporan_keluhan',
  'kunjungan_rumah',
  'skrining_kontak',
  'kontak_serumah',
  'keputusan_dokter',
  'hasil_dahak',
  'hasil_akhir',
  'pesan',
  'pengingat',
  'pasien',
]

/** Hapus semua baris milik sesi yang memenuhi kondisi. */
export function hapusSesi(db, kondisi, ...ikat) {
  return TABEL_SESI.map((t) => db.prepare(`DELETE FROM ${t} WHERE ${kondisi}`).bind(...ikat))
}

/** Pasien yang boleh dilihat sesi ini, beserta jumlah catatan sesi. null kalau tidak ada. */
export function pasienTerlihat(db, id, sesi) {
  const hitung = TABEL_SESI.slice(0, -1).map((t) => `(SELECT count(*) FROM ${t} WHERE sesi_demo = ?2)`)
  return db
    .prepare(
      `SELECT id, tanggal_mulai, hasil_tes, ${hitung.join(' + ')} AS jumlah
       FROM pasien WHERE id = ?1 AND (sesi_demo IS NULL OR sesi_demo = ?2)`,
    )
    .bind(id, sesi)
    .first()
}

/** Batas data per sesi demo. */
export const MAKS_PERISTIWA_PER_SESI = 500
export const MAKS_PASIEN_PER_SESI = 20

export function tambahHari(iso, n) {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}
export const selisihHari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5)
