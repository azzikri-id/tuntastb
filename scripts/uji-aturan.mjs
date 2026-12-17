// Uji unit aturan bersama (tanpa server): skor risiko, pemilahan keluhan, cek dahak, dan hasil akhir.
// Jalankan: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { cekPendaftaran, faktorAwal, samarkanTelepon, tabletKdt } from '../src/data/aturan.js'
import { cekPeristiwa, nilaiKontak, syaratAkhir, syaratDahak, tingkatKeluhan, turunkan } from '../src/data/peristiwa.js'
import { PATIENTS, summarize, terapkan, tierOf } from '../src/data/patients.js'

const dasar = { strip: [...'ooooooooooooooooooooooooooot'], reasons: [{ pts: 10, text: 'Faktor dasar' }] }
const jam = (n) => `2026-12-14T0${n}:00:00.000Z`
const keluhan = (gejala, at = jam(1)) => ({ jenis: 'keluhan', at, ...cekPeristiwa('keluhan', { gejala, sejak: 'Hari ini' }) })
const skor = (peristiwa) => terapkan({ ...dasar, name: 'Uji', events: peristiwa }).score
const boleh = (syarat) => Object.keys(syarat).filter((k) => syarat[k] === null)

test('batas kelompok risiko tepat di 40 dan 70', () => {
  assert.deepEqual([0, 39, 40, 69, 70, 100].map(tierOf), ['hijau', 'hijau', 'kuning', 'kuning', 'merah', 'merah'])
})

test('tablet KDT mengikuti batas berat badan', () => {
  const harap = [[29, null], [30, 2], [37, 2], [38, 3], [54, 3], [55, 4], [70, 4], [71, 5]]
  for (const [kg, n] of harap) assert.equal(tabletKdt(kg), n, `${kg} kg`)
})

test('skor awal pasien baru: tanpa PMO dan tanpa video menambah poin', () => {
  const jumlah = (o) => faktorAwal(o).reduce((s, f) => s + f.pts, 0)
  assert.equal(jumlah({ adaPmo: true, setujuVideo: true }), 10)
  assert.equal(jumlah({ adaPmo: false, setujuVideo: true }), 25)
  assert.equal(jumlah({ adaPmo: true, setujuVideo: false }), 20)
})

test('pendaftaran: tanpa persetujuan video wajib punya PMO, nomor HP disamarkan', () => {
  const data = { nama: 'Ratih', umur: 36, jenisKelamin: 'P', desa: 'Cipadung', rt: '04', telepon: '081234567890', hasilTes: 'tcm', beratBadan: 52 }
  assert.deepEqual(cekPendaftaran({ ...data, setujuVideo: true }), {})
  assert.ok(cekPendaftaran({ ...data, setujuVideo: false }).setujuVideo)
  assert.ok(cekPendaftaran({ ...data, umur: 14, setujuVideo: true }).umur)
  assert.equal(samarkanTelepon('081234567890'), '0812-••••-7890')
})

test('satu gejala berat membuat seluruh laporan berat', () => {
  assert.equal(tingkatKeluhan(['kencing']), 'normal')
  assert.equal(tingkatKeluhan(['kencing', 'mual']), 'ringan')
  assert.equal(tingkatKeluhan(['mual', 'kuning']), 'berat')
})

test('skor: keluhan normal tidak menambah, ringan paling banyak 20, berat 70', () => {
  assert.equal(skor([]), 10)
  assert.equal(skor([keluhan(['kencing'])]), 10)
  assert.equal(skor([keluhan(['mual'])]), 20)
  assert.equal(skor([keluhan(['mual', 'nafsu', 'sendi', 'gatal'])]), 30)
  assert.equal(skor([keluhan(['kuning'])]), 80)
})

test('keputusan dokter menurunkan skor, keluhan berat sesudahnya menaikkan lagi', () => {
  const dokter = { jenis: 'dokter', at: jam(2), keputusan: 'periksa_lab', catatan: '' }
  assert.equal(skor([keluhan(['kuning']), dokter]), 38)
  assert.equal(skor([keluhan(['kuning']), dokter, keluhan(['muntah'], jam(3))]), 80)
})

test('skor tidak pernah lewat 100 dan tidak dihitung dua kali', () => {
  const p = terapkan({ ...dasar, name: 'Uji', events: [keluhan(['kuning']), { jenis: 'dahak', at: jam(2), bulan: 5, hasil: 'positif' }] })
  assert.equal(p.score, 100)
  const ringan = terapkan({ ...dasar, name: 'Uji', events: [keluhan(['mual'])] })
  assert.equal(terapkan(terapkan(ringan)).score, ringan.score)
})

test('dosis hari ini: PMO tercatat beda dari video, rekam ulang kembali menjadi belum', () => {
  const hariIni = (e) => turunkan(dasar, [{ at: jam(1), jenis: 'dosis', ...e }]).strip.at(-1)
  assert.equal(hariIni({ cara: 'video', keputusan: null }), 'v')
  assert.equal(hariIni({ cara: 'video', keputusan: 'diterima' }), 'o')
  assert.equal(hariIni({ cara: 'video', keputusan: 'rekam_ulang' }), 't')
  assert.equal(hariIni({ cara: 'pmo', alasan: 'Tidak ada kuota' }), 'p')
})

test('hasil dahak hanya bisa dicatat mendekati jadwalnya', () => {
  assert.deepEqual(boleh(syaratDahak(48)), [])
  assert.deepEqual(boleh(syaratDahak(49)), ['2'])
  assert.deepEqual(boleh(syaratDahak(140)), ['2', '5'])
  assert.deepEqual(boleh(syaratDahak(170)), ['2', '5', '6'])
})

test('"sembuh" butuh hari ke-180, dahak akhir negatif, dan satu negatif sebelumnya', () => {
  const n = (bulan, hasil = 'negatif') => ({ bulan, hasil })
  const sembuh = (hari, dahak, klinis) => syaratAkhir({ hari, dahak, klinis }).sembuh === null
  assert.equal(sembuh(180, [n(2), n(6)]), true)
  assert.equal(sembuh(179, [n(2), n(6)]), false)
  assert.equal(sembuh(180, [n(6)]), false)
  assert.equal(sembuh(180, [n(2), n(6, 'positif')]), false)
  assert.equal(sembuh(180, [n(2), n(6)], true), false)
  assert.equal(syaratAkhir({ hari: 150, dahak: [n(5, 'positif')] }).gagal, null)
  assert.notEqual(syaratAkhir({ hari: 150, dahak: [] }).gagal, null)
})

test('kontak serumah: bergejala dirujuk, balita sehat diprioritaskan untuk pencegahan', () => {
  assert.equal(nilaiKontak(30, ['Batuk 2 minggu atau lebih']), 'rujuk')
  assert.equal(nilaiKontak(3, []), 'tpt')
  assert.equal(nilaiKontak(5, []), 'aman')
})

test('isi peristiwa yang aneh ditolak', () => {
  assert.equal(cekPeristiwa('dosis', { cara: 'pmo' }), null)
  assert.equal(cekPeristiwa('keluhan', { gejala: ['mual', 'mual'], sejak: 'Hari ini' }), null)
  assert.equal(cekPeristiwa('pesan', { dari: 'pasien', teks: '   ' }), null)
  assert.equal(cekPeristiwa('kunjungan', { bertemu: true, sisa: -1, seharusnya: 0, alasan: [], tindakan: [] }), null)
  assert.equal(cekPeristiwa('constructor', {}), null)
})

test('data demo: 47 pasien, 3 perlu tindakan, 7 pantau, 37 sesuai jalur', () => {
  const { by } = summarize(PATIENTS)
  assert.deepEqual([PATIENTS.length, by.merah.length, by.kuning.length, by.hijau.length], [47, 3, 7, 37])
})
