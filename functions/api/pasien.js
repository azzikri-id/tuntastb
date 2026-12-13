// GET  /api/pasien?sesi=<id>
//   Semua pasien beserta strip 28 hari, faktor risiko, jadwal, video hari ini,
//   dan tindakan terakhir (dasar + milik sesi demo pengunjung ini).
// POST /api/pasien  { sesi, nama, umur, jenisKelamin, desa, rt, telepon, hasilTes, beratBadan, pmo?, setujuVideo }
//   Mendaftarkan pasien baru yang mulai minum obat hari ini.
import {
  HARI_INI,
  MAKS_PASIEN_PER_SESI,
  json,
  gagal,
  cekSesi,
  bacaJSON,
  tambahHari,
  bersihkanSesiLama,
} from '../../server/lib.js'
import { cekPendaftaran, faktorAwal, samarkanTelepon, JADWAL_AWAL } from '../../src/data/aturan.js'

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
           FROM pasien p LEFT JOIN pmo m ON m.pasien_id = p.id
           WHERE p.sesi_demo IS NULL OR p.sesi_demo = ?`,
        ).bind(sesi),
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

export async function onRequestPost({ request, env }) {
  const body = await bacaJSON(request, 4096)
  const sesi = cekSesi(body?.sesi)
  if (!sesi) return gagal(400, 'Sesi tidak valid.')
  const galat = cekPendaftaran(body)
  if (Object.keys(galat).length) return json({ ok: false, pesan: 'Data belum lengkap.', galat }, 400)

  const db = env.DB
  try {
    const { n } = await db.prepare(`SELECT count(*) AS n FROM pasien WHERE sesi_demo = ?`).bind(sesi).first()
    if (n >= MAKS_PASIEN_PER_SESI) {
      return gagal(429, 'Batas pendaftaran demo tercapai. Atur ulang demo dari palet perintah (Ctrl+K).')
    }

    // nomor register berurutan; ulangi sekali kalau bentrok dengan pendaftaran lain di saat yang sama
    for (let coba = 0; coba < 2; coba++) {
      const akhir = await db.prepare(`SELECT id FROM pasien WHERE id LIKE 'TB-SKM-%' ORDER BY id DESC LIMIT 1`).first()
      const id = `TB-SKM-${String(Number(akhir?.id.slice(-4) ?? 0) + 1 + coba).padStart(4, '0')}`
      const faktor = faktorAwal({ adaPmo: Boolean(body.pmo), setujuVideo: Boolean(body.setujuVideo) })
      const kueri = [
        db
          .prepare(
            `INSERT INTO pasien (id, puskesmas_id, nama, umur, jenis_kelamin, desa, rt, telepon, tipe_tb, tanggal_mulai,
                                 berat_badan, hasil_tes, setuju_video, dibuat_pada, sesi_demo)
             VALUES (?, 'SKM', ?, ?, ?, ?, ?, ?, 'SO', ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'), ?)`,
          )
          .bind(
            id,
            body.nama.trim(),
            body.umur,
            body.jenisKelamin,
            body.desa.trim(),
            String(body.rt).padStart(2, '0'),
            samarkanTelepon(body.telepon),
            HARI_INI,
            body.beratBadan,
            body.hasilTes,
            body.setujuVideo ? 1 : 0,
            sesi,
          ),
        db.prepare(`INSERT INTO dosis_harian (pasien_id, tanggal, status) VALUES (?, ?, 'belum')`).bind(id, HARI_INI),
        db
          .prepare(`INSERT INTO jadwal (pasien_id, jenis, tanggal, bulan_ke) VALUES (?, 'ambil_obat', ?, NULL), (?, 'cek_dahak', ?, 2)`)
          .bind(id, tambahHari(HARI_INI, JADWAL_AWAL.ambilObat), id, tambahHari(HARI_INI, JADWAL_AWAL.cekDahak)),
        ...faktor.map((f, i) =>
          db.prepare(`INSERT INTO faktor_risiko (pasien_id, poin, alasan, urutan) VALUES (?, ?, ?, ?)`).bind(id, f.pts, f.text, i),
        ),
      ]
      if (body.pmo) {
        kueri.push(
          db
            .prepare(`INSERT INTO pmo (pasien_id, nama, hubungan, telepon) VALUES (?, ?, ?, ?)`)
            .bind(id, body.pmo.nama.trim(), body.pmo.hubungan, samarkanTelepon(body.pmo.telepon)),
        )
      }
      try {
        await db.batch([...kueri, ...bersihkanSesiLama(db)])
        return json({ ok: true, id }, 201)
      } catch (e) {
        if (coba === 0 && /UNIQUE|PRIMARY KEY/i.test(String(e?.message))) continue
        throw e
      }
    }
    return gagal(409, 'Nomor register bentrok, coba lagi.')
  } catch (e) {
    console.error(e)
    return gagal(500, 'Gagal menyimpan pasien.')
  }
}
