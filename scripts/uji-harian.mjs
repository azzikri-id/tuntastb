// Uji unit sistem asli (tanpa server): strip harian, faktor risiko, jadwal, pengingat, dan tanda tangan Web Push.
// Jalankan: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import { faktorHarian, geser, jadwalAmbilAwal, jadwalAmbilBerikut, jadwalDahak, masaTahan, susunHari, tanggalWIB } from '../src/data/harian.js'
import { susunPengingat } from '../server/app/pengingat.js'
import { beriTahu, endpointSah, kunciPublik } from '../server/app/notif.js'
import { cekSandi } from '../server/app/kunci.js'
import { rahasiaBaru } from './rahasia.mjs'

const MULAI = '2026-12-01'
const strip = (isi, lain = {}) => susunHari({ mulai: MULAI, hariIni: geser(MULAI, isi.length - 1), dosis: dosis(isi), ...lain }).join('')
/** 'oo.p' -> dosis diterima, diterima, tidak ada, lewat PMO, mulai dari MULAI. */
const dosis = (isi) =>
  new Map(
    [...isi].flatMap((c, i) => {
      const d = { o: { cara: 'video', keputusan: 'diterima' }, v: { cara: 'video', keputusan: null }, r: { cara: 'video', keputusan: 'rekam_ulang' }, p: { cara: 'pmo' } }[c]
      return d ? [[geser(MULAI, i), d]] : []
    }),
  )
const skor = (hari, lain) => Math.min(100, faktorHarian({ hari: [...hari], ...lain }).reduce((n, f) => n + f.pts, 0))
const DUA_PULUH = 'o'.repeat(20)

test('tanggal berganti tengah malam WIB, bukan UTC', () => {
  assert.equal(tanggalWIB('2026-12-16T16:59:00Z'), '2026-12-16')
  assert.equal(tanggalWIB('2026-12-16T17:00:00Z'), '2026-12-17')
})

test('strip dibentuk dari catatan dosis', () => {
  assert.equal(strip('o.pv.'), 'ompvt') // hari ini belum minum bukan terlewat
  assert.equal(strip('oor.'), 'oomt') // diminta rekam ulang tapi tidak direkam lagi
  assert.equal(strip('..oo', { tercatatSejak: geser(MULAI, 2) }), '--oo') // sebelum didaftarkan tidak dihitung
  assert.equal(strip('oo..', { ditutup: geser(MULAI, 1) }), 'oo--')
})

test('hari yang obatnya ditahan tidak dihitung terlewat', () => {
  const tahan = masaTahan([
    { jenis: 'keluhan', tingkat: 'berat', at: `${geser(MULAI, 1)}T03:00:00Z` },
    { jenis: 'dokter', keputusan: 'lanjut', at: `${geser(MULAI, 3)}T03:00:00Z` },
  ])
  assert.equal(strip('o....', { tahan }), 'ohhmt')
})

test('dosis yang terlewat beruntun menaikkan skor sendiri', () => {
  assert.equal(skor(DUA_PULUH + 't'), 0)
  const naik = [1, 2, 3, 5, 7].map((n) => skor(DUA_PULUH + 'm'.repeat(n) + 't'))
  assert.deepEqual(naik, [10, 30, 40, 55, 70])
})

test('terlambat ambil obat dan tanpa PMO ikut dihitung', () => {
  assert.equal(skor(DUA_PULUH + 't', { terlambatAmbil: 3 }), 25)
  assert.equal(skor(DUA_PULUH + 'mmmt', { terlambatAmbil: 3, adaPmo: false }), 80)
})

test('hari ini yang belum selesai tidak menambah skor', () => {
  assert.equal(skor(DUA_PULUH + 't'), skor(DUA_PULUH + 'o'))
})

test('jadwal ambil obat: sisa obat lama tidak hilang, yang terlambat dihitung dari hari ini', () => {
  assert.equal(jadwalAmbilBerikut({ jadwalLama: '2026-12-20', tanggal: '2026-12-17', hari: 14 }), '2027-01-03')
  assert.equal(jadwalAmbilBerikut({ jadwalLama: '2026-12-10', tanggal: '2026-12-17', hari: 14 }), '2026-12-31')
  assert.equal(jadwalAmbilAwal('2026-12-17', '2026-12-17'), '2026-12-31')
})

test('cek dahak berikutnya tidak mundur ke bulan yang sudah lewat', () => {
  const bulan = (dahak, lain) => jadwalDahak({ mulai: MULAI, dahak: dahak.map((b) => ({ bulan: b })), ...lain }).bulan
  assert.equal(bulan([]), 2)
  assert.equal(bulan([2]), 5)
  assert.equal(bulan([5]), 6)
  assert.equal(bulan([], { tercatatSejak: geser(MULAI, 90) }), 5) // didaftarkan sesudah bulan ke-3
})

test('pengingat: tepat waktu, dua jam kemudian ke PMO, dan tidak menyebut penyakit', () => {
  const p = { id: 'a', nama: 'Sari Wulandari', puskesmas: 'Puskesmas Sukamaju', jam_pengingat: '07.00', ingatkan_pmo: 1, akun_pasien: 1, akun_pmo: 2 }
  const jam = (wib) => new Date(Date.parse(`2026-12-17T${wib}:00+07:00`))
  const ke = (wib, lain) => susunPengingat([{ ...p, ...lain }], jam(wib)).map((x) => x.akunId)
  assert.deepEqual(ke('06:50'), [])
  assert.deepEqual(ke('07:00'), [1])
  assert.deepEqual(ke('07:20'), [1])
  assert.deepEqual(ke('07:30'), [])
  assert.deepEqual(ke('09:00'), [1, 2])
  assert.deepEqual(ke('09:00', { ingatkan_pmo: 0 }), [1])
  assert.deepEqual(ke('23:00', { jam_pengingat: '21.00' }), [1, 2])
  const semua = [...susunPengingat([p], jam('07:00')), ...susunPengingat([p], jam('09:00'))]
  for (const { judul, isi } of semua) assert.doesNotMatch(`${judul} ${isi}`, /tb\b|tbc|tuber|obat|pasien/i)
  assert.equal(new Set(semua.map((x) => `${x.akunId}${x.kunci}`)).size, semua.length)
})

test('Web Push: tanda tangan sah, tanpa isi, dan langganan yang mati dihapus', async () => {
  const env = { VAPID_JWK: (await rahasiaBaru()).VAPID_JWK }
  const alamat = ['https://fcm.googleapis.com/fcm/send/aktif', 'https://fcm.googleapis.com/fcm/send/mati']
  const perintah = []
  const db = {
    prepare: (sql) => ({
      bind: (...nilai) => ({
        all: async () => ({ results: sql.startsWith('INSERT') ? [{ akun_id: 7 }] : alamat.map((endpoint) => ({ endpoint })) }),
        run: async () => perintah.push([sql, nilai]),
      }),
    }),
  }
  const kiriman = []
  const asli = globalThis.fetch
  globalThis.fetch = async (url, opsi) => {
    kiriman.push(opsi)
    return new Response(null, { status: url.endsWith('mati') ? 410 : 201 })
  }
  try {
    assert.equal(await beriTahu(env, db, [{ akunId: 7, judul: 'a', isi: 'b' }]), 1)
  } finally {
    globalThis.fetch = asli
  }
  assert.equal(kiriman.length, 2)
  assert.ok(kiriman.every((k) => k.body === undefined))
  assert.match(perintah[0][0], /^DELETE FROM langganan/)
  assert.deepEqual(JSON.parse(perintah[0][1][0]), [alamat[1]])

  const [, token, publik] = kiriman[0].headers.authorization.match(/^vapid t=([^,]+), k=(.+)$/)
  assert.equal(publik, kunciPublik(env))
  const [kepala, isi, ttd] = token.split('.')
  assert.equal(JSON.parse(Buffer.from(isi, 'base64url')).aud, 'https://fcm.googleapis.com')
  const kunci = await crypto.subtle.importKey('raw', Buffer.from(publik, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kunci, Buffer.from(ttd, 'base64url'), Buffer.from(`${kepala}.${isi}`)))
})

test('alamat push di luar layanan browser ditolak', () => {
  assert.equal(endpointSah('https://fcm.googleapis.com/fcm/send/abc'), true)
  for (const a of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.jahat.id/x', 'https://127.0.0.1/x', 'bukan alamat']) assert.equal(endpointSah(a), false)
})

test('PIN yang mudah ditebak ditolak', () => {
  assert.equal(cekSandi('pasien', '739164'), null)
  for (const pin of ['123456', '000000', '12345', 'abcdef']) assert.notEqual(cekSandi('pasien', pin), null)
  assert.notEqual(cekSandi('staf', 'pendek'), null)
})
