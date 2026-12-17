// Data demo (semua nama dan angka fiktif), ditambah fungsi tanggal, strip, dan ringkasan yang dipakai semua layar.
import { DESA } from './aturan.js'
import { turunkan } from './peristiwa.js'
import { ORANG } from './orang.js'

// "Hari ini" di prototipe dibuat tetap supaya tampilan selalu sama saat dipresentasikan.
// Sistem asli (/app) menggantinya dengan tanggal dari server setiap kali data dimuat.
export let TODAY = new Date(2026, 11, 14) // Senin, 14 Desember 2026
export function aturHariIni(iso) {
  if (toISODate(TODAY) !== iso) TODAY = parseDate(iso)
}
export const STRIP_DAYS = 28
export const TOTAL_DAYS = 180
export const INTENSIVE_DAYS = 56

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const HARI_PANJANG = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const BULAN_PANJANG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

export function addDays(date, n) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}
export const dayShort = (d) => HARI[d.getDay()]
export const HARI_TAMPIL = { hari: (d) => HARI_PANJANG[d.getDay()], bulan: (d) => BULAN[d.getMonth()] }
export const fmtShort = (d) => `${d.getDate()} ${BULAN[d.getMonth()]}`
export const fmtLong = (d) =>
  `${HARI_PANJANG[d.getDay()]}, ${d.getDate()} ${BULAN_PANJANG[d.getMonth()]} ${d.getFullYear()}`
export const fmtWithDay = (d) => `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]}`

/**
 * Kode status per hari pada strip:
 *  o  diminum, video terverifikasi
 *  p  diminum, dikonfirmasi PMO langsung (tanpa video)
 *  v  video terkirim, menunggu verifikasi petugas
 *  m  terlewat
 *  t  hari ini, belum diminum
 *  h  obat ditahan atas arahan puskesmas (hanya di sistem asli), tidak dihitung terlewat
 *  -  belum mulai pengobatan, atau sebelum pasien didaftarkan di aplikasi
 */
export const STATUS = {
  o: 'Diminum · video terverifikasi',
  p: 'Diminum · dikonfirmasi PMO',
  v: 'Video menunggu verifikasi',
  m: 'Terlewat',
  t: 'Hari ini · belum diminum',
  h: 'Obat ditahan · arahan puskesmas',
  '-': 'Belum mulai pengobatan',
}

// events: { hariLalu: kode }. 0 = hari ini.
function makeStrip(day, events = {}) {
  const out = []
  for (let ago = STRIP_DAYS - 1; ago >= 0; ago--) {
    if (ago >= day) out.push('-')
    else if (events[ago]) out.push(events[ago])
    else out.push(ago === 0 ? 't' : 'o')
  }
  return out
}

// PRNG kecil supaya data "acak" tetap sama setiap kali dibuka.
function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const RED_AND_YELLOW = [
  {
    name: 'Rudi Hartono', age: 41, sex: 'L', day: 47, desa: 'Sukamaju', rt: '03',
    pmo: { name: 'Wati', rel: 'istri' },
    contacts: [
      { id: 1, nama: 'Wati', hubungan: 'istri', umur: 38 },
      { id: 2, nama: 'Bagas', hubungan: 'anak', umur: 12 },
      { id: 3, nama: 'Nisa', hubungan: 'anak', umur: 4 },
      { id: 4, nama: 'Mbah Sumi', hubungan: 'ibu', umur: 67 },
    ],
    events: { 1: 'm', 2: 'm', 3: 'm', 9: 'p', 16: 'p', 22: 'm' },
    reasons: [
      [40, '3 dosis terlewat berturut-turut (Jum–Min)'],
      [25, 'Terlambat ambil obat 3 hari'],
      [15, 'Melapor mual dan muntah hari Kamis'],
      [6, '9 hari lagi masuk fase lanjutan'],
    ],
    log: [
      ['Min', 'Pengingat ke-3 tidak dibuka'],
      ['Sab', 'Pesan ke PMO belum dibalas'],
      ['Kam', 'Lapor efek samping: mual, muntah 2×'],
      ['Kam', 'Video diverifikasi · Ns. Rina'],
    ],
  },
  {
    name: 'Siti Aminah', age: 34, sex: 'P', day: 112, desa: 'Cibeureum', rt: '07',
    pmo: { name: 'Hendra', rel: 'suami' },
    events: { 1: 'm', 2: 'm', 5: 'p', 12: 'p', 19: 'p' },
    reasons: [
      [30, '2 dosis terlewat berturut-turut'],
      [28, 'Efek samping berat: ruam dan gatal di kulit'],
      [20, 'Tidak membalas pesan selama 4 hari'],
    ],
    log: [
      ['Sab', 'Lapor efek samping: ruam kulit, gatal'],
      ['Sab', 'Triase otomatis: perlu dokter'],
      ['Kam', 'Video diverifikasi · Ns. Rina'],
    ],
  },
  {
    name: 'Yohanes Bria', age: 58, sex: 'L', day: 19, desa: 'Margahayu', rt: '02',
    pmo: null,
    events: { 1: 'm', 3: 'm', 4: 'm', 6: 'm', 8: 'p', 10: 'm' },
    reasons: [
      [35, 'Kepatuhan 14 hari terakhir 64%'],
      [24, 'Belum ambil obat, terlambat 2 hari'],
      [15, 'Tinggal sendiri, belum punya PMO'],
    ],
    log: [
      ['Sab', 'Jadwal ambil obat terlewat'],
      ['Kam', 'Kader Pak Udin berkunjung, pasien tidak di rumah'],
      ['Rab', 'Video diverifikasi · Ns. Rina'],
    ],
  },
  {
    name: 'Ahmad Fauzi', age: 29, sex: 'L', day: 51, desa: 'Sukasari', rt: '05',
    pmo: { name: 'Ibu Nani', rel: 'ibu' },
    events: { 0: 'v', 2: 'm', 5: 'p', 8: 'm' },
    reasons: [
      [27, '2 dosis terlewat dalam 10 hari terakhir'],
      [15, '5 hari lagi masuk fase lanjutan'],
      [10, 'Melapor nyeri sendi ringan'],
    ],
  },
  {
    name: 'Dewi Lestari', age: 45, sex: 'P', day: 88, desa: 'Cipadung', rt: '01',
    pmo: { name: 'Rani', rel: 'anak' },
    events: { 0: 'v', 4: 'm', 5: 'm' },
    reasons: [
      [30, '2 dosis terlewat berturut-turut (Rab–Kam)'],
      [18, 'Nomor HP tidak aktif sejak Jumat'],
    ],
  },
  {
    name: 'Bambang Susilo', age: 63, sex: 'L', day: 140, desa: 'Sukamaju', rt: '09',
    pmo: { name: 'Sri', rel: 'istri' },
    events: { 1: 'm', 11: 'm', 18: 'm', 4: 'p', 5: 'p' },
    reasons: [
      [25, '3 dosis terlewat dalam 28 hari'],
      [20, 'Terlambat ambil obat 1 hari'],
    ],
  },
  {
    name: 'Fitri Handayani', age: 22, sex: 'P', day: 9, desa: 'Mekarwangi', rt: '04',
    pmo: { name: 'Pak Darto', rel: 'ayah' },
    events: { 0: 'v', 3: 'm' },
    reasons: [
      [24, 'Melapor mual dan tidak nafsu makan'],
      [20, 'Minggu pertama pengobatan, belum terbiasa'],
    ],
    lowConfidence: true,
  },
  {
    name: 'Markus Lede', age: 37, sex: 'L', day: 65, desa: 'Margahayu', rt: '06',
    pmo: { name: 'Yuliana', rel: 'istri' },
    events: { 2: 'm', 6: 'p', 7: 'p', 13: 'm' },
    reasons: [
      [23, '2 dosis terlewat dalam 14 hari'],
      [20, 'Akan pindah kerja ke luar kota minggu depan'],
    ],
  },
  {
    name: 'Rahmat Hidayat', age: 50, sex: 'L', day: 120, desa: 'Cibeureum', rt: '02',
    pmo: { name: 'Aisyah', rel: 'istri' },
    events: { 0: 'o', 1: 'p', 2: 'p', 3: 'p', 4: 'p', 5: 'm' },
    reasons: [
      [22, '4 hari terakhir tanpa video, hanya konfirmasi PMO'],
      [20, '1 dosis terlewat minggu ini'],
    ],
  },
  {
    name: 'Lilis Suryani', age: 31, sex: 'P', day: 30, desa: 'Sukasari', rt: '08',
    pmo: { name: 'Asep', rel: 'suami' },
    events: { 0: 'v', 9: 'm', 15: 'm' },
    reasons: [
      [21, '2 dosis terlewat dalam 28 hari'],
      [20, 'Berat badan turun 1 kg dalam 2 minggu'],
    ],
  },
]

const GREEN_NAMES = [
  ['Sari Wulandari', 'P'], ['Agus Prasetyo', 'L'], ['Maria Ngongo', 'P'], ['Wayan Sudarma', 'L'],
  ['Nur Hidayah', 'P'], ['Joko Santoso', 'L'], ['Andi Saputra', 'L'], ['Rina Marlina', 'P'],
  ['Hendra Gunawan', 'L'], ['Yuliana Kase', 'P'], ['Made Ayu Lestari', 'P'], ['Teguh Wibowo', 'L'],
  ['Nyoman Sukarta', 'L'], ['Ratna Sari', 'P'], ['Fajar Nugroho', 'L'], ['Intan Permata', 'P'],
  ['Rizky Ramadhan', 'L'], ['Kristina Manek', 'P'], ['Slamet Riyadi', 'L'], ['Ani Rohani', 'P'],
  ['Dedi Kurniawan', 'L'], ['Mega Puspita', 'P'], ['Yusuf Maulana', 'L'], ['Sri Wahyuni', 'P'],
  ['Ilham Akbar', 'L'], ['Desi Ratnasari', 'P'], ['Petrus Tefa', 'L'], ['Wulan Septiani', 'P'],
  ['Budi Santoso', 'L'], ['Nita Anggraini', 'P'], ['Arif Rahman', 'L'], ['Gede Wirawan', 'L'],
  ['Siska Amelia', 'P'], ['Hasan Basri', 'L'], ['Eka Prasetya', 'L'], ['Oktaviani Lubis', 'P'],
  ['Samuel Pah', 'L'],
]

const PMO_REL = { L: ['istri', 'ibu', 'kakak', 'anak'], P: ['suami', 'ibu', 'kakak', 'anak'] }
const PMO_NAMES = ['Dimas', 'Yati', 'Rosa', 'Imam', 'Lestari', 'Bayu', 'Tuti', 'Kadek', 'Ana', 'Rudy']

export function tierOf(score) {
  if (score >= 70) return 'merah'
  if (score >= 40) return 'kuning'
  return 'hijau'
}
export const TIER_LABEL = {
  merah: 'Perlu tindakan',
  kuning: 'Pantau',
  hijau: 'Sesuai jalur',
}

export function adherence(strip) {
  let due = 0
  let taken = 0
  for (const c of strip) {
    if (c === '-' || c === 't' || c === 'h') continue
    due++
    if (c !== 'm') taken++
  }
  return due ? Math.round((taken / due) * 100) : 100
}

export function initials(name) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
}

function finish(p, i) {
  const phase = p.day <= INTENSIVE_DAYS ? 'intensif' : 'lanjutan'
  const startDate = addDays(TODAY, -(p.day - 1))
  const pickupIn = ((i * 3) % 6) + 1
  const sputumDays = [56, 150, 180].find((d) => d > p.day) ?? 180
  return {
    ...p,
    id: `TB-SKM-${String(108 + i * 7).padStart(4, '0')}`,
    phone: `08${12 + (i % 7)}-••••-${String(1000 + ((i * 7919) % 9000)).slice(0, 4)}`,
    phase,
    phaseLeft: phase === 'intensif' ? INTENSIVE_DAYS - p.day : TOTAL_DAYS - p.day,
    startDate,
    nextPickup: addDays(TODAY, p.pickupLate ? -p.pickupLate : pickupIn),
    nextSputum: addDays(startDate, sputumDays - 1),
    sputumMonth: Math.round(sputumDays / 30),
    tier: tierOf(p.score),
  }
}

function build() {
  const list = []

  RED_AND_YELLOW.forEach((p, i) => {
    const score = p.reasons.reduce((s, [pts]) => s + pts, 0)
    list.push(
      finish(
        {
          ...p,
          score,
          strip: makeStrip(p.day, p.events),
          pickupLate: Number(
            p.reasons.map(([, t]) => t.match(/ambil obat.*?(\d+) hari/)).find(Boolean)?.[1] ?? 0,
          ),
          reasons: p.reasons.map(([pts, text]) => ({ pts, text })),
        },
        i,
      ),
    )
  })

  const rand = mulberry32(20261214)
  GREEN_NAMES.forEach(([name, sex], j) => {
    const i = j + RED_AND_YELLOW.length
    let day = 6 + Math.floor(rand() * 170)
    let events = {}
    let todayCode
    // satu pasien sampai di hari terakhir, untuk mencoba menutup pengobatan
    if (name === 'Sri Wahyuni') day = TOTAL_DAYS
    if (name === 'Sari Wulandari') {
      // pasien di aplikasi mobile (lihat Figma: Bu Sari, hari ke-23)
      day = 23
      events = { 5: 'm', 12: 'p' }
      todayCode = 't'
    } else {
      for (let ago = 1; ago < STRIP_DAYS; ago++) {
        const r = rand()
        if (r < 0.025) events[ago] = 'm'
        else if (r < 0.13) events[ago] = 'p'
      }
      const r = rand()
      todayCode = r < 0.19 ? 'v' : r < 0.6 ? 'o' : 't'
      // jangan sampai dua hari berturut-turut terlewat untuk pasien hijau
      for (let ago = 1; ago < STRIP_DAYS - 1; ago++) {
        if (events[ago] === 'm' && events[ago + 1] === 'm') delete events[ago + 1]
      }
    }
    events[0] = todayCode
    const strip = makeStrip(day, events)
    const missed = strip.filter((c) => c === 'm').length
    const reasons = []
    if (missed) reasons.push({ pts: Math.min(24, 10 * missed), text: `${missed} dosis terlewat dalam 28 hari` })
    if (day <= 14) reasons.push({ pts: 10, text: 'Dua minggu pertama pengobatan' })
    const others = reasons.reduce((s, r) => s + r.pts, 0)
    const base = Math.max(1, Math.min(4 + Math.floor(rand() * 8), 36 - others))
    reasons.push({ pts: base, text: 'Faktor dasar (usia, jarak ke puskesmas)' })
    const score = reasons.reduce((s, r) => s + r.pts, 0)
    const age = 19 + Math.floor(rand() * 50)
    const pmoName = PMO_NAMES[j % PMO_NAMES.length]
    list.push(
      finish(
        {
          name,
          sex,
          age: name === 'Sari Wulandari' ? 38 : age,
          day,
          desa: DESA[j % DESA.length],
          rt: String(1 + (j % 9)).padStart(2, '0'),
          pmo:
            name === 'Sari Wulandari'
              ? { name: 'Dimas', rel: 'anak' }
              : { name: pmoName, rel: PMO_REL[sex][j % 4] },
          weight: name === 'Sari Wulandari' ? 57 : null, // 4 tablet KDT, sama dengan yang tampil di HP
          strip,
          score,
          reasons,
          lowConfidence: j === 9,
        },
        i,
      ),
    )
  })

  return list
    .map(({ events, ...p }) =>
      terapkan({
        ...p,
        video: p.strip[STRIP_DAYS - 1] === 'v' ? aiCheck(p) : null,
        contacts: p.contacts ?? [],
        reminder: null,
        weight: p.weight ?? null,
        testBasis: null,
        events: peristiwaDasar(p),
      }),
    )
    .sort((a, b) => b.score - a.score)
}

/** Peristiwa sebelum hari ini yang sudah tercatat di data demo. */
function peristiwaDasar(p) {
  const out = []
  const tambah = (tgl, jam, jenis, data) => out.push({ jenis, at: `${toISODate(tgl)}T${jam}:00.000Z`, dasar: true, ...data })
  for (const [hari, bulan] of [
    [INTENSIVE_DAYS, 2],
    [150, 5],
  ]) {
    if (p.day > hari) tambah(addDays(p.startDate, hari - 1), '03:30', 'dahak', { bulan, hasil: 'negatif' })
  }
  if (p.name === 'Siti Aminah')
    tambah(addDays(TODAY, -2), '02:15', 'keluhan', { gejala: ['ruam', 'gatal'], sejak: '2–3 hari', tingkat: 'berat' })
  if (p.name === 'Sari Wulandari')
    tambah(addDays(TODAY, -1), '12:40', 'keluhan', { gejala: ['mual'], sejak: 'Hari ini', tingkat: 'ringan' })
  return out
}

/* ---------- data dari API (D1) ---------- */

export function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function toISODate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const daysBetween = (a, b) => Math.round((b - a) / 86400000)

/** Menghitung ulang strip, skor, dan status dari data dasar + peristiwa. Aman dipanggil berkali-kali. */
export function terapkan(p) {
  const base = p.base ?? { strip: p.strip, reasons: p.reasons }
  const kini = turunkan(base, p.events, ORANG.nyata ? Date.now() : null)
  const score = Math.min(100, kini.reasons.reduce((s, x) => s + x.pts, 0))
  // video dari HP pasien di demo belum punya hasil pra-cek sendiri: pakai simulasi yang sama
  const video = !ORANG.nyata && kini.dosisHp?.cara === 'video' ? { ...aiCheck(p), recordedAt: jamLokal(kini.dosisHp.at) } : p.video
  return { ...p, ...kini, base, video, score, tier: tierOf(score), lowConfidence: Boolean(video?.flagged) }
}

const pad2 = (n) => String(n).padStart(2, '0')
export function jamLokal(iso) {
  const d = new Date(iso)
  return `${pad2(d.getHours())}.${pad2(d.getMinutes())}`
}
/** "Hari ini" di demo dikunci, jadi semua yang baru dicatat dianggap terjadi hari ini. */
export const iniHari = (e) => (ORANG.nyata ? toISODate(new Date(e.at)) === toISODate(TODAY) : !e.dasar)
export function waktuPeristiwa(e) {
  if (iniHari(e)) return `Hari ini, ${jamLokal(e.at)}`
  const d = new Date(e.at)
  if (toISODate(d) === toISODate(addDays(TODAY, -1))) return `Kemarin, ${jamLokal(e.at)}`
  return `${fmtWithDay(d)}, ${jamLokal(e.at)}`
}

/** Versi pendek untuk daftar: jam saja kalau hari ini, selain itu tanggalnya. */
export function waktuSingkat(e) {
  if (!ORANG.nyata || iniHari(e)) return jamLokal(e.at)
  const d = new Date(e.at)
  return toISODate(d) === toISODate(addDays(TODAY, -1)) ? 'kemarin' : fmtShort(d)
}

/** Melengkapi data mentah dari API dengan nilai turunan (hari ke-, fase, skor, tingkat risiko). */
export function hydrate(r) {
  const startDate = parseDate(r.startDate)
  const nextPickup = parseDate(r.nextPickup)
  const day = daysBetween(startDate, TODAY) + 1
  const phase = day <= INTENSIVE_DAYS ? 'intensif' : 'lanjutan'
  const late = daysBetween(nextPickup, TODAY)
  return terapkan({
    ...r,
    startDate,
    day,
    phase,
    phaseLeft: phase === 'intensif' ? INTENSIVE_DAYS - day : TOTAL_DAYS - day,
    nextPickup,
    pickupLate: late > 0 ? late : 0,
    nextSputum: parseDate(r.nextSputum),
  })
}

// Hasil pra-pemeriksaan AI (simulasi) untuk video yang menunggu verifikasi.
export function aiCheck(p) {
  const seed = mulberry32(p.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0))
  const face = 0.9 + seed() * 0.09
  const pill = p.lowConfidence ? 0.48 + seed() * 0.1 : 0.86 + seed() * 0.12
  const swallow = 0.8 + seed() * 0.17
  const minute = String(Math.floor(seed() * 50) + 5).padStart(2, '0')
  return {
    recordedAt: `0${6 + Math.floor(seed() * 2)}.${minute}`,
    duration: 14 + Math.floor(seed() * 4),
    checks: [
      { label: 'Wajah cocok dengan foto terdaftar', value: face },
      { label: 'Tablet terlihat di tangan', value: pill },
      { label: 'Gerakan menelan terdeteksi', value: swallow },
    ],
    flagged: pill < 0.7,
  }
}

/**
 * Video yang menunggu dicek. Demo: satu per pasien, video hari ini. Sistem asli: p.videos dari server,
 * bisa lebih dari satu kalau video kemarin belum sempat dicek.
 */
const antreanVideo = (p) =>
  p.videos?.map((v) => ({ kunci: String(v.id), pasienId: p.id, video: v })) ??
  (p.strip[STRIP_DAYS - 1] === 'v' ? [{ kunci: p.id, pasienId: p.id, video: p.video ?? aiCheck(p) }] : [])

const berat = (p) => p.masuk.findLast((e) => e.tingkat === 'berat')
/** Kabar yang ditampilkan untuk seorang pasien: keluhan beratnya kalau ada, selain itu yang terbaru. */
export const kabarUtama = (p) => berat(p) ?? p.masuk.at(-1)

/** Pasien yang pengobatannya sudah ditutup (p.akhir) keluar dari antrean dan rata-rata kepatuhan. */
export function summarize(patients) {
  const by = { merah: [], kuning: [], hijau: [], selesai: [] }
  patients.forEach((p) => by[p.akhir ? 'selesai' : p.tier].push(p))
  const aktif = patients.filter((p) => !p.akhir)
  return {
    by,
    aktif,
    videos: aktif.flatMap(antreanVideo),
    rujukan: patients.filter((p) => p.rujukan),
    // keluhan berat selalu di atas, sisanya dari yang terbaru
    masuk: aktif
      .filter((p) => p.masuk.length)
      .sort((a, b) => Number(Boolean(berat(b))) - Number(Boolean(berat(a))) || b.masuk.at(-1).at.localeCompare(a.masuk.at(-1).at)),
    siapTutup: aktif.filter((p) => p.day >= TOTAL_DAYS),
    adherence: adherence(aktif.flatMap((p) => p.strip)),
  }
}

export const PATIENTS = build()
