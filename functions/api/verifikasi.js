// POST /api/verifikasi  { sesi, pasienId, keputusan: 'diterima' | 'rekam_ulang' }
// Menyimpan keputusan petugas atas video minum obat hari ini.
import { HARI_INI, PETUGAS_DEMO, json, gagal, cekSesi, bacaJSON, bersihkanSesiLama } from '../../server/lib.js'

const KEPUTUSAN = ['diterima', 'rekam_ulang']

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request)
  const sesi = cekSesi(body?.sesi)
  if (!sesi || typeof body.pasienId !== 'string' || !KEPUTUSAN.includes(body.keputusan)) {
    return gagal(400, 'Data tidak lengkap.')
  }

  try {
    const video = await env.DB.prepare(`SELECT id FROM video_dosis WHERE pasien_id = ? AND tanggal = ?`)
      .bind(body.pasienId, HARI_INI)
      .first()
    if (!video) return gagal(404, 'Video tidak ditemukan.')

    // satu keputusan per video per sesi: keputusan baru menggantikan yang lama
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM verifikasi WHERE video_id = ? AND sesi_demo = ?`).bind(video.id, sesi),
      env.DB.prepare(`INSERT INTO verifikasi (video_id, petugas_id, keputusan, sesi_demo) VALUES (?, ?, ?, ?)`).bind(
        video.id,
        PETUGAS_DEMO,
        body.keputusan,
        sesi,
      ),
      ...bersihkanSesiLama(env.DB),
    ])
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal menyimpan verifikasi.')
  }
}
