// Nama-nama yang tampil di layar dan cara menyapa orang.
// Demo memakai tokoh tetap di bawah ini. Sistem asli (/app) menggantinya dengan akun yang sedang masuk.
import { DESA } from './aturan.js'

const DEMO = {
  nyata: false,
  puskesmas: { nama: 'Puskesmas Sukamaju', telepon: '', jam: '08.00–12.00', desa: DESA },
  petugas: { nama: 'Ns. Rina Kartika', panggil: 'Ns. Rina' },
  dokter: { nama: 'dr. Hana', panggil: 'dr. Hana' },
  kader: { nama: 'Pak Udin', panggil: 'Pak Udin' },
  saya: null, // sistem asli: { id, nama, panggil, peran }
}

export let ORANG = DEMO
/** Dipanggil sekali oleh sistem asli sesudah masuk (dan lagi kalau pengaturan puskesmas berubah). */
export function aturOrang(isi) {
  ORANG = { ...isi, nyata: true }
}

const GELAR = /^(ns|dr|drg|bdn|br|sr|apt|h|hj|pak|bapak|bu|ibu|mas|mbak)\.?$/i

/** "Ns. Rina Kartika" -> ["Rina", "Kartika"] */
const kataNama = (nama) => {
  const kata = String(nama ?? '').trim().split(/\s+/)
  const inti = kata.filter((k, i) => !(i < kata.length - 1 && GELAR.test(k)))
  return inti.length ? inti : kata
}
export const namaDepan = (nama) => kataNama(nama)[0]
/** Nama pendek yang tetap membawa gelar depannya: "Ns. Rina Kartika" -> "Ns. Rina". */
export function namaPanggil(nama) {
  const kata = String(nama ?? '').trim().split(/\s+/)
  return kata.length > 1 && GELAR.test(kata[0]) ? `${kata[0]} ${kata[1]}` : kata[0]
}
export const inisialNama = (nama) =>
  kataNama(nama)
    .slice(0, 2)
    .map((k) => k[0]?.toUpperCase() ?? '')
    .join('')

const DEWASA = 30 // di bawah umur ini lebih wajar disapa dengan nama

/** "Bu" / "Pak", atau '' untuk pasien muda yang disapa dengan namanya. */
export const gelarSapa = (p) => (p.age < DEWASA ? '' : p.sex === 'P' ? 'Bu' : 'Pak')
/** "Bu Sari", "Pak Rudi", atau "Fitri". */
export const panggilPasien = (p) => [gelarSapa(p), namaDepan(p.name)].filter(Boolean).join(' ')
/** Ekor kalimat: ", Bu" atau ", Pak", atau kosong. */
export const koma = (p) => (gelarSapa(p) ? `, ${gelarSapa(p)}` : '')
/** Pengganti "kamu" yang sopan untuk pasien: "Ibu" / "Bapak" / "kamu". awal: di awal kalimat. */
export function anda(p, awal = false) {
  const kata = { Bu: 'Ibu', Pak: 'Bapak' }[gelarSapa(p)] ?? 'kamu'
  return awal ? kata[0].toUpperCase() + kata.slice(1) : kata
}
/** Sebutan pasien di aplikasi PMO: anak menyebut "Ibu"/"Bapak", yang lain menyebut namanya. */
export const sebutPasien = (p) => (p.pmo?.rel === 'anak' && gelarSapa(p) ? anda(p) : namaDepan(p.name))

/** "Ibu Sari", "Bapak Rudi", atau "Fitri". */
export const sebutLengkap = (p) => (gelarSapa(p) ? `${anda(p, true)} ${namaDepan(p.name)}` : namaDepan(p.name))
/** Nama petugas, dokter, atau kader yang mencatat sesuatu; kalau tidak tercatat, nama yang bertugas. */
export const pencatat = (e, peran) => (e?.oleh ? namaPanggil(e.oleh) : ORANG[peran].panggil)

/** PMO dilihat dari HP pasien. */
export const namaPmo = (p) => (ORANG.nyata ? namaPanggil(p.pmo?.name ?? 'PMO') : 'Mas Dimas')

/** Waktu setempat -> "pagi" / "siang" / "sore" / "malam". Demo selalu pagi. */
export function waktuHari(jam = new Date().getHours()) {
  if (!ORANG.nyata) return 'pagi'
  return jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 18.5 ? 'sore' : 'malam'
}
