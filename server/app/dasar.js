// Alat bersama untuk API sistem asli (/api/app/*).
export { json, gagal, bacaJSON } from '../lib.js'

/** Galat yang pesannya boleh dibaca pengguna. */
export class Tolak extends Error {
  constructor(status, pesan, galat) {
    super(pesan)
    this.status = status
    this.galat = galat
  }
}

/** Baca body JSON atau tolak. */
export async function isiBody(request, maks = 4096) {
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) throw new Tolak(400, 'Data harus berupa JSON.')
  const teks = await request.text()
  if (teks.length > maks) throw new Tolak(413, 'Data terlalu besar.')
  try {
    const isi = JSON.parse(teks)
    if (isi && typeof isi === 'object' && !Array.isArray(isi)) return isi
  } catch {
    /* ditolak di bawah */
  }
  throw new Tolak(400, 'Data tidak terbaca.')
}

export const jejak = (db, akunId, aksi, sasaran = null) =>
  db.prepare(`INSERT INTO jejak (akun_id, aksi, sasaran, dibuat_pada) VALUES (?, ?, ?, ?)`).bind(akunId, aksi, sasaran, new Date().toISOString())

/** Tandai bahwa data puskesmas berubah, supaya dasbor yang sedang terbuka memuat ulang. */
export const naikkanVersi = (db, puskesmasId) => db.prepare(`UPDATE puskesmas SET versi = versi + 1 WHERE id = ?`).bind(puskesmasId)

export const teks = (v, maks) => (typeof v === 'string' ? v.trim().slice(0, maks) : '')
