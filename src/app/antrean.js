// Catatan yang dibuat di HP masuk antrean dulu (IndexedDB), baru dikirim. Kalau tidak ada sinyal, catatannya tetap aman
// di HP dan dikirim begitu tersambung: saat aplikasi dibuka, saat sinyal kembali, atau oleh service worker (Chrome Android).
// Setiap catatan membawa "kunci" unik, jadi kiriman ulang tidak pernah tercatat dua kali di server.
import { GalatApi, bisaDicobaLagi, panggil } from './panggil'

const NAMA = 'tuntastb-app'
const TOKO = 'antrean'
const cadangan = new Map() // dipakai kalau IndexedDB diblokir (mis. mode penyamaran)

const janji = (r) =>
  new Promise((ok, gagal) => {
    r.onsuccess = () => ok(r.result)
    r.onerror = () => gagal(r.error)
  })
let pintu
const buka = () =>
  (pintu ??= (() => {
    const r = indexedDB.open(NAMA, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(TOKO, { keyPath: 'kunci' })
    return janji(r)
  })().catch((e) => {
    pintu = undefined
    throw e
  }))

async function toko(mode, kerja) {
  const db = await buka()
  const t = db.transaction(TOKO, mode)
  const hasil = await janji(kerja(t.objectStore(TOKO)))
  return hasil
}

export async function isiAntrean() {
  let simpanan = []
  try {
    simpanan = await toko('readonly', (s) => s.getAll())
  } catch {
    /* hanya cadangan di memori */
  }
  return [...simpanan, ...cadangan.values()].sort((a, b) => a.urut - b.urut)
}
async function taruh(item) {
  try {
    await toko('readwrite', (s) => s.put(item))
  } catch {
    cadangan.set(item.kunci, item)
  }
}
async function buang(kunci) {
  cadangan.delete(kunci)
  try {
    await toko('readwrite', (s) => s.delete(kunci))
  } catch {
    /* memang tidak ada */
  }
}
/** Kosongkan antrean. kecuali: id akun yang catatannya tetap disimpan. */
export async function kosongkan(kecuali = null) {
  for (const x of await isiAntrean()) if (x.akunId !== kecuali) await buang(x.kunci)
}

/** video: { byte: ArrayBuffer, jenis, durasi, cek }, hanya untuk dosis dari HP pasien. */
export async function masukkan({ akunId, pasienId, jenis, data, video }) {
  const kini = Date.now()
  const item = { kunci: crypto.randomUUID(), urut: kini, at: new Date(kini).toISOString(), akunId, pasienId, jenis, data, video }
  await taruh(item)
  return item
}

function kirimSatu({ kunci, at, pasienId, jenis, data, video }) {
  if (!video) return panggil('peristiwa', { pasienId, jenis, data, at, kunci })
  return panggil('dosis', undefined, {
    body: video.byte,
    headers: { 'content-type': video.jenis, 'x-rincian': JSON.stringify({ at, durasi: video.durasi, cek: video.cek }) },
    batas: 90000,
  })
}

async function jalankan(akunId) {
  const ditolak = new Map()
  let terkirim = 0
  for (const item of await isiAntrean()) {
    if (item.akunId !== akunId) continue
    try {
      await kirimSatu(item)
      terkirim++
    } catch (e) {
      if (!(e instanceof GalatApi)) throw e
      if (e.status === 401 || bisaDicobaLagi(e)) break // tetap di antrean, urutannya dijaga
      // dosis yang ternyata sudah tercatat (kiriman pertama sampai, jawabannya yang hilang) dianggap beres
      if (!(e.status === 409 && item.jenis === 'dosis')) ditolak.set(item.kunci, e.message)
    }
    await buang(item.kunci)
  }
  return { terkirim, ditolak }
}

let sedang = null
/** Kirim semua yang tertahan milik akun ini. Panggilan yang bersamaan digabung. */
export async function kirimAntrean(akunId) {
  if (sedang) await sedang.catch(() => {})
  sedang = jalankan(akunId).finally(() => (sedang = null))
  return sedang
}
