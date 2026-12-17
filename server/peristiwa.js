// Pemetaan peristiwa (src/data/peristiwa.js) ke tabel D1: cara menyimpan dan cara membaca.
import { HARI_INI, PETUGAS_DEMO, DOKTER_DEMO, KADER_DEMO } from './lib.js'

const j = JSON.stringify

/** Baris yang ditulis untuk tiap jenis. ganti: kolom penentu baris lama milik sesi yang digantikan. */
const TULIS = {
  dosis: (d) => ['laporan_dosis', { tanggal: HARI_INI, cara: d.cara, alasan: d.alasan }],
  keluhan: (d) => ['laporan_keluhan', { gejala: j(d.gejala), sejak: d.sejak, tingkat: d.tingkat }],
  kunjungan: (d) => [
    'kunjungan_rumah',
    {
      petugas_id: KADER_DEMO,
      bertemu: d.bertemu ? 1 : 0,
      sisa_tablet: d.sisa,
      seharusnya_tablet: d.seharusnya,
      alasan: j(d.alasan),
      tindakan: j(d.tindakan),
      catatan: d.catatan || null,
    },
  ],
  pesan: (d) => ['pesan', { dari: d.dari, teks: d.teks }],
  pengingat: (d) => ['pengingat', { jam: d.jam, ke_pmo: d.kePmo ? 1 : 0 }, []],
  dokter: (d) => ['keputusan_dokter', { petugas_id: DOKTER_DEMO, keputusan: d.keputusan, catatan: d.catatan || null }],
  dahak: (d) => ['hasil_dahak', { bulan_ke: d.bulan, hasil: d.hasil }, ['bulan_ke']],
  akhir: (d) => ['hasil_akhir', { petugas_id: PETUGAS_DEMO, hasil: d.hasil }, []],
}

const sisip = (db, tabel, baris) => {
  const kolom = Object.keys(baris)
  return db
    .prepare(`INSERT INTO ${tabel} (${kolom.join(', ')}) VALUES (${kolom.map(() => '?').join(', ')})`)
    .bind(...Object.values(baris))
}

/** Daftar kueri untuk menyimpan satu peristiwa yang sudah lolos cekPeristiwa(). */
export function kueriSimpan(db, { jenis, data, pasienId, sesi, at }) {
  if (jenis === 'skrining') {
    const milik = { dibuat_pada: at, sesi_demo: sesi }
    return data.hasil.flatMap((k) => {
      const hasil = { petugas_id: KADER_DEMO, gejala: j(k.gejala), hasil: k.hasil, ...milik }
      if (k.kontakId) return [sisip(db, 'skrining_kontak', { kontak_id: k.kontakId, ...hasil })]
      // anggota keluarga baru: simpan orangnya dulu, lalu hasil skriningnya
      return [
        sisip(db, 'kontak_serumah', { pasien_id: pasienId, nama: k.nama, hubungan: k.hubungan, umur: k.umur, ...milik }),
        db
          .prepare(
            `INSERT INTO skrining_kontak (kontak_id, petugas_id, gejala, hasil, dibuat_pada, sesi_demo)
             SELECT max(id), ?, ?, ?, ?, ? FROM kontak_serumah WHERE pasien_id = ? AND sesi_demo = ?`,
          )
          .bind(KADER_DEMO, hasil.gejala, hasil.hasil, at, sesi, pasienId, sesi),
      ]
    })
  }
  const [tabel, isi, ganti] = TULIS[jenis](data)
  const kueri = [sisip(db, tabel, { pasien_id: pasienId, ...isi, dibuat_pada: at, sesi_demo: sesi })]
  if (ganti) {
    const syarat = ['pasien_id', 'sesi_demo', ...ganti]
    kueri.unshift(
      db
        .prepare(`DELETE FROM ${tabel} WHERE ${syarat.map((k) => `${k} = ?`).join(' AND ')}`)
        .bind(pasienId, sesi, ...ganti.map((k) => isi[k])),
    )
  }
  return kueri
}

/* ---------- membaca ---------- */

const BACA = {
  dosis: ['laporan_dosis', (r) => ({ cara: r.cara, alasan: r.alasan, keputusan: r.keputusan })],
  keluhan: ['laporan_keluhan', (r) => ({ gejala: JSON.parse(r.gejala), sejak: r.sejak, tingkat: r.tingkat })],
  kunjungan: [
    'kunjungan_rumah',
    (r) => ({
      bertemu: Boolean(r.bertemu),
      sisa: r.sisa_tablet,
      seharusnya: r.seharusnya_tablet,
      alasan: JSON.parse(r.alasan),
      tindakan: JSON.parse(r.tindakan),
      catatan: r.catatan ?? '',
    }),
  ],
  dokter: ['keputusan_dokter', (r) => ({ keputusan: r.keputusan, catatan: r.catatan ?? '' })],
  dahak: ['hasil_dahak', (r) => ({ bulan: r.bulan_ke, hasil: r.hasil })],
  akhir: ['hasil_akhir', (r) => ({ hasil: r.hasil })],
  pesan: ['pesan', (r) => ({ dari: r.dari, teks: r.teks })],
  tindakan: ['tindak_lanjut', (r) => ({ kode: r.jenis, catatan: r.catatan ?? '' })],
}

/** Kueri baca semua peristiwa yang boleh dilihat sebuah sesi. Hasilnya diolah susunPeristiwa(). */
export function kueriBaca(db, sesi) {
  return [
    ...Object.values(BACA).map(([tabel]) =>
      db.prepare(`SELECT * FROM ${tabel} WHERE sesi_demo IS NULL OR sesi_demo = ? ORDER BY id`).bind(sesi),
    ),
    db
      .prepare(
        `SELECT v.pasien_id, r.keputusan, r.dibuat_pada, r.sesi_demo
         FROM verifikasi r JOIN video_dosis v ON v.id = r.video_id
         WHERE v.tanggal = ? AND (r.sesi_demo IS NULL OR r.sesi_demo = ?) ORDER BY r.id`,
      )
      .bind(HARI_INI, sesi),
    db
      .prepare(
        `SELECT k.pasien_id, k.id AS kontak_id, k.nama, k.hubungan, k.umur, s.gejala, s.hasil, s.dibuat_pada, s.sesi_demo
         FROM skrining_kontak s JOIN kontak_serumah k ON k.id = s.kontak_id
         WHERE s.sesi_demo IS NULL OR s.sesi_demo = ? ORDER BY s.id`,
      )
      .bind(sesi),
  ]
}

/** Map pasien_id -> daftar peristiwa terurut waktu. */
export function susunPeristiwa(hasil) {
  const per = new Map()
  const tambah = (id, e) => {
    if (!per.has(id)) per.set(id, [])
    per.get(id).push(e)
  }
  const kepala = (jenis, r) => ({ jenis, at: r.dibuat_pada, ...(r.sesi_demo === null && { dasar: true }) })

  Object.entries(BACA).forEach(([jenis, [, ubah]], i) => {
    for (const r of hasil[i]) tambah(r.pasien_id, { ...kepala(jenis, r), ...ubah(r) })
  })
  const [verifikasi, skrining] = hasil.slice(-2)
  for (const r of verifikasi) tambah(r.pasien_id, { ...kepala('verifikasi', r), keputusan: r.keputusan })

  // satu kali pemeriksaan = semua anggota keluarga dengan waktu yang sama
  const sekali = new Map()
  for (const r of skrining) {
    const kunci = `${r.pasien_id}|${r.dibuat_pada}`
    if (!sekali.has(kunci)) {
      const e = { ...kepala('skrining', r), hasil: [] }
      sekali.set(kunci, e)
      tambah(r.pasien_id, e)
    }
    sekali.get(kunci).hasil.push({
      kontakId: r.kontak_id,
      nama: r.nama,
      hubungan: r.hubungan,
      umur: r.umur,
      gejala: JSON.parse(r.gejala),
      hasil: r.hasil,
    })
  }
  for (const list of per.values()) list.sort((a, b) => a.at.localeCompare(b.at))
  return per
}
