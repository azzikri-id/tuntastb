// POST /api/tindak-lanjut  { sesi, pasienId, jenis, catatan? }
// Mencatat tindakan petugas untuk pasien berisiko.
import {
  MAKS_PERISTIWA_PER_SESI,
  PETUGAS_DEMO,
  bacaJSON,
  bersihkanSesiLama,
  cekSesi,
  gagal,
  json,
  pasienTerlihat,
} from '../../server/lib.js'
import { TINDAKAN_PETUGAS } from '../../src/data/peristiwa.js'

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request)
  const sesi = cekSesi(body?.sesi)
  const catatan = typeof body?.catatan === 'string' ? body.catatan.trim().slice(0, 500) : ''
  if (!sesi || typeof body.pasienId !== 'string' || !Object.hasOwn(TINDAKAN_PETUGAS, body.jenis)) {
    return gagal(400, 'Data tidak lengkap.')
  }

  try {
    const pasien = await pasienTerlihat(env.DB, body.pasienId, sesi)
    if (!pasien) return gagal(404, 'Pasien tidak ditemukan.')
    if (pasien.jumlah >= MAKS_PERISTIWA_PER_SESI) {
      return gagal(429, 'Batas catatan demo tercapai. Atur ulang demo dari palet perintah (Ctrl+K).')
    }

    const dibuatPada = new Date().toISOString()
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO tindak_lanjut (pasien_id, petugas_id, jenis, catatan, dibuat_pada, sesi_demo) VALUES (?, ?, ?, ?, ?, ?)`,
      ).bind(body.pasienId, PETUGAS_DEMO, body.jenis, catatan || null, dibuatPada, sesi),
      ...bersihkanSesiLama(env.DB),
    ])
    return json({ ok: true, dibuatPada })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal menyimpan tindak lanjut.')
  }
}
