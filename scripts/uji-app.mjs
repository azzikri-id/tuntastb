// Uji API sistem asli (/api/app/*): masuk, hak akses tiap peran, pemisahan data, video, dan hitungan harian.
// Hanya untuk server LOKAL, karena menulis ke database. Siapkan dulu: npm run app:siap
// Pakai: npm run test:app [-- http://127.0.0.1:8788]
import assert from 'node:assert/strict'
import { execFileSync, execSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { geser, tanggalWIB } from '../src/data/harian.js'

const BASIS = (process.argv[2] ?? 'http://127.0.0.1:8788').replace(/\/$/, '')
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(BASIS)) throw new Error('Uji ini hanya untuk server lokal.')
const HARI_INI = tanggalWIB()
const acakHp = () => `0899${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`

/** Satu orang dengan kuenya sendiri, seperti satu HP. */
class Orang {
  kue = ''
  async minta(metode, jalur, isi, { harap = [200, 201], header = {}, mentah = false } = {}) {
    const biner = isi instanceof Uint8Array
    const r = await fetch(`${BASIS}/api/app/${jalur}`, {
      method: metode,
      headers: { ...(metode === 'POST' && { origin: BASIS, 'content-type': 'application/json' }), ...(this.kue && { cookie: this.kue }), ...header },
      body: isi === undefined ? undefined : biner ? isi : JSON.stringify(isi),
    })
    const set = r.headers.get('set-cookie')
    if (set) {
      this.atribut = set
      this.kue = set.split(';')[0]
    }
    if (mentah) return r
    const j = await r.json()
    assert.ok([harap].flat().includes(r.status), `${metode} ${jalur} -> ${r.status} ${JSON.stringify(j)}`)
    return j
  }
  ambil = (jalur, o) => this.minta('GET', jalur, undefined, o)
  kirim = (jalur, isi = {}, o) => this.minta('POST', jalur, isi, o)
  aktifkan = (kode, sandi, lain = {}) => this.kirim('aktivasi', { kode, sandi, ...lain })
  catat = (pasienId, jenis, data, o, lain = {}) => this.kirim('peristiwa', { pasienId, jenis, data, ...lain }, o)
  pasien = async (id) => (await this.ambil(`pasien${id ? `?id=${id}` : ''}`)).pasien
}
/** Mengubah database lokal langsung, untuk mengandaikan hari-hari yang sudah lewat. */
function sql(perintah) {
  const folder = mkdtempSync(join(tmpdir(), 'uji-'))
  const berkas = join(folder, 'x.sql')
  writeFileSync(berkas, perintah)
  try {
    execSync(`npx wrangler d1 execute tuntastb-asli --local --yes --file "${berkas}"`, { stdio: ['ignore', 'ignore', 'pipe'] })
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

const uji = []
const it = (nama, fn) => uji.push([nama, fn])

const petugas = new Orang()
const petugas2 = new Orang()
const dokter = new Orang()
const kader = new Orang()
const sari = new Orang()
const dimas = new Orang()
const orangLain = new Orang()
const hpPetugas = acakHp()
const hpSari = acakHp()
const PIN = '739164'
let idSari, idLain, kodeSari, kodePmo, kodeLain

const DATA = { umur: 38, jenisKelamin: 'P', desa: 'Desa Uji', rt: '2', hasilTes: 'bta', beratBadan: 57, setujuVideo: true }

it('tanpa masuk, semua data tertutup', async () => {
  const tamu = new Orang()
  for (const j of ['saya', 'pasien', 'tim', 'video?dosis=1', 'denyut', 'notif']) await tamu.ambil(j, { harap: 401 })
  await tamu.catat('TB-UJI-0001', 'pesan', { teks: 'halo' }, { harap: 401 })
  await tamu.ambil('tidak-ada', { harap: 404 })
  await tamu.ambil('masuk', { harap: 405 })
})

it('petugas pertama mengaktifkan akun lewat kode sekali pakai', async () => {
  sql('DELETE FROM percobaan;') // sisa jatah dari uji sebelumnya
  const keluaran = execFileSync(process.execPath, ['scripts/akun-pertama.mjs'], { encoding: 'utf8' })
  const kode = keluaran.match(/k=([A-Z0-9-]+)/)[1]
  const info = await petugas.kirim('aktivasi/cek', { kode: kode.toLowerCase() })
  assert.deepEqual([info.peran, info.perluHp], ['petugas_tb', true])
  await petugas.aktifkan(kode, 'pendek', { nama: 'Ns. Uji Petugas', hp: hpPetugas, }).then(assert.fail, () => {})
  await petugas.aktifkan(kode, 'sandi-petugas', { nama: 'Ns. Uji Petugas', hp: hpPetugas })
  await new Orang().kirim('aktivasi', { kode, sandi: 'sandi-petugas' }, { harap: 404 })
  assert.equal((await petugas.ambil('saya')).saya.nama, 'Ns. Uji Petugas')
})

it('kue sesi tidak bisa dibaca skrip dan tidak ikut ke situs lain', () => {
  for (const a of ['__Host-ttb=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) assert.ok(petugas.atribut.includes(a), a)
})

it('permintaan dari situs lain ditolak', async () => {
  await petugas.kirim('puskesmas', {}, { harap: 403, header: { origin: 'https://situs-lain.example' } })
})

it('petugas mengisi profil puskesmas', async () => {
  const r = await petugas.kirim('puskesmas', { nama: 'X', kode: '1', desa: [] }, { harap: 400 })
  assert.deepEqual(Object.keys(r.galat).sort(), ['desa', 'jam', 'kode', 'nama'])
  const { puskesmas: p } = await petugas.ambil('saya')
  const desa = [...new Set([...p.desa, 'Desa Uji', 'Desa Jauh'])]
  await petugas.kirim('puskesmas', { nama: 'Puskesmas Uji', kode: p.siap ? p.kode : 'UJI', telepon: '021 555 0101', jam: '08.00–12.00', desa })
  assert.equal((await petugas.ambil('saya')).puskesmas.siap, true)
})

it('petugas mengundang petugas lain, dokter, dan kader', async () => {
  const undang = async (siapa, peran, nama, lain = {}) => {
    const r = await petugas.kirim('tim', { peran, nama, hp: acakHp(), ...lain })
    await siapa.aktifkan(r.kode[0].kode, 'sandi-staf-uji')
    return r
  }
  await undang(petugas2, 'petugas_tb', 'Ns. Kedua')
  await undang(dokter, 'dokter', 'dr. Uji')
  await undang(kader, 'kader', 'Pak Kader', { wilayah: ['Desa Uji'] })
  await petugas.kirim('tim', { peran: 'dokter', nama: 'dr. Kembar', hp: hpPetugas }, { harap: 409 })
  assert.ok((await petugas.ambil('tim')).tim.length >= 4)
})

it('pasien didaftarkan, kode pasien dan PMO dibuat', async () => {
  const salah = await petugas.kirim('pasien', { ...DATA, nama: 'Sari Uji', telepon: '', desa: 'Luar', mulai: '2030-01-01' }, { harap: 400 })
  assert.deepEqual(Object.keys(salah.galat).sort(), ['desa', 'mulai', 'telepon'])
  const r = await petugas.kirim('pasien', { ...DATA, nama: 'Sari Uji', telepon: hpSari, pmo: { nama: 'Dimas', hubungan: 'anak', telepon: hpSari } })
  idSari = r.id
  ;[kodeSari, kodePmo] = r.kode.map((k) => k.kode)
  assert.deepEqual(r.kode.map((k) => k.peran), ['pasien', 'pmo'])
  const dobel = await petugas.kirim('pasien', { ...DATA, nama: 'Sama Nomor', telepon: hpSari }, { harap: 409 })
  assert.ok(dobel.galat.telepon)
  const lain = await petugas.kirim('pasien', { ...DATA, nama: 'Orang Lain', desa: 'Desa Jauh', telepon: acakHp() })
  idLain = lain.id
  kodeLain = lain.kode[0].kode
  assert.notEqual(idLain, idSari)
})

it('pasien wajib menyetujui video dan memakai PIN yang tidak mudah ditebak', async () => {
  await sari.kirim('aktivasi', { kode: kodeSari, sandi: PIN }, { harap: 400 })
  await sari.kirim('aktivasi', { kode: kodeSari, sandi: '123456', setuju: true }, { harap: 400 })
  await sari.aktifkan(kodeSari, PIN, { setuju: true })
  await dimas.aktifkan(kodePmo, PIN)
  await orangLain.aktifkan(kodeLain, PIN, { setuju: true })
  // satu nomor HP keluarga: peran yang dipilih menentukan akunnya
  const hpKeluarga = new Orang()
  assert.equal((await hpKeluarga.kirim('masuk', { kelompok: 'pmo', hp: `+62${hpSari.slice(1)}`, sandi: PIN })).peran, 'pmo')
  assert.equal((await hpKeluarga.kirim('masuk', { kelompok: 'pasien', hp: hpSari, sandi: PIN })).peran, 'pasien')
})

it('pasien dan PMO hanya melihat datanya sendiri, tanpa skor dan catatan petugas', async () => {
  await petugas.kirim('peristiwa', { pasienId: idSari, jenis: 'tindakan', data: { kode: 'telepon', catatan: 'RAHASIA PETUGAS' } })
  for (const o of [sari, dimas]) {
    const semua = await o.pasien()
    assert.deepEqual(semua.map((p) => p.id), [idSari])
    const isi = JSON.stringify(semua)
    assert.ok(!isi.includes('RAHASIA') && !isi.includes('Dua minggu pertama'), 'catatan atau alasan skor bocor')
    assert.equal(semua[0].akses, undefined)
    assert.deepEqual(await o.pasien(idLain), [])
    await o.catat(idLain, o === sari ? 'pesan' : 'dosis', o === sari ? { teks: 'hai' } : { cara: 'pmo', alasan: 'Lainnya' }, { harap: 404 })
  }
})

it('setiap peran hanya bisa mencatat bagiannya', async () => {
  const coba = async (o, jenis, data, harap = 403) => o.catat(idSari, jenis, data, { harap })
  await coba(sari, 'dokter', { keputusan: 'lanjut' })
  await coba(sari, 'dahak', { bulan: 2, hasil: 'negatif' })
  await coba(sari, 'dosis', { cara: 'pmo', alasan: 'Lainnya' })
  await coba(dimas, 'pesan', { teks: 'x' })
  await coba(kader, 'akhir', { hasil: 'putus' })
  await coba(petugas, 'dokter', { keputusan: 'lanjut' })
  await coba(dokter, 'akhir', { hasil: 'sembuh' })
  for (const [o, jalur] of [[sari, 'tim'], [dimas, 'tim'], [kader, 'tim'], [dokter, 'tim'], [dokter, 'video?dosis=1'], [kader, 'video?dosis=1']]) await o.ambil(jalur, { harap: 403 })
  await kader.kirim('pasien', { ...DATA, nama: 'Tidak Boleh' }, { harap: 403 })
  await dokter.kirim('akun/kode', { akunId: 1 }, { harap: 403 })
})

it('pesan pasien tidak bisa menyamar sebagai petugas, dan PMO tidak membacanya', async () => {
  await sari.catat(idSari, 'pesan', { dari: 'petugas', teks: 'obat habis' })
  await petugas.catat(idSari, 'pesan', { teks: 'datang besok' })
  const pesan = (p) => p.events.filter((e) => e.jenis === 'pesan')
  const [p] = await sari.pasien()
  assert.deepEqual(pesan(p).map((e) => [e.dari, e.oleh]), [['pasien', undefined], ['petugas', 'Ns. Uji Petugas']])
  assert.equal(pesan((await dimas.pasien())[0]).length, 0)
})

const video = (isi = 4000) => new Uint8Array(isi).fill(7)
const kirimVideo = (o, rincian, pilihan = {}) =>
  o.minta('POST', 'dosis', pilihan.isi ?? video(), { harap: pilihan.harap, header: { 'content-type': pilihan.jenis ?? 'video/webm;codecs=vp8', 'x-rincian': JSON.stringify(rincian) } })
let dosisId
it('video pasien tersimpan, ditonton petugas, lalu dihapus sesudah diputuskan', async () => {
  await kirimVideo(sari, {}, { jenis: 'text/html', harap: 415 })
  await kirimVideo(sari, { durasi: 15 }, { isi: video(7 * 1024 * 1024), harap: 413 })
  await kirimVideo(dimas, { durasi: 15 }, { harap: 403 })
  await kirimVideo(sari, { durasi: 15, cek: [0.9, 0.8, 1] })
  await kirimVideo(sari, { durasi: 15 }, { harap: 409 }) // tidak bisa dua kali sehari
  const [p] = await petugas.pasien(idSari)
  assert.equal(p.strip.at(-1), 'v')
  assert.equal(p.videos.length, 1)
  dosisId = p.videos[0].id
  const r = await petugas.minta('GET', `video?dosis=${dosisId}`, undefined, { mentah: true })
  assert.deepEqual([r.status, r.headers.get('content-type'), r.headers.get('cache-control')], [200, 'video/webm', 'no-store'])
  assert.equal((await r.arrayBuffer()).byteLength, 4000)

  await petugas.kirim('verifikasi', { dosisId, keputusan: 'rekam_ulang' })
  assert.equal((await petugas.minta('GET', `video?dosis=${dosisId}`, undefined, { mentah: true })).status, 410)
  assert.equal((await sari.pasien())[0].strip.at(-1), 't')
  await petugas.kirim('verifikasi', { dosisId, keputusan: 'diterima' }, { harap: 409 })

  await kirimVideo(sari, { durasi: 14 }) // rekam ulang diterima
  const [q] = await petugas2.pasien(idSari)
  // dua petugas menekan tombol bersamaan: hanya satu yang tercatat
  const dua = await Promise.all([petugas, petugas2].map((o) => o.minta('POST', 'verifikasi', { dosisId: q.videos[0].id, keputusan: 'diterima' }, { mentah: true })))
  assert.deepEqual(dua.map((x) => x.status).sort(), [200, 409])
  assert.equal((await sari.pasien())[0].strip.at(-1), 'o')
  await dimas.catat(idSari, 'dosis', { cara: 'pmo', alasan: 'Lainnya' }, { harap: 409 })
})

it('hari yang lewat tanpa catatan otomatis terlewat dan menaikkan skor', async () => {
  const mulai = geser(HARI_INI, -10)
  sql(`UPDATE pasien SET tanggal_mulai='${mulai}', tercatat_sejak='${mulai}', ambil_obat='${geser(HARI_INI, -3)}' WHERE id='${idLain}';
    INSERT INTO dosis (pasien_id, tanggal, cara, direkam_pada, diterima_pada, keputusan) SELECT '${idLain}', date('${mulai}', '+'||value||' day'), 'video', '${mulai}T00:00:00Z', '${mulai}T00:00:00Z', 'diterima' FROM json_each('[0,1,2,3,4,5,6]');`)
  const [p] = await petugas.pasien(idLain)
  assert.equal(p.strip.slice(-11).join(''), 'ooooooommmt')
  const alasan = p.reasons.map((r) => r.text)
  assert.ok(alasan.includes('3 dosis terlewat berturut-turut'), alasan.join(' | '))
  assert.ok(alasan.includes('Terlambat ambil obat 3 hari'))
  assert.ok(alasan.includes('Belum punya PMO'))
  assert.ok(p.reasons.reduce((s, r) => s + r.pts, 0) >= 70, 'seharusnya merah')
  assert.equal((await orangLain.pasien())[0].semua.length, 11)
})

it('catatan susulan tanpa sinyal masuk ke hari yang benar, paling lama 3 hari', async () => {
  const kemarin = `${geser(HARI_INI, -1)}T03:00:00.000Z`
  await kirimVideo(orangLain, { at: kemarin, durasi: 15 })
  assert.equal((await petugas.pasien(idLain))[0].strip.slice(-3).join(''), 'mvt')
  await kirimVideo(orangLain, { at: `${geser(HARI_INI, -6)}T03:00:00.000Z`, durasi: 15 }, { harap: 400 })
  // kiriman ulang karena sinyal putus tidak tercatat dua kali
  const kunci = crypto.randomUUID()
  for (let i = 0; i < 2; i++) await orangLain.catat(idLain, 'pesan', { teks: 'kirim ulang' }, undefined, { kunci })
  assert.equal((await orangLain.pasien())[0].events.filter((e) => e.teks === 'kirim ulang').length, 1)
})

it('keluhan berat menahan obat sampai dokter memutuskan, dan hari itu tidak dihitung terlewat', async () => {
  await orangLain.catat(idLain, 'keluhan', { gejala: ['kuning'], sejak: 'Hari ini' })
  sql(`UPDATE peristiwa SET dibuat_pada='${geser(HARI_INI, -3)}T03:00:00.000Z' WHERE pasien_id='${idLain}' AND jenis='keluhan'`)
  assert.equal((await petugas.pasien(idLain))[0].strip.slice(-4).join(''), 'hhvt')
  await dokter.catat(idLain, 'dokter', { keputusan: 'henti_sementara', catatan: 'cek lab' })
  await dokter.catat(idLain, 'dokter', { keputusan: 'lanjut', catatan: '' }) // dokter bisa mengubah keputusan
  const [p] = await orangLain.pasien()
  assert.equal(p.events.findLast((e) => e.jenis === 'dokter').oleh, 'dr. Uji')
})

it('kader hanya melihat pasien di wilayah dan tugasnya', async () => {
  assert.deepEqual((await kader.pasien()).map((p) => p.id).filter((id) => [idSari, idLain].includes(id)), [idSari])
  await kader.catat(idLain, 'kunjungan', { bertemu: false, catatan: '' }, { harap: 404 })
  await kader.catat(idSari, 'skrining', { hasil: [{ kontakId: null, nama: 'Bayu', hubungan: 'anak', umur: 3, gejala: [] }] })
  const [p] = await petugas.pasien(idSari)
  assert.equal(p.contacts.length, 1)
  assert.equal(p.events.findLast((e) => e.jenis === 'skrining').hasil[0].kontakId, p.contacts[0].id)
  const [k] = await kader.pasien(idSari)
  assert.equal(k.events.filter((e) => e.jenis === 'pesan').length, 0)
})

it('ambil obat memajukan jadwal, dan tidak bisa dicatat berkali-kali', async () => {
  const sebelum = (await petugas.pasien(idSari))[0].nextPickup
  await petugas.catat(idSari, 'ambil', { hari: 14 })
  assert.equal((await petugas.pasien(idSari))[0].nextPickup, geser(sebelum, 14))
  await petugas.catat(idSari, 'ambil', { hari: 28 }, { harap: 409 })
})

it('mengganti PMO langsung menutup akses PMO lama', async () => {
  const r = await petugas.kirim('pasien/pmo', { pasienId: idSari, nama: 'Wati', hubungan: 'kakak', telepon: acakHp() })
  assert.equal(r.kode.length, 1)
  await dimas.ambil('pasien', { harap: 401 })
  await new Orang().kirim('masuk', { kelompok: 'pmo', hp: hpSari, sandi: PIN }, { harap: 401 })
})

it('kode baru mencabut akses lama: HP hilang tidak bisa dipakai lagi', async () => {
  const akses = (await petugas.pasien(idSari))[0].akses.find((a) => a.peran === 'pasien')
  const r = await petugas.kirim('akun/kode', { akunId: akses.id })
  await sari.ambil('saya', { harap: 401 })
  await new Orang().kirim('masuk', { kelompok: 'pasien', hp: hpSari, sandi: PIN }, { harap: 401 })
  await sari.aktifkan(r.kode[0].kode, '805213', { setuju: true })
  assert.equal((await sari.ambil('saya')).saya.pasienId, idSari)
})

it('persetujuan video bisa dicabut kalau ada PMO', async () => {
  await petugas.kirim('pasien/ubah', { pasienId: idLain, setujuVideo: false }, { harap: 400 })
  await petugas.kirim('pasien/ubah', { pasienId: idSari, setujuVideo: false, beratBadan: 60 })
  await kirimVideo(sari, { durasi: 15 }, { harap: 403 })
  const [p] = await petugas.pasien(idSari)
  assert.deepEqual([p.consent, p.weight], [false, 60])
})

it('menutup pengobatan menghentikan pencatatan, dan bisa dibuka lagi', async () => {
  await petugas.catat(idLain, 'akhir', { hasil: 'sembuh' }, { harap: 400 })
  await petugas.catat(idLain, 'akhir', { hasil: 'pindah' })
  await orangLain.catat(idLain, 'pesan', { teks: 'halo' }, { harap: 409 })
  await petugas.catat(idLain, 'buka', { catatan: 'salah pilih' })
  await orangLain.catat(idLain, 'pesan', { teks: 'halo' })
})

it('pemberitahuan tidak menyebut penyakit dan hanya diambil sekali', async () => {
  const { notif } = await orangLain.ambil('notif')
  assert.ok(notif.length > 0)
  assert.ok(notif.every((n) => !/tbc?\b|tuberkul|obat tb/i.test(`${n.judul} ${n.isi}`)), JSON.stringify(notif))
  assert.equal((await orangLain.ambil('notif')).notif.length, 0)
  await orangLain.kirim('langganan', { endpoint: 'https://jahat.example/x' }, { harap: 400 })
  await orangLain.kirim('langganan', { endpoint: 'http://fcm.googleapis.com/x' }, { harap: 400 })
})

it('versi data naik setiap ada perubahan, supaya dasbor tahu kapan memuat ulang', async () => {
  const { versi } = await petugas.ambil('denyut')
  await orangLain.catat(idLain, 'pesan', { teks: 'versi' })
  assert.ok((await petugas.ambil('denyut')).versi > versi)
})

it('isi yang aneh ditolak dengan rapi, bukan membuat server galat', async () => {
  for (const isi of [[], 'x', { pasienId: {}, jenis: 'pesan', data: { teks: 'a' } }, { pasienId: idSari, jenis: 'constructor', data: {} }, { pasienId: idSari, jenis: ['pesan'], data: null }]) {
    const r = await petugas.minta('POST', 'peristiwa', isi, { mentah: true })
    assert.ok(r.status >= 400 && r.status < 500, `${JSON.stringify(isi)} -> ${r.status}`)
  }
  await petugas.kirim('masuk', { kelompok: 'staf', hp: "' OR 1=1 --", sandi: 'x' }, { harap: 400 })
  await petugas.kirim('verifikasi', { dosisId: '1 OR 1=1', keputusan: 'diterima' }, { harap: 404 })
})

it('salah sandi 5 kali mengunci akun itu, termasuk kalau dicoba bersamaan', async () => {
  const hp = acakHp()
  const r = await petugas.kirim('tim', { peran: 'kader', nama: 'Kader Kunci', hp })
  await new Orang().aktifkan(r.kode[0].kode, 'sandi-yang-benar')
  const status = (await Promise.all(Array.from({ length: 12 }, () => new Orang().minta('POST', 'masuk', { kelompok: 'staf', hp, sandi: 'tebakan-salah' }, { mentah: true })))).map((x) => x.status)
  assert.equal(status.filter((s) => s === 401).length, 5, status.join())
  assert.equal(status.filter((s) => s === 429).length, 7)
  await new Orang().kirim('masuk', { kelompok: 'staf', hp, sandi: 'sandi-yang-benar' }, { harap: 429 })
})

it('keluar mematikan sesi di server, bukan hanya di browser', async () => {
  const kue = petugas2.kue
  await petugas2.kirim('keluar')
  petugas2.kue = kue
  await petugas2.ambil('saya', { harap: 401 })
})

it('menghapus pendaftaran yang keliru ikut menghapus akun dan catatannya', async () => {
  await petugas.kirim('pasien/hapus', { pasienId: idLain }, { harap: 409 }) // sudah lebih dari 7 hari
  await petugas.kirim('pasien/hapus', { pasienId: idSari })
  await sari.ambil('saya', { harap: 401 })
  sql(`DELETE FROM pasien WHERE id='${idLain}'`)
})

it('kode petugas tidak hangus kalau nomor HP-nya sudah dipakai akun lain', async () => {
  const kode = execFileSync(process.execPath, ['scripts/akun-pertama.mjs'], { encoding: 'utf8' }).match(/k=([A-Z0-9-]+)/)[1]
  const baru = new Orang()
  const isi = { nama: 'Ns. Petugas Darurat', hp: hpPetugas }
  const r = await baru.kirim('aktivasi', { kode, sandi: 'sandi-darurat', ...isi }, { harap: 409 })
  assert.ok(r.galat.hp)
  assert.equal(baru.kue, '')
  await baru.aktifkan(kode, 'sandi-darurat', { ...isi, hp: acakHp() })
  assert.equal((await baru.ambil('saya')).saya.nama, 'Ns. Petugas Darurat')
  await new Orang().kirim('masuk', { kelompok: 'staf', hp: hpPetugas, sandi: 'sandi-petugas' }) // akun lama tidak terganggu
})

let gagal = 0
for (const [nama, fn] of uji) {
  try {
    await fn()
    console.log(`  ✓ ${nama}`)
  } catch (e) {
    gagal++
    console.error(`  ✗ ${nama}\n    ${e.message}`)
  }
}
console.log(`\n${uji.length - gagal}/${uji.length} lolos (${BASIS})`)
process.exit(gagal ? 1 : 0)
