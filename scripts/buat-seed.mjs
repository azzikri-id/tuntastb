// Membuat db/seed.sql dari data demo di src/data/patients.js,
// supaya isi database D1 sama persis dengan data cadangan di frontend.
// Jalankan: npm run db:seed:build
import { writeFileSync, mkdirSync } from 'node:fs'
import { PATIENTS, STRIP_DAYS, TODAY, addDays, toISODate } from '../src/data/patients.js'

const STATUS = { o: 'terverifikasi', p: 'pmo', v: 'menunggu', m: 'terlewat', t: 'belum' }

const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)

function inserts(table, cols, rows, chunk = 60) {
  const out = []
  for (let i = 0; i < rows.length; i += chunk) {
    const values = rows
      .slice(i, i + chunk)
      .map((r) => `(${r.map(q).join(', ')})`)
      .join(',\n  ')
    out.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES\n  ${values};`)
  }
  return out.join('\n')
}

const pasien = []
const pmo = []
const dosis = []
const video = []
const faktor = []
const jadwal = []
const aktivitas = []
const kontak = []
const keluhan = []
const dahak = []

for (const p of PATIENTS) {
  pasien.push([p.id, 'SKM', p.name, p.age, p.sex, p.desa, p.rt, p.phone, 'SO', toISODate(p.startDate), p.weight])
  if (p.pmo) pmo.push([p.id, p.pmo.name, p.pmo.rel])
  p.base.strip.forEach((code, i) => {
    if (code === '-') return
    dosis.push([p.id, toISODate(addDays(TODAY, i - (STRIP_DAYS - 1))), STATUS[code]])
  })
  if (p.video) {
    const [wajah, tablet, menelan] = p.video.checks.map((c) => Math.round(c.value * 1000) / 1000)
    video.push([p.id, toISODate(TODAY), p.video.recordedAt, p.video.duration, wajah, tablet, menelan])
  }
  p.base.reasons.forEach((r, i) => faktor.push([p.id, r.pts, r.text, i + 1]))
  jadwal.push([p.id, 'ambil_obat', toISODate(p.nextPickup), null])
  jadwal.push([p.id, 'cek_dahak', toISODate(p.nextSputum), p.sputumMonth])
  ;(p.log ?? []).forEach(([hari, teks]) => aktivitas.push([p.id, hari, teks]))
  p.contacts.forEach((k) => kontak.push([k.id, p.id, k.nama, k.hubungan, k.umur]))
  for (const e of p.events) {
    if (e.jenis === 'keluhan') keluhan.push([p.id, JSON.stringify(e.gejala), e.sejak, e.tingkat, e.at])
    else if (e.jenis === 'dahak') dahak.push([p.id, e.bulan, e.hasil, e.at])
    else throw new Error(`peristiwa dasar "${e.jenis}" belum dipetakan ke seed`)
  }
}

const sql = `-- Dibuat otomatis oleh scripts/buat-seed.mjs. Jangan diedit manual.
-- Data demo fiktif. "Hari ini" = ${toISODate(TODAY)}.
-- Menjalankan ulang file ini mengembalikan database ke kondisi awal (termasuk menghapus sesi demo).

DELETE FROM verifikasi;
DELETE FROM tindak_lanjut;
DELETE FROM laporan_dosis;
DELETE FROM laporan_keluhan;
DELETE FROM kunjungan_rumah;
DELETE FROM skrining_kontak;
DELETE FROM kontak_serumah;
DELETE FROM keputusan_dokter;
DELETE FROM hasil_dahak;
DELETE FROM hasil_akhir;
DELETE FROM pesan;
DELETE FROM pengingat;
DELETE FROM video_dosis;
DELETE FROM dosis_harian;
DELETE FROM faktor_risiko;
DELETE FROM jadwal;
DELETE FROM aktivitas;
DELETE FROM pmo;
DELETE FROM pasien;
DELETE FROM petugas;
DELETE FROM puskesmas;

INSERT INTO puskesmas (id, nama, kabupaten) VALUES ('SKM', 'Puskesmas Sukamaju', 'Kabupaten Demo');

${inserts('petugas', ['id', 'puskesmas_id', 'nama', 'peran'], [
  ['PTG-01', 'SKM', 'Ns. Rina Kartika', 'petugas_tb'],
  ['PTG-02', 'SKM', 'dr. Hana', 'dokter'],
  ['PTG-03', 'SKM', 'Pak Udin', 'kader'],
])}

${inserts('pasien', ['id', 'puskesmas_id', 'nama', 'umur', 'jenis_kelamin', 'desa', 'rt', 'telepon', 'tipe_tb', 'tanggal_mulai', 'berat_badan'], pasien)}

${inserts('pmo', ['pasien_id', 'nama', 'hubungan'], pmo)}

${inserts('dosis_harian', ['pasien_id', 'tanggal', 'status'], dosis)}

${inserts('video_dosis', ['pasien_id', 'tanggal', 'direkam_pada', 'durasi_detik', 'ai_wajah', 'ai_tablet', 'ai_menelan'], video)}

${inserts('faktor_risiko', ['pasien_id', 'poin', 'alasan', 'urutan'], faktor)}

${inserts('jadwal', ['pasien_id', 'jenis', 'tanggal', 'bulan_ke'], jadwal)}

${inserts('aktivitas', ['pasien_id', 'hari', 'teks'], aktivitas)}

${inserts('kontak_serumah', ['id', 'pasien_id', 'nama', 'hubungan', 'umur'], kontak)}

${inserts('laporan_keluhan', ['pasien_id', 'gejala', 'sejak', 'tingkat', 'dibuat_pada'], keluhan)}

${inserts('hasil_dahak', ['pasien_id', 'bulan_ke', 'hasil', 'dibuat_pada'], dahak)}
`

mkdirSync(new URL('../db/', import.meta.url), { recursive: true })
writeFileSync(new URL('../db/seed.sql', import.meta.url), sql)
console.log(
  `db/seed.sql: ${pasien.length} pasien, ${dosis.length} dosis, ${video.length} video, ${faktor.length} faktor risiko, ${jadwal.length} jadwal, ${aktivitas.length} aktivitas, ${kontak.length} kontak serumah, ${keluhan.length} keluhan, ${dahak.length} hasil dahak`,
)
