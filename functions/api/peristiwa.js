// POST /api/peristiwa  { sesi, pasienId, jenis, data }
// Satu pintu untuk semua catatan dari aplikasi pasien, PMO, kader, petugas, dan dokter.
// Aturan validasi tiap jenis ada di src/data/peristiwa.js, pemetaan ke tabel di server/peristiwa.js.
import {
  HARI_INI,
  MAKS_PERISTIWA_PER_SESI,
  bacaJSON,
  bersihkanSesiLama,
  cekSesi,
  gagal,
  json,
  pasienTerlihat,
  selisihHari,
} from '../../server/lib.js'
import { kueriSimpan } from '../../server/peristiwa.js'
import { JENIS_PERISTIWA, cekPeristiwa, syaratAkhir, syaratDahak } from '../../src/data/peristiwa.js'

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request, 8192)
  const sesi = cekSesi(body?.sesi)
  if (!sesi || typeof body.pasienId !== 'string' || !JENIS_PERISTIWA.includes(body.jenis)) {
    return gagal(400, 'Data tidak lengkap.')
  }
  const { pasienId, jenis } = body
  const data = cekPeristiwa(jenis, body.data)
  if (!data) return gagal(400, `Isi ${jenis} tidak valid.`)

  const db = env.DB
  try {
    const pasien = await pasienTerlihat(db, pasienId, sesi)
    if (!pasien) return gagal(404, 'Pasien tidak ditemukan.')
    if (pasien.jumlah >= MAKS_PERISTIWA_PER_SESI) {
      return gagal(429, 'Batas catatan demo tercapai. Atur ulang demo dari palet perintah (Ctrl+K).')
    }

    const hari = selisihHari(pasien.tanggal_mulai, HARI_INI) + 1
    if (jenis === 'dahak') {
      const belum = syaratDahak(hari)[data.bulan]
      if (belum) return gagal(400, belum)
    }
    if (jenis === 'akhir') {
      const { results } = await db
        .prepare(
          `SELECT bulan_ke AS bulan, hasil FROM hasil_dahak
           WHERE pasien_id = ? AND (sesi_demo IS NULL OR sesi_demo = ?) ORDER BY id`,
        )
        .bind(pasienId, sesi)
        .all()
      const dahak = [...new Map(results.map((r) => [r.bulan, r])).values()] // hasil terakhir per bulan
      const belum = syaratAkhir({ hari, dahak, klinis: pasien.hasil_tes === 'klinis' })[data.hasil]
      if (belum) return gagal(400, belum)
    }
    if (jenis === 'skrining') {
      // kontakId harus milik pasien ini
      const { results } = await db.prepare(`SELECT id FROM kontak_serumah WHERE pasien_id = ?`).bind(pasienId).all()
      const milik = new Set(results.map((r) => r.id))
      if (data.hasil.some((k) => k.kontakId && !milik.has(k.kontakId))) return gagal(400, 'Kontak serumah tidak dikenal.')
    }

    const at = new Date().toISOString()
    await db.batch([...kueriSimpan(db, { jenis, data, pasienId, sesi, at }), ...bersihkanSesiLama(db)])
    return json({ ok: true, at }, 201)
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal menyimpan catatan.')
  }
}
