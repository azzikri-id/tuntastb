// Membaca, mendaftarkan, dan mengubah data pasien di sistem asli.
import { cekPendaftaran, rapikanHp, HUBUNGAN_PMO, tabletKdt } from '../../src/data/aturan.js'
import {
  faktorHarian,
  jadwalAmbilAwal,
  jadwalDahak,
  jarakHari,
  geser,
  jamWIB,
  masaTahan,
  susunHari,
  tanggalWIB,
} from '../../src/data/harian.js'
import { Tolak, isiBody, jejak, json, naikkanVersi, teks } from './dasar.js'
import { buatKode } from './kunci.js'

const HARI_STRIP = 28
export const HARI_SIMPAN_VIDEO = 7

const kelompok = (rows) => Map.groupBy(rows, (r) => r.pasien_id)

/** Syarat SQL: pasien mana yang boleh dilihat akun ini. Kader disaring lagi di bawah, karena bergantung pada tugasnya. */
function lingkup(akun) {
  return akun.peran === 'pasien' || akun.peran === 'pmo' ? ['id = ?1', akun.pasien_id] : ['puskesmas_id = ?1', akun.puskesmas_id]
}

/* ---------- apa yang boleh dilihat tiap peran ---------- */

const KABAR_KADER = new Set(['tindakan', 'kunjungan', 'skrining', 'akhir', 'buka', 'keluhan', 'dokter'])
/** Pasien dan PMO tidak melihat skor, alasannya, atau catatan antarpetugas. PMO juga tidak membaca pesan pasien ke petugas. */
function saring(p, akun) {
  if (akun.peran === 'petugas_tb' || akun.peran === 'dokter') return p
  const polos = { ...p, akses: undefined }
  if (akun.peran === 'kader') return { ...polos, videos: [], events: p.events.filter((e) => KABAR_KADER.has(e.jenis)) }
  // penutupan yang dibatalkan petugas tidak ikut dikirim, supaya layar pasien tidak mengira pengobatannya sudah selesai
  const events = p.events
    .filter((e) => (p.ditutup || e.jenis !== 'akhir') && e.jenis !== 'kunjungan' && e.jenis !== 'skrining' && e.jenis !== 'buka' && !(akun.peran === 'pmo' && e.jenis === 'pesan'))
    .map((e) => (e.jenis === 'tindakan' ? { ...e, catatan: '' } : e))
  return { ...polos, videos: [], contacts: [], events, base: { ...p.base, reasons: [] }, reasons: [] }
}

/** Kader hanya melihat pasien yang kunjungannya ditugaskan, atau pasien baru yang kontak serumahnya belum diperiksa. */
export const HARI_TUGAS = 14
function tugasKader(p, akun, hariIni) {
  const wilayah = JSON.parse(akun.wilayah)
  if (p.events.some((e) => e.jenis === 'akhir') && !p.events.some((e) => e.jenis === 'buka')) return false
  if (wilayah.length && !wilayah.includes(p.desa)) return false
  const baru = (e) => jarakHari(tanggalWIB(e.at), hariIni) <= HARI_TUGAS
  const ditugaskan = p.events.some((e) => e.jenis === 'tindakan' && e.kode === 'kunjungan_rumah' && baru(e))
  const skrining = p.events.findLast((e) => e.jenis === 'skrining')
  return ditugaskan || (skrining ? baru(skrining) : jarakHari(p.sejak, hariIni) <= 60)
}

/* ---------- membaca ---------- */

const baris = ({ id, jenis, isi, dibuat_pada, oleh, peran }) => ({ no: id, jenis, at: dibuat_pada, ...JSON.parse(isi), ...(peran !== 'pasien' && oleh && { oleh }) })

/** Semua pasien yang boleh dilihat akun ini, dengan strip dan faktor risiko yang sudah dihitung untuk hari ini. */
export async function bacaPasien(db, akun, { id = null, kini = new Date() } = {}) {
  const hariIni = tanggalWIB(kini)
  const [syarat, ikat] = lingkup(akun)
  const sendiri = akun.peran === 'pasien' || akun.peran === 'pmo'
  const staf = akun.peran === 'petugas_tb' || akun.peran === 'dokter'
  // yang sudah ditutup lebih dari 90 hari tidak ikut dimuat di dasbor
  const pilih = `SELECT id FROM pasien WHERE ${syarat} AND (?2 IS NULL OR id = ?2) ${sendiri ? '' : `AND (ditutup IS NULL OR ditutup >= '${geser(hariIni, -90)}')`}`
  const b = (sql) => db.prepare(sql).bind(ikat, id)
  const hasil = await db.batch([
    b(`SELECT * FROM pasien WHERE id IN (${pilih})`),
    b(`SELECT d.*, a.nama AS pemutus FROM dosis d LEFT JOIN akun a ON a.id = d.diputuskan_oleh WHERE d.pasien_id IN (${pilih}) ORDER BY d.tanggal`),
    b(`SELECT e.id, e.pasien_id, e.jenis, e.isi, e.dibuat_pada, a.nama AS oleh, a.peran FROM peristiwa e LEFT JOIN akun a ON a.id = e.akun_id
       WHERE e.pasien_id IN (${pilih}) ORDER BY e.dibuat_pada, e.id`),
    b(`SELECT * FROM kontak_serumah WHERE pasien_id IN (${pilih}) ORDER BY id`),
    ...(staf
      ? [
          b(`SELECT a.id, a.pasien_id, a.peran, a.nama, a.hp, a.sandi_hash IS NOT NULL AS aktif, a.terakhir_masuk, k.kedaluwarsa
             FROM akun a LEFT JOIN kode_aktivasi k ON k.akun_id = a.id WHERE a.aktif = 1 AND a.pasien_id IN (${pilih})`),
        ]
      : []),
  ])
  const [pasien, dosis, peristiwa, kontak, akses = []] = hasil.map((r) => r.results)
  const [dosisPer, peristiwaPer, kontakPer, aksesPer] = [dosis, peristiwa, kontak, akses].map(kelompok)

  const data = pasien.map((p) => {
    const catatan = (peristiwaPer.get(p.id) ?? []).map(baris)
    const rows = dosisPer.get(p.id) ?? []
    const semua = susunHari({
      mulai: p.tanggal_mulai,
      tercatatSejak: p.tercatat_sejak,
      hariIni,
      ditutup: p.ditutup,
      tahan: masaTahan(catatan),
      dosis: new Map(rows.map((d) => [d.tanggal, d])),
    })
    const strip = [...Array(Math.max(0, HARI_STRIP - semua.length)).fill('-'), ...semua.slice(-HARI_STRIP)]
    const terlambat = p.ditutup ? 0 : Math.max(0, jarakHari(p.ambil_obat, hariIni))
    const reasons = faktorHarian({
      hari: semua,
      terlambatAmbil: terlambat,
      adaPmo: Boolean(p.pmo_nama),
      setujuVideo: Boolean(p.setuju_video),
      umur: p.umur,
      sisaIntensif: 56 - semua.length,
    })
    const dahak = jadwalDahak({ mulai: p.tanggal_mulai, tercatatSejak: p.tercatat_sejak, dahak: catatan.filter((e) => e.jenis === 'dahak') })

    // dosis hari ini ikut sebagai peristiwa, supaya layar pasien dan PMO tahu jam dan keputusannya
    const kiniDosis = rows.findLast((d) => d.tanggal === hariIni)
    const events = [...catatan]
    if (kiniDosis) {
      events.push({ jenis: 'dosis', at: kiniDosis.direkam_pada, cara: kiniDosis.cara, alasan: kiniDosis.alasan, keputusan: kiniDosis.keputusan, oleh: kiniDosis.pemutus ?? undefined })
      events.sort((a, b) => a.at.localeCompare(b.at))
    }
    return {
      id: p.id,
      name: p.nama,
      age: p.umur,
      sex: p.jenis_kelamin,
      desa: p.desa,
      rt: p.rt,
      phone: p.telepon ?? '',
      startDate: p.tanggal_mulai,
      sejak: p.tercatat_sejak,
      weight: p.berat_badan,
      testBasis: p.hasil_tes,
      consent: Boolean(p.setuju_video),
      pmo: p.pmo_nama ? { name: p.pmo_nama, rel: p.pmo_hubungan, phone: staf || akun.peran === 'kader' ? p.pmo_telepon : undefined } : null,
      strip,
      reasons,
      base: { strip, reasons },
      nextPickup: p.ambil_obat,
      nextSputum: dahak.tanggal,
      sputumMonth: dahak.bulan,
      log: null,
      video: null,
      videos: rows
        .filter((d) => d.cara === 'video' && !d.keputusan && d.video_jenis)
        .map((d) => ({
          id: d.id,
          tanggal: d.tanggal,
          recordedAt: jamWIB(d.direkam_pada),
          telat: tanggalWIB(d.diterima_pada) !== d.tanggal,
          duration: d.durasi ?? 0,
          checks: JSON.parse(d.cek ?? '[]'),
          flagged: JSON.parse(d.cek ?? '[]').some((c) => c.value < 0.4),
          ada: Boolean(d.video_kunci) && jarakHari(tanggalWIB(d.diterima_pada), hariIni) < HARI_SIMPAN_VIDEO,
        })),
      contacts: (kontakPer.get(p.id) ?? []).map((k) => ({ id: k.id, nama: k.nama, hubungan: k.hubungan, umur: k.umur })),
      reminder: { jam: p.jam_pengingat, kePmo: Boolean(p.ingatkan_pmo) },
      ditutup: p.ditutup,
      events,
      akses: (aksesPer.get(p.id) ?? []).map((a) => ({ id: a.id, peran: a.peran, nama: a.nama, hp: a.hp, aktif: Boolean(a.aktif), terakhir: a.terakhir_masuk, kodeSampai: a.kedaluwarsa })),
      // riwayat penuh hanya untuk satu orang: HP pasien, PMO
      ...(sendiri && { semua }),
    }
  })
  const boleh = akun.peran === 'kader' ? data.filter((p) => tugasKader(p, akun, hariIni)) : data
  return { hariIni, pasien: boleh.map((p) => saring(p, akun)) }
}

/** Ambil satu pasien yang boleh dijangkau akun ini, atau tolak dengan 404 (tanpa memberi tahu apakah pasiennya ada). */
export async function pasienMilik(db, akun, id) {
  const tidakAda = () => new Tolak(404, 'Pasien tidak ditemukan.')
  if (typeof id !== 'string') throw tidakAda()
  const [syarat, ikat] = lingkup(akun)
  const p = await db.prepare(`SELECT * FROM pasien WHERE ${syarat} AND id = ?2`).bind(ikat, id).first()
  if (!p) throw tidakAda()
  if (akun.peran === 'kader') {
    const { pasien } = await bacaPasien(db, akun, { id })
    if (!pasien.length) throw tidakAda()
  }
  return p
}

export async function daftarPasien({ db, akun, url }) {
  const { hariIni, pasien } = await bacaPasien(db, akun, { id: url.searchParams.get('id') })
  const { versi } = await db.prepare(`SELECT versi FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id).first()
  return json({ ok: true, hariIni, versi, pasien })
}

/* ---------- mendaftarkan dan mengubah ---------- */

const bentrokHp = (e) => /UNIQUE constraint failed: (akun\.hp|index 'akun_hp')/i.test(String(e?.message))

/** Akun lama di nomor yang sama dinonaktifkan kalau pengobatan pasiennya sudah ditutup (mis. kambuh dan didaftarkan lagi). */
const lepasAkunLama = (db, hp, grup) =>
  db
    .prepare(`UPDATE akun SET aktif = 0 WHERE hp = ? AND kelompok = ? AND aktif = 1 AND pasien_id IN (SELECT id FROM pasien WHERE ditutup IS NOT NULL)`)
    .bind(hp, grup)

const sisipAkun = (db, { puskesmasId, peran, nama, hp, pasienId, kini }) =>
  db
    .prepare(`INSERT INTO akun (puskesmas_id, peran, kelompok, nama, hp, pasien_id, dibuat_pada) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`)
    .bind(puskesmasId, peran, peran, nama, hp, pasienId, kini)

export async function tambahPasien({ request, db, akun }) {
  const d = await isiBody(request)
  const kini = new Date().toISOString()
  const hariIni = tanggalWIB(kini)
  const pkm = await db.prepare(`SELECT kode, desa FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id).first()
  const galat = cekPendaftaran(d, { desa: JSON.parse(pkm.desa), hariIni })
  if (Object.keys(galat).length) throw new Tolak(400, 'Data belum lengkap.', galat)

  const hp = rapikanHp(d.telepon)
  const pmo = d.pmo ? { nama: teks(d.pmo.nama, 60), hubungan: d.pmo.hubungan, hp: rapikanHp(d.pmo.telepon) } : null
  const mulai = d.mulai ?? hariIni
  const depan = `TB-${pkm.kode}-`

  for (let coba = 0; ; coba++) {
    const akhir = await db
      .prepare(`SELECT max(CAST(substr(id, ?) AS INTEGER)) AS n FROM pasien WHERE id LIKE ?`)
      .bind(depan.length + 1, `${depan}%`)
      .first()
    const id = `${depan}${String((akhir.n ?? 0) + 1).padStart(4, '0')}`
    try {
      const hasil = await db.batch([
        ...(hp ? [lepasAkunLama(db, hp, 'pasien')] : []),
        ...(pmo?.hp ? [lepasAkunLama(db, pmo.hp, 'pmo')] : []),
        db
          .prepare(
            `INSERT INTO pasien (id, puskesmas_id, nama, umur, jenis_kelamin, desa, rt, telepon, berat_badan, hasil_tes, setuju_video,
                                 tanggal_mulai, tercatat_sejak, ambil_obat, pmo_nama, pmo_hubungan, pmo_telepon, dibuat_pada)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            id,
            akun.puskesmas_id,
            teks(d.nama, 60),
            d.umur,
            d.jenisKelamin,
            d.desa,
            String(d.rt).padStart(2, '0'),
            hp,
            d.beratBadan,
            d.hasilTes,
            d.setujuVideo ? 1 : 0,
            mulai,
            hariIni,
            jadwalAmbilAwal(mulai, hariIni),
            pmo?.nama ?? null,
            pmo?.hubungan ?? null,
            pmo?.hp ?? null,
            kini,
          ),
        ...(hp ? [sisipAkun(db, { puskesmasId: akun.puskesmas_id, peran: 'pasien', nama: teks(d.nama, 60), hp, pasienId: id, kini })] : []),
        ...(pmo?.hp ? [sisipAkun(db, { puskesmasId: akun.puskesmas_id, peran: 'pmo', nama: pmo.nama, hp: pmo.hp, pasienId: id, kini })] : []),
        jejak(db, akun.id, 'daftar_pasien', id),
        naikkanVersi(db, akun.puskesmas_id),
      ])
      const baru = hasil.flatMap((r) => r.results).filter((r) => r?.id)
      const kode = []
      if (hp) kode.push({ peran: 'pasien', nama: teks(d.nama, 60), hp, ...(await buatKode(db, baru[0].id)) })
      if (pmo?.hp) kode.push({ peran: 'pmo', nama: pmo.nama, hp: pmo.hp, ...(await buatKode(db, baru[hp ? 1 : 0].id)) })
      return json({ ok: true, id, kode }, 201)
    } catch (e) {
      if (bentrokHp(e)) {
        const milik = hp && (await db.prepare(`SELECT 1 FROM akun WHERE hp = ? AND kelompok = 'pasien' AND aktif = 1`).bind(hp).first())
        throw new Tolak(409, 'Nomor HP sudah dipakai.', milik ? { telepon: 'Nomor ini sudah dipakai pasien lain.' } : { pmoTelepon: 'Nomor ini sudah dipakai PMO pasien lain.' })
      }
      if (coba < 2 && /UNIQUE|PRIMARY KEY/i.test(String(e?.message))) continue
      throw e
    }
  }
}

/** Mengubah data yang memang bisa berubah selama pengobatan. Semua kolom opsional. */
export async function ubahPasien({ request, db, akun }) {
  const d = await isiBody(request)
  const p = await pasienMilik(db, akun, d.pasienId)
  const pkm = await db.prepare(`SELECT desa FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id).first()
  const galat = {}
  const ubah = {}
  if (d.beratBadan !== undefined) {
    if (!Number.isInteger(d.beratBadan) || d.beratBadan > 150 || tabletKdt(d.beratBadan) === null) galat.beratBadan = 'Berat 30–150 kg.'
    else ubah.berat_badan = d.beratBadan
  }
  if (d.desa !== undefined) {
    if (!JSON.parse(pkm.desa).includes(d.desa)) galat.desa = 'Pilih desa di wilayah puskesmas.'
    else ubah.desa = d.desa
  }
  if (d.rt !== undefined) {
    if (!/^\d{1,3}$/.test(String(d.rt))) galat.rt = 'RT berupa angka.'
    else ubah.rt = String(d.rt).padStart(2, '0')
  }
  if (d.setujuVideo !== undefined) {
    if (typeof d.setujuVideo !== 'boolean') galat.setujuVideo = 'Pilih ya atau tidak.'
    else if (!d.setujuVideo && !p.pmo_nama) galat.setujuVideo = 'Tanpa video, pasien wajib punya PMO dulu.'
    else ubah.setuju_video = d.setujuVideo ? 1 : 0
  }
  if (Object.keys(galat).length) throw new Tolak(400, Object.values(galat)[0], galat)
  const kolom = Object.keys(ubah)
  if (!kolom.length) throw new Tolak(400, 'Tidak ada yang diubah.')
  await db.batch([
    db.prepare(`UPDATE pasien SET ${kolom.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).bind(...Object.values(ubah), p.id),
    jejak(db, akun.id, `ubah_pasien:${kolom.join(',')}`, p.id),
    naikkanVersi(db, akun.puskesmas_id),
  ])
  return json({ ok: true })
}

/** Menunjuk atau mengganti PMO. Akun PMO lama langsung tidak bisa dipakai. */
export async function gantiPmo({ request, db, akun }) {
  const d = await isiBody(request)
  const p = await pasienMilik(db, akun, d.pasienId)
  if (p.ditutup) throw new Tolak(409, 'Pengobatan pasien ini sudah ditutup.')
  const nama = teks(d.nama, 60)
  const hp = teks(d.telepon, 20) ? rapikanHp(d.telepon) : null
  const galat = {}
  if (nama.length < 2) galat.nama = 'Isi nama PMO.'
  if (!HUBUNGAN_PMO.includes(d.hubungan)) galat.hubungan = 'Pilih hubungan.'
  if (teks(d.telepon, 20) && !hp) galat.telepon = 'Nomor HP diawali 08, 10–13 angka.'
  if (Object.keys(galat).length) throw new Tolak(400, Object.values(galat)[0], galat)
  const kini = new Date().toISOString()
  try {
    const hasil = await db.batch([
      db.prepare(`DELETE FROM sesi_masuk WHERE akun_id IN (SELECT id FROM akun WHERE pasien_id = ? AND peran = 'pmo')`).bind(p.id),
      db.prepare(`DELETE FROM kode_aktivasi WHERE akun_id IN (SELECT id FROM akun WHERE pasien_id = ? AND peran = 'pmo')`).bind(p.id),
      db.prepare(`UPDATE akun SET aktif = 0 WHERE pasien_id = ? AND peran = 'pmo'`).bind(p.id),
      ...(hp ? [lepasAkunLama(db, hp, 'pmo')] : []),
      db.prepare(`UPDATE pasien SET pmo_nama = ?, pmo_hubungan = ?, pmo_telepon = ? WHERE id = ?`).bind(nama, d.hubungan, hp, p.id),
      db
        .prepare(`INSERT INTO peristiwa (pasien_id, jenis, isi, akun_id, dibuat_pada) VALUES (?, 'tindakan', ?, ?, ?)`)
        .bind(p.id, JSON.stringify({ kode: 'tunjuk_pmo', catatan: `${nama} (${d.hubungan})` }), akun.id, kini),
      jejak(db, akun.id, 'ganti_pmo', p.id),
      naikkanVersi(db, akun.puskesmas_id),
      ...(hp ? [sisipAkun(db, { puskesmasId: akun.puskesmas_id, peran: 'pmo', nama, hp, pasienId: p.id, kini })] : []),
    ])
    const kode = hp ? [{ peran: 'pmo', nama, hp, ...(await buatKode(db, hasil.at(-1).results[0].id)) }] : []
    return json({ ok: true, kode }, 201)
  } catch (e) {
    if (bentrokHp(e)) throw new Tolak(409, 'Nomor ini sudah dipakai PMO pasien lain.', { telepon: 'Nomor ini sudah dipakai PMO pasien lain.' })
    throw e
  }
}

/** Menghapus pendaftaran yang keliru. Sesudah 7 hari datanya sudah menjadi rekam pengobatan: tutup saja, jangan dihapus. */
export async function hapusPasien({ request, env, db, akun }) {
  const d = await isiBody(request)
  const p = await pasienMilik(db, akun, d.pasienId)
  if (jarakHari(p.tercatat_sejak, tanggalWIB()) > 7) throw new Tolak(409, 'Sudah lebih dari 7 hari terdaftar. Pakai “Tutup pengobatan”.')
  const { results } = await db.prepare(`SELECT video_kunci FROM dosis WHERE pasien_id = ? AND video_kunci IS NOT NULL`).bind(p.id).all()
  await Promise.all(results.map((r) => env.VIDEO.delete(r.video_kunci)))
  await db.batch([
    db.prepare(`DELETE FROM pasien WHERE id = ?`).bind(p.id),
    jejak(db, akun.id, 'hapus_pasien', p.id),
    naikkanVersi(db, akun.puskesmas_id),
  ])
  return json({ ok: true })
}
