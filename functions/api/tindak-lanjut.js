// POST /api/tindak-lanjut  { sesi, pasienId, jenis, catatan? }
// Mencatat tindakan petugas untuk pasien berisiko.
import { PETUGAS_DEMO, MAKS_TINDAKAN_PER_SESI, json, gagal, cekSesi, bacaJSON, bersihkanSesiLama } from '../../server/lib.js'

const JENIS = ['telepon', 'hubungi_pmo', 'tunjuk_pmo', 'kunjungan_rumah', 'rujuk_dokter']

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request)
  const sesi = cekSesi(body?.sesi)
  const catatan = typeof body?.catatan === 'string' ? body.catatan.trim().slice(0, 500) : ''
  if (!sesi || typeof body.pasienId !== 'string' || !JENIS.includes(body.jenis)) {
    return gagal(400, 'Data tidak lengkap.')
  }

  try {
    const [ada, jumlah] = await env.DB.batch([
      env.DB.prepare(`SELECT 1 FROM pasien WHERE id = ?`).bind(body.pasienId),
      env.DB.prepare(`SELECT count(*) AS n FROM tindak_lanjut WHERE sesi_demo = ?`).bind(sesi),
    ])
    if (!ada.results.length) return gagal(404, 'Pasien tidak ditemukan.')
    if (jumlah.results[0].n >= MAKS_TINDAKAN_PER_SESI) {
      return gagal(429, 'Batas catatan demo tercapai. Atur ulang demo dari palet perintah (Ctrl+K).')
    }

    const [simpan] = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO tindak_lanjut (pasien_id, petugas_id, jenis, catatan, sesi_demo)
         VALUES (?, ?, ?, ?, ?) RETURNING dibuat_pada`,
      ).bind(body.pasienId, PETUGAS_DEMO, body.jenis, catatan || null, sesi),
      ...bersihkanSesiLama(env.DB),
    ])
    return json({ ok: true, dibuatPada: simpan.results[0].dibuat_pada })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal menyimpan tindak lanjut.')
  }
}
