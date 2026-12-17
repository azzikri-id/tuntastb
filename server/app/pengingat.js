// Pengingat minum obat, dijalankan tiap 10 menit oleh Worker terjadwal (pekerja/pengingat.js).
import { jamWIB, masaTahan, tanggalWIB } from '../../src/data/harian.js'
import { MAKS_KIRIM, beriTahu } from './notif.js'

const JEDA_PMO = 120 // menit sesudah jadwal, PMO ikut diberi tahu
const TENGGANG = 29 // jadwal yang meleset kurang dari setengah jam tetap terkirim

const menit = (jam) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3, 5))

/**
 * Siapa yang perlu diingatkan sekarang. Fungsi murni supaya bisa diuji.
 * pasien: [{ id, nama, jam_pengingat, ingatkan_pmo, akun_pasien, akun_pmo }] yang belum minum obat hari ini dan tidak sedang ditahan.
 */
export function susunPengingat(pasien, kini) {
  const sekarang = menit(jamWIB(kini))
  const hariIni = tanggalWIB(kini)
  const pas = (target) => sekarang >= target && sekarang - target <= TENGGANG
  const pesan = []
  for (const p of pasien) {
    const jadwal = menit(p.jam_pengingat)
    const judul = p.puskesmas
    if (p.akun_pasien && pas(jadwal)) {
      pesan.push({ akunId: p.akun_pasien, judul, isi: `Waktunya rutinitas jam ${p.jam_pengingat}.`, ke: '/pasien', kunci: `ingat:${hariIni}:1` })
    }
    // jadwal malam: pengingat kedua tidak boleh lewat tengah malam
    const kedua = Math.min(jadwal + JEDA_PMO, 23 * 60)
    if (pas(kedua)) {
      if (p.akun_pasien) pesan.push({ akunId: p.akun_pasien, judul, isi: 'Rutinitas hari ini belum tercatat. Masih ada waktu.', ke: '/pasien', kunci: `ingat:${hariIni}:2` })
      if (p.akun_pmo && p.ingatkan_pmo)
        pesan.push({ akunId: p.akun_pmo, judul, isi: `${p.nama.split(' ')[0]} belum menyelesaikan rutinitas hari ini. Coba ditemani, ya.`, ke: '/pmo', kunci: `ingat:${hariIni}:pmo` })
    }
  }
  return pesan
}

export async function jalankanPengingat(env, kini = new Date()) {
  const db = env.DB_APP
  const hariIni = tanggalWIB(kini)
  const [pasien, tahan, sudah] = await db.batch([
    db
      .prepare(
        `SELECT p.id, p.nama, p.jam_pengingat, p.ingatkan_pmo, k.nama AS puskesmas,
                (SELECT id FROM akun WHERE pasien_id = p.id AND peran = 'pasien' AND aktif = 1 AND sandi_hash IS NOT NULL) AS akun_pasien,
                (SELECT id FROM akun WHERE pasien_id = p.id AND peran = 'pmo' AND aktif = 1 AND sandi_hash IS NOT NULL) AS akun_pmo
         FROM pasien p JOIN puskesmas k ON k.id = p.puskesmas_id
         WHERE p.ditutup IS NULL AND p.tanggal_mulai <= ?1
           AND NOT EXISTS (SELECT 1 FROM dosis d WHERE d.pasien_id = p.id AND d.tanggal = ?1 AND d.keputusan IS NOT 'rekam_ulang')`,
      )
      .bind(hariIni),
    db.prepare(
      `SELECT pasien_id, jenis, isi, dibuat_pada FROM peristiwa
       WHERE jenis = 'dokter' OR (jenis = 'keluhan' AND json_extract(isi, '$.tingkat') = 'berat') ORDER BY dibuat_pada, id`,
    ),
    db.prepare(`SELECT akun_id, kunci FROM notif WHERE kunci LIKE ?`).bind(`ingat:${hariIni}:%`),
  ])
  const per = Map.groupBy(tahan.results, (r) => r.pasien_id)
  const perlu = pasien.results.filter((p) => {
    const e = (per.get(p.id) ?? []).map((r) => ({ jenis: r.jenis, at: r.dibuat_pada, ...JSON.parse(r.isi) }))
    return !masaTahan(e)(hariIni) // pasien yang obatnya ditahan tidak diingatkan
  })
  // paket gratis hanya boleh 50 permintaan keluar sekali jalan: sisanya terkirim 10 menit lagi, masih dalam tenggang
  const terkirim = new Set(sudah.results.map((n) => `${n.akun_id}|${n.kunci}`))
  const pesan = susunPengingat(perlu, kini)
    .filter((p) => !terkirim.has(`${p.akunId}|${p.kunci}`))
    .slice(0, MAKS_KIRIM)
  await beriTahu(env, db, pesan)
  // bersih-bersih sekali sehari
  if (jamWIB(kini).startsWith('02.0')) {
    const lama = (hari) => new Date(kini.getTime() - hari * 864e5).toISOString()
    await db.batch([
      db.prepare(`DELETE FROM notif WHERE dibuat_pada < ?`).bind(lama(14)),
      db.prepare(`DELETE FROM sesi_masuk WHERE kedaluwarsa < ?`).bind(kini.toISOString()),
      db.prepare(`DELETE FROM kode_aktivasi WHERE kedaluwarsa < ?`).bind(kini.toISOString()),
      db.prepare(`DELETE FROM percobaan WHERE sampai < ?`).bind(kini.toISOString()),
      db.prepare(`DELETE FROM jejak WHERE dibuat_pada < ?`).bind(lama(730)),
      db.prepare(`UPDATE dosis SET video_kunci = NULL WHERE video_kunci IS NOT NULL AND diterima_pada < ?`).bind(lama(8)),
    ])
  }
  return pesan.length
}
