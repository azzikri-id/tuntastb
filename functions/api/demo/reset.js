// POST /api/demo/reset  { sesi }
// Menghapus semua perubahan yang dibuat oleh satu sesi demo. Data dasar tidak tersentuh.
import { json, gagal, cekSesi, bacaJSON, hapusSesi } from '../../../server/lib.js'

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request)
  const sesi = cekSesi(body?.sesi)
  if (!sesi) return gagal(400, 'Sesi tidak valid.')

  try {
    await env.DB.batch(hapusSesi(env.DB, 'sesi_demo = ?', sesi))
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal mengatur ulang demo.')
  }
}
