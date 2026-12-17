// Sumber data sistem asli. Bentuk datanya sama dengan demo, jadi semua layar bisa dipakai bersama.
import { aturHariIni, hydrate, terapkan } from '../data/patients'
import { ditangani } from '../data/api'
import { jarakHari, tanggalWIB } from '../data/harian'
import { cekPeristiwaAsli } from '../data/peristiwa'
import { isiAntrean, kirimAntrean, kosongkan, masukkan } from './antrean'
import { panggil } from './panggil'

let versi = null // versi data puskesmas yang terakhir dimuat
let hariDimuat = null

function bentuk(d) {
  aturHariIni(d.hariIni)
  hariDimuat = d.hariIni
  return d.pasien.map(hydrate).sort((a, b) => b.score - a.score)
}

async function ambil(id) {
  const d = await panggil(`pasien${id ? `?id=${encodeURIComponent(id)}` : ''}`)
  versi = d.versi
  return d
}

/* ---------- kabar bahwa ada data baru ---------- */

const pendengar = new Set()
const beriKabar = () => pendengar.forEach((fn) => fn({}))
async function periksa() {
  if (document.hidden || !pendengar.size || versi === null) return
  if (hariDimuat && tanggalWIB() > hariDimuat) return beriKabar() // hari berganti saat aplikasi terbuka
  try {
    if ((await panggil('denyut')).versi !== versi) beriKabar()
  } catch {
    /* dicoba lagi di putaran berikutnya */
  }
}
function dengarkan(fn) {
  pendengar.add(fn)
  if (pendengar.size === 1) {
    dengarkan.jam = setInterval(periksa, 45000)
    document.addEventListener('visibilitychange', periksa)
    window.addEventListener('online', periksa)
  }
  return () => {
    pendengar.delete(fn)
    if (pendengar.size) return
    clearInterval(dengarkan.jam)
    document.removeEventListener('visibilitychange', periksa)
    window.removeEventListener('online', periksa)
  }
}

/** Dipasang ke src/data/api.js lewat pakaiKlien(), dipakai dasbor petugas dan dokter. */
export const klien = {
  dengarkan,
  async muatPasien(id) {
    const pasien = bentuk(await ambil(id))
    return { sumber: 'asli', pasien, handled: ditangani(pasien) }
  },
  catat: (pasienId, jenis, data) => panggil('peristiwa', { pasienId, jenis, data }),
  simpanVerifikasi: (dosisId, keputusan) => panggil('verifikasi', { dosisId, keputusan }),
  daftarkanPasien: (d) => panggil('pasien', d),
}

/* ---------- HP: data terakhir disimpan supaya tetap bisa dibuka tanpa sinyal ---------- */

const SIMPANAN = 'ttb-data'
const SAYA = 'ttb-saya'
const baca = (kunci) => {
  try {
    return JSON.parse(localStorage.getItem(kunci))
  } catch {
    return null
  }
}
const tulis = (kunci, isi) => {
  try {
    if (isi === null) localStorage.removeItem(kunci)
    else localStorage.setItem(kunci, JSON.stringify(isi))
  } catch {
    /* penyimpanan penuh atau diblokir: aplikasi tetap jalan selama ada sinyal */
  }
}
export const sayaTersimpan = () => baca(SAYA)
export const simpanSaya = (isi) => tulis(SAYA, isi)
export async function lupakanSemua({ antrean = true } = {}) {
  tulis(SAYA, null)
  tulis(SIMPANAN, null)
  tulis('ttb-dilihat', null)
  tulis('ttb-momen', null)
  versi = null
  if (antrean) await kosongkan()
}

/** Data tersimpan dari hari sebelumnya digeser ke hari ini. Hari yang belum diketahui ditandai '-', bukan terlewat. */
function geserKe(d, hariIni) {
  const n = jarakHari(d.hariIni, hariIni)
  if (n <= 0) return d
  const maju = (s) => [...s.slice(0, -1), s.at(-1) === 't' ? '-' : s.at(-1), ...Array(n - 1).fill('-'), 't']
  return {
    ...d,
    hariIni,
    pasien: d.pasien.map((p) => {
      const strip = maju(p.strip).slice(-p.strip.length)
      return { ...p, strip, base: { ...p.base, strip }, ...(p.semua && { semua: maju(p.semua) }), events: p.events.filter((e) => e.jenis !== 'dosis') }
    }),
  }
}

/** Data terakhir yang tersimpan di HP, atau null. */
export function dataTersimpan() {
  const d = baca(SIMPANAN)
  return d?.pasien ? bentuk(geserKe(d, tanggalWIB())) : null
}
export async function muatHp() {
  const d = await ambil()
  tulis(SIMPANAN, { hariIni: d.hariIni, pasien: d.pasien })
  return bentuk(d)
}

/** Tampilkan catatan yang masih tertahan di HP seolah sudah tercatat, dengan tanda "menunggu sinyal". */
export function denganAntrean(list, antrean) {
  if (!antrean.length) return list
  return list.map((p) => {
    const milik = antrean.filter((a) => a.pasienId === p.id)
    if (!milik.length) return p
    const strip = [...p.base.strip]
    const events = [...p.events]
    for (const a of milik) {
      if (a.jenis === 'pengingat') continue
      const mundur = jarakHari(tanggalWIB(a.at), tanggalWIB())
      if (a.jenis === 'dosis' && mundur > 0) strip[strip.length - 1 - mundur] = a.data.cara === 'pmo' ? 'p' : 'v'
      else events.push({ ...a.data, jenis: a.jenis, at: a.at, tertunda: true })
    }
    return terapkan({ ...p, base: { ...p.base, strip }, reminder: milik.findLast((a) => a.jenis === 'pengingat')?.data ?? p.reminder, events })
  })
}

/**
 * Catat dari HP: masuk antrean dulu, lalu dicoba kirim. Mengembalikan 'terkirim' atau 'tertunda'.
 * Melempar Error kalau isinya ditolak server.
 */
export async function catatHp(akunId, pasienId, jenis, { video, ...isi }) {
  const data = cekPeristiwaAsli(jenis, isi)
  if (!data) throw new Error('Data belum lengkap.')
  const item = await masukkan({ akunId, pasienId, jenis, data, video })
  if (navigator.onLine === false) return titipkan()
  const { ditolak } = await kirimAntrean(akunId)
  if (ditolak.has(item.kunci)) throw new Error(ditolak.get(item.kunci))
  return (await isiAntrean()).some((x) => x.kunci === item.kunci) ? titipkan() : 'terkirim'
}

/** Minta browser mengirim antrean begitu ada sinyal, walaupun aplikasinya sudah ditutup (baru didukung Chrome). */
async function titipkan() {
  try {
    const r = await navigator.serviceWorker?.getRegistration('/app')
    await r?.sync?.register('antrean')
  } catch {
    /* dikirim saat aplikasi dibuka lagi */
  }
  return 'tertunda'
}
