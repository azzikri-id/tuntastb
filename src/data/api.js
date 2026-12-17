// Klien data untuk semua aplikasi (dasbor, pasien, PMO, kader, dokter).
// Sumber utama: API Pages Functions + D1. Kalau API tidak ada (npm run dev, hosting statis),
// catatan disimpan di browser dengan bentuk dan aturan yang sama, jadi demo tetap bisa dipakai.
import { PATIENTS, STRIP_DAYS, TODAY, addDays, hydrate, jamLokal, terapkan, toISODate } from './patients'
import { JADWAL_AWAL, faktorAwal, samarkanTelepon } from './aturan'
import { cekPeristiwa, namaTanggapan, syaratAkhir, syaratDahak } from './peristiwa'

// Sistem asli (/app) memasang kliennya sendiri di sini; tanpa itu semua fungsi di bawah melayani demo.
let asli = null
export const pakaiKlien = (klien) => (asli = klien)

const KUNCI_SESI = 'tuntastb-sesi'
const KUNCI_LOKAL = 'tuntastb-lokal'

/**
 * Setiap pengunjung demo mendapat id sesi acak yang disimpan di browser.
 * Perubahan disimpan dengan id ini, jadi tetap ada setelah halaman dimuat ulang
 * tanpa mengubah tampilan pengunjung lain.
 */
export function sesiDemo() {
  try {
    let s = localStorage.getItem(KUNCI_SESI)
    if (!s) {
      s = crypto.randomUUID?.() ?? `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(KUNCI_SESI, s)
    }
    return s
  } catch {
    return 'tanpa-penyimpanan'
  }
}

/* ---------- kabar antar-tab: dasbor langsung berubah saat HP di tab lain mengirim sesuatu ---------- */

const saluran = 'BroadcastChannel' in globalThis ? new BroadcastChannel('tuntastb') : null
const kabari = (isi) => saluran?.postMessage(isi)
/** Panggil fn({ pasienId, jenis }) setiap ada catatan baru dari tab lain. Mengembalikan fungsi berhenti. */
export function dengarkan(fn) {
  if (asli) return asli.dengarkan(fn)
  if (!saluran) return () => {}
  const on = (e) => fn(e.data)
  saluran.addEventListener('message', on)
  return () => saluran.removeEventListener('message', on)
}

/* ---------- penyimpanan lokal ---------- */

let memori = { pasien: [], peristiwa: {} } // dipakai kalau localStorage diblokir
function bacaLokal() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_LOKAL)) ?? { pasien: [], peristiwa: {} }
  } catch {
    return memori
  }
}
function tulisLokal(isi) {
  memori = isi
  try {
    localStorage.setItem(KUNCI_LOKAL, JSON.stringify(isi))
  } catch {
    /* tetap di memori */
  }
}
function daftarLokal() {
  const { pasien, peristiwa } = bacaLokal()
  return [...PATIENTS, ...pasien.map(hydrate)].map((p) => {
    const baru = peristiwa[p.id]
    if (!baru) return p
    const ingat = baru.findLast((e) => e.jenis === 'pengingat')
    const kontak = baru.filter((e) => e.jenis === 'skrining').flatMap((e) => e.hasil)
    const tambahan = kontak.filter((k) => !p.contacts.some((c) => c.id === k.kontakId))
    return terapkan({
      ...p,
      events: [...p.events, ...baru],
      reminder: ingat ? { jam: ingat.jam, kePmo: ingat.kePmo } : p.reminder,
      contacts: [...p.contacts, ...new Map(tambahan.map((k) => [k.kontakId, { id: k.kontakId, nama: k.nama, hubungan: k.hubungan, umur: k.umur }])).values()],
    })
  })
}
function tambahLokal(pasienId, e) {
  const isi = bacaLokal()
  const list = (isi.peristiwa[pasienId] ??= [])
  list.push({ at: new Date().toISOString(), ...e })
  tulisLokal(isi)
}

/* ---------- membaca ---------- */

let sumber = null // 'd1' | 'lokal', ditentukan saat pertama kali membaca

/** Semua pasien, atau satu pasien kalau id diisi. Tidak pernah gagal: jatuh ke data lokal. */
export async function muatPasien(id) {
  if (asli) return asli.muatPasien(id)
  let list
  try {
    // `npm run dev` hanya menjalankan Vite (tanpa Functions); pakai `npm run dev:full` untuk API + D1 lokal
    if (import.meta.env.DEV) throw new Error('API tidak dijalankan di mode dev')
    const r = await fetch(`/api/pasien?sesi=${encodeURIComponent(sesiDemo())}${id ? `&id=${encodeURIComponent(id)}` : ''}`, {
      headers: { accept: 'application/json' },
    })
    // tanpa Functions (mis. hosting statis biasa) jawabannya index.html: anggap API tidak tersedia
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('application/json')) throw new Error('API tidak tersedia')
    list = (await r.json()).pasien.map(hydrate)
    sumber = 'd1'
  } catch (e) {
    if (sumber === 'd1') throw e // sambungan putus di tengah jalan: jangan diam-diam pindah sumber
    sumber = 'lokal'
    list = daftarLokal().filter((p) => !id || p.id === id)
  }
  list.sort((a, b) => b.score - a.score)
  return { sumber, pasien: list, handled: ditangani(list) }
}

/** Pasien yang sudah ditanggapi petugas atau dokter: id -> { action, time } */
export function ditangani(list) {
  const out = {}
  for (const p of list) if (p.tanggapan) out[p.id] = { action: namaTanggapan(p.tanggapan), time: jamLokal(p.tanggapan.at) }
  return out
}

/* ---------- menulis ---------- */

async function kirim(path, body) {
  const r = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ sesi: sesiDemo(), ...body }),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok || !data.ok) {
    const e = new Error(data.pesan ?? `Gagal (${r.status})`)
    e.galat = data.galat
    throw e
  }
  return data
}

/** Mencatat satu peristiwa (lihat src/data/peristiwa.js). Melempar Error dengan pesan yang bisa ditampilkan. */
export async function catat(pasienId, jenis, data) {
  if (asli) return asli.catat(pasienId, jenis, data)
  if (sumber === 'd1') await kirim('/api/peristiwa', { pasienId, jenis, data })
  else {
    const isi = cekPeristiwa(jenis, data)
    if (!isi) throw new Error('Data belum lengkap.')
    if (jenis === 'akhir' || jenis === 'dahak') {
      const p = daftarLokal().find((x) => x.id === pasienId)
      const belum =
        jenis === 'dahak'
          ? syaratDahak(p.day)[isi.bulan]
          : syaratAkhir({ hari: p.day, dahak: p.dahak, klinis: p.testBasis === 'klinis' })[isi.hasil]
      if (belum) throw new Error(belum)
    }
    if (jenis === 'skrining') isi.hasil = isi.hasil.map((k, i) => ({ ...k, kontakId: k.kontakId ?? Date.now() + i }))
    tambahLokal(pasienId, { jenis, ...isi })
  }
  kabari({ pasienId, jenis })
}

/** dosisId hanya dipakai sistem asli, yang bisa punya lebih dari satu video menunggu per pasien. */
export async function simpanVerifikasi(pasienId, keputusan, dosisId) {
  if (asli) return asli.simpanVerifikasi(dosisId, keputusan)
  if (sumber === 'd1') await kirim('/api/verifikasi', { pasienId, keputusan })
  else {
    const isi = bacaLokal()
    const dariHp = isi.peristiwa[pasienId]?.findLast((e) => e.jenis === 'dosis')
    if (dariHp?.cara === 'video') {
      dariHp.keputusan = keputusan
      tulisLokal(isi)
    } else tambahLokal(pasienId, { jenis: 'verifikasi', keputusan })
  }
  kabari({ pasienId, jenis: 'verifikasi', keputusan })
}

export async function simpanTindakLanjut(pasienId, jenis, catatan) {
  if (asli) return asli.catat(pasienId, 'tindakan', { kode: jenis, catatan })
  if (sumber === 'd1') await kirim('/api/tindak-lanjut', { pasienId, jenis, catatan })
  else tambahLokal(pasienId, { jenis: 'tindakan', kode: jenis, catatan: catatan?.trim() ?? '' })
  kabari({ pasienId, jenis: 'tindakan', kode: jenis })
}

export async function aturUlangDemo() {
  if (sumber === 'd1') await kirim('/api/demo/reset', {})
  else tulisLokal({ pasien: [], peristiwa: {} })
  kabari({ jenis: 'reset' })
}

export async function daftarkanPasien(d) {
  if (asli) return asli.daftarkanPasien(d)
  if (sumber === 'd1') {
    const r = await kirim('/api/pasien', d)
    kabari({ pasienId: r.id, jenis: 'pasien' })
    return r
  }
  // pasien baru tanpa database: dibentuk dengan aturan yang sama seperti API
  const isi = bacaLokal()
  const nomor = Math.max(...[...PATIENTS, ...isi.pasien].map((p) => Number(p.id.slice(-4)))) + 1
  const id = `TB-SKM-${String(nomor).padStart(4, '0')}`
  isi.pasien.push({
    id,
    name: d.nama.trim(),
    age: d.umur,
    sex: d.jenisKelamin,
    desa: d.desa,
    rt: String(d.rt).padStart(2, '0'),
    phone: samarkanTelepon(d.telepon),
    startDate: toISODate(TODAY),
    weight: d.beratBadan,
    testBasis: d.hasilTes,
    pmo: d.pmo ? { name: d.pmo.nama.trim(), rel: d.pmo.hubungan } : null,
    strip: [...Array(STRIP_DAYS - 1).fill('-'), 't'],
    reasons: faktorAwal({ adaPmo: Boolean(d.pmo), setujuVideo: d.setujuVideo }),
    nextPickup: toISODate(addDays(TODAY, JADWAL_AWAL.ambilObat)),
    nextSputum: toISODate(addDays(TODAY, JADWAL_AWAL.cekDahak)),
    sputumMonth: 2,
    log: null,
    video: null,
    contacts: [],
    reminder: null,
    events: [],
  })
  tulisLokal(isi)
  kabari({ pasienId: id, jenis: 'pasien' })
  return { id }
}
