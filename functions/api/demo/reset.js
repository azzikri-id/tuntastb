// POST /api/demo/reset  { sesi }
// Menghapus semua perubahan yang dibuat oleh satu sesi demo. Data dasar tidak tersentuh.
import { json, gagal, cekSesi, bacaJSON, hapusPasien } from '../../../server/lib.js'

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request)
  const sesi = cekSesi(body?.sesi)
  if (!sesi) return gagal(400, 'Sesi tidak valid.')

  try {
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM verifikasi WHERE sesi_demo = ?`).bind(sesi),
      env.DB.prepare(`DELETE FROM tindak_lanjut WHERE sesi_demo = ?`).bind(sesi),
      ...hapusPasien(env.DB, 'sesi_demo = ?', sesi),
    ])
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal mengatur ulang demo.')
  }
}
