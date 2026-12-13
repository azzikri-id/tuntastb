// GET /api/pasien?sesi=<id>
// Mengembalikan semua pasien beserta strip 28 hari, faktor risiko, jadwal, video hari ini,
// dan tindakan terakhir (dasar + milik sesi demo pengunjung ini).
import { HARI_INI, json, gagal, cekSesi, tambahHari } from '../../server/lib.js'

const HARI_STRIP = 28
const KODE = { terverifikasi: 'o', pmo: 'p', menunggu: 'v', terlewat: 'm', belum: 't' }
const LABEL_TINDAKAN = {
  telepon: 'Telepon pasien',
  hubungi_pmo: 'Hubungi PMO',
  tunjuk_pmo: 'Tunjuk PMO baru',
  kunjungan_rumah: 'Jadwalkan kunjungan rumah',
  rujuk_dokter: 'Rujuk ke dokter',
}

const kelompok = (rows) => {
  const m = new Map()
  for (const r of rows) {
    if (!m.has(r.pasien_id)) m.set(r.pasien_id, [])
    m.get(r.pasien_id).push(r)
  }
  return m
}

export async function onRequestGet({ request, env }) {
  const sesi = cekSesi(new URL(request.url).searchParams.get('sesi')) ?? ''
  const awal = tambahHari(HARI_INI, -(HARI_STRIP - 1))
  const db = env.DB

  try {
    const [pasien, dosis, faktor, jadwal, video, verifikasi, tindakan, aktivitas] = (
      await db.batch([
        db.prepare(
          `SELECT p.*, m.nama AS pmo_nama, m.hubungan AS pmo_hubungan
           FROM pasien p LEFT JOIN pmo m ON m.pasien_id = p.id`,
        ),
        db.prepare(`SELECT pasien_id, tanggal, status FROM dosis_harian WHERE tanggal BETWEEN ? AND ?`).bind(awal, HARI_INI),
        db.prepare(`SELECT pasien_id, poin, alasan FROM faktor_risiko ORDER BY pasien_id, urutan`),
        db.prepare(`SELECT pasien_id, jenis, tanggal, bulan_ke FROM jadwal`),
        db.prepare(`SELECT * FROM video_dosis WHERE tanggal = ?`).bind(HARI_INI),
        db
          .prepare(
            `SELECT v.pasien_id, r.keputusan, r.dibuat_pada
             FROM verifikasi r JOIN video_dosis v ON v.id = r.video_id
             WHERE v.tanggal = ? AND (r.sesi_demo IS NULL OR r.sesi_demo = ?)
             ORDER BY r.id`,
          )
          .bind(HARI_INI, sesi),
        db
          .prepare(
            `SELECT pasien_id, jenis, catatan, dibuat_pada FROM tindak_lanjut
             WHERE sesi_demo IS NULL OR sesi_demo = ? ORDER BY id`,
          )
          .bind(sesi),
        db.prepare(`SELECT pasien_id, hari, teks FROM aktivitas ORDER BY id`),
      ])
    ).map((r) => r.results)

    const dosisPer = kelompok(dosis)
    const faktorPer = kelompok(faktor)
    const jadwalPer = kelompok(jadwal)
    const verifPer = kelompok(verifikasi)
    const tindakanPer = kelompok(tindakan)
    const aktivitasPer = kelompok(aktivitas)
    const videoPer = new Map(video.map((v) => [v.pasien_id, v]))
    const tanggal = Array.from({ length: HARI_STRIP }, (_, i) => tambahHari(awal, i))

    const data = pasien.map((p) => {
      const statusHari = new Map((dosisPer.get(p.id) ?? []).map((d) => [d.tanggal, d.status]))
      const strip = tanggal.map((t) => (t < p.tanggal_mulai ? '-' : KODE[statusHari.get(t)] ?? '-'))

      // keputusan petugas atas video hari ini mengubah gelembung terakhir
      const verif = (verifPer.get(p.id) ?? []).at(-1)
      if (verif) strip[HARI_STRIP - 1] = verif.keputusan === 'diterima' ? 'o' : 't'

      // tindakan terakhir: tindak lanjut atau permintaan rekam ulang, mana yang paling baru
      const kandidat = [
        ...(tindakanPer.get(p.id) ?? []).map((t) => ({ action: LABEL_TINDAKAN[t.jenis], at: t.dibuat_pada })),
        ...(verifPer.get(p.id) ?? [])
          .filter((v) => v.keputusan === 'rekam_ulang')
          .map((v) => ({ action: 'Diminta rekam ulang', at: v.dibuat_pada })),
      ].sort((a, b) => a.at.localeCompare(b.at))

      const j = jadwalPer.get(p.id) ?? []
      const ambil = j.find((x) => x.jenis === 'ambil_obat')
      const dahak = j.find((x) => x.jenis === 'cek_dahak')
      const v = videoPer.get(p.id)
      const log = (aktivitasPer.get(p.id) ?? []).map((a) => [a.hari, a.teks])

      return {
        id: p.id,
        name: p.nama,
        age: p.umur,
        sex: p.jenis_kelamin,
        desa: p.desa,
        rt: p.rt,
        phone: p.telepon,
        startDate: p.tanggal_mulai,
        pmo: p.pmo_nama ? { name: p.pmo_nama, rel: p.pmo_hubungan } : null,
        strip,
        reasons: (faktorPer.get(p.id) ?? []).map((f) => ({ pts: f.poin, text: f.alasan })),
        nextPickup: ambil?.tanggal ?? HARI_INI,
        nextSputum: dahak?.tanggal ?? HARI_INI,
        sputumMonth: dahak?.bulan_ke ?? 2,
        log: log.length ? log : null,
        video: v
          ? {
              recordedAt: v.direkam_pada,
              duration: v.durasi_detik,
              checks: [
                { label: 'Wajah cocok dengan foto terdaftar', value: v.ai_wajah },
                { label: 'Tablet terlihat di tangan', value: v.ai_tablet },
                { label: 'Gerakan menelan terdeteksi', value: v.ai_menelan },
              ],
              flagged: v.ai_tablet < 0.7,
            }
          : null,
        handled: kandidat.length ? kandidat.at(-1) : null,
      }
    })

    return json({ ok: true, hariIni: HARI_INI, pasien: data })
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal membaca database.')
  }
}
