// POST /api/verifikasi  { sesi, pasienId, keputusan: 'diterima' | 'rekam_ulang' }
// Menyimpan keputusan petugas atas video minum obat hari ini.
import { HARI_INI, PETUGAS_DEMO, bacaJSON, bersihkanSesiLama, cekSesi, gagal, json } from '../../server/lib.js'

const KEPUTUSAN = ['diterima', 'rekam_ulang']

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request)
  const sesi = cekSesi(body?.sesi)
  if (!sesi || typeof body.pasienId !== 'string' || !KEPUTUSAN.includes(body.keputusan)) {
    return gagal(400, 'Data tidak lengkap.')
  }

  const db = env.DB
  const at = new Date().toISOString()
  try {
    const [dariHp, dasar] = await db.batch([
      db
        .prepare(
          `SELECT id, cara FROM laporan_dosis WHERE pasien_id = ? AND tanggal = ? AND sesi_demo = ? ORDER BY id DESC LIMIT 1`,
        )
        .bind(body.pasienId, HARI_INI, sesi),
      db.prepare(`SELECT id FROM video_dosis WHERE pasien_id = ? AND tanggal = ?`).bind(body.pasienId, HARI_INI),
    ])

    // video yang baru dikirim pengunjung dari aplikasi pasien didahulukan daripada video data dasar
    const laporan = dariHp.results[0]
    if (laporan?.cara === 'video') {
      await db.batch([
        db
          .prepare(`UPDATE laporan_dosis SET keputusan = ?, diputuskan_pada = ? WHERE id = ?`)
          .bind(body.keputusan, at, laporan.id),
        ...bersihkanSesiLama(db),
      ])
      return json({ ok: true })
    }

    const video = dasar.results[0]
    if (!video) return gagal(404, 'Video tidak ditemukan.')
    // satu keputusan per video per sesi: keputusan baru menggantikan yang lama
    await db.batch([
      db.prepare(`DELETE FROM verifikasi WHERE video_id = ? AND sesi_demo = ?`).bind(video.id, sesi),
      db
        .prepare(`INSERT INTO verifikasi (video_id, petugas_id, keputusan, dibuat_pada, sesi_demo) VALUES (?, ?, ?, ?, ?)`)
        .bind(video.id, PETUGAS_DEMO, body.keputusan, at, sesi),
      ...bersihkanSesiLama(db),
    ])
    return json({ ok: true })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal menyimpan verifikasi.')
  }
}
