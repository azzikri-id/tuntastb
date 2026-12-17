// "Peristiwa" = semua yang dicatat lewat aplikasi pasien, PMO, kader, petugas, dan dokter.
// Dipakai bersama: API memvalidasi dan menyimpannya (functions/api/peristiwa.js), frontend menurunkan
// strip, faktor risiko, dan status rujukan darinya. Isi klinisnya contoh untuk prototipe dan perlu
// ditinjau tenaga kesehatan.
import { ORANG } from './orang.js'
import { tanggalWIB } from './harian.js'

export const KELUHAN = [
  { id: 'mual', label: 'Mual', saran: 'Minum obat sesudah makan ringan, atau menjelang tidur.' },
  { id: 'nafsu', label: 'Tidak nafsu makan', saran: 'Makan sedikit-sedikit tapi sering.' },
  { id: 'sendi', label: 'Nyeri sendi', saran: 'Petugas bisa memberi obat pereda nyeri. Jangan membeli obat sendiri tanpa bertanya.' },
  { id: 'kesemutan', label: 'Kesemutan di kaki atau tangan', saran: 'Petugas mungkin memberi vitamin B6.' },
  { id: 'gatal', label: 'Gatal tanpa ruam', saran: 'Biasanya ringan. Kalau muncul ruam, laporkan lagi.' },
  {
    id: 'kencing',
    label: 'Air kencing merah atau oranye',
    saran: 'Ini normal. Obat rifampisin membuat air kencing, keringat, dan air mata berwarna kemerahan.',
    normal: true,
  },
  { id: 'kuning', label: 'Kulit atau mata menguning', berat: true },
  { id: 'ruam', label: 'Ruam atau kulit melepuh', berat: true },
  { id: 'mata', label: 'Penglihatan kabur atau sulit membedakan warna', berat: true },
  { id: 'muntah', label: 'Muntah terus-menerus', berat: true },
]
export const SEJAK = ['Hari ini', '2–3 hari', 'Lebih dari seminggu']

export const ALASAN_PMO = ['HP pasien rusak', 'Tidak ada kuota', 'Pasien kesulitan merekam', 'Lainnya']
export const ALASAN_TIDAK_MINUM = [
  'Merasa sudah sembuh',
  'Efek samping',
  'Lupa',
  'Sedang bepergian',
  'Tidak ada yang mengingatkan',
  'Lainnya',
]
export const TINDAKAN_KADER = ['Minum obat di depan kader', 'Ingatkan atau tunjuk PMO', 'Sarankan ke puskesmas']
export const GEJALA_TB = ['Batuk 2 minggu atau lebih', 'Demam tanpa sebab', 'Berkeringat malam', 'Berat badan turun']
export const JAM_PENGINGAT = ['05.30', '06.00', '07.00', '08.00', '19.00', '21.00']

export const TINDAKAN_PETUGAS = {
  telepon: 'Telepon pasien',
  hubungi_pmo: 'Hubungi PMO',
  tunjuk_pmo: 'Tunjuk PMO baru',
  kunjungan_rumah: 'Jadwalkan kunjungan rumah',
  rujuk_dokter: 'Rujuk ke dokter',
}

/** pasien: kalimat yang dibaca pasien di HP. */
export const KEPUTUSAN_DOKTER = {
  lanjut: {
    label: 'Lanjutkan obat, atasi gejalanya',
    sub: 'Gejala diobati, dosis harian tetap jalan',
    pasien: 'Obat TBC tetap diminum seperti biasa. Gejalanya akan dibantu dengan obat lain.',
  },
  henti_sementara: {
    label: 'Hentikan obat sementara',
    sub: 'Sampai gejala hilang atau hasil lab keluar',
    pasien: 'Jangan minum obat TBC dulu sampai ada kabar dari puskesmas. Ini hanya sementara.',
  },
  periksa_lab: {
    label: 'Periksa laboratorium dulu',
    sub: 'Fungsi hati, atau TCM bila dahak masih positif',
    pasien: 'Datang ke puskesmas untuk periksa laboratorium. Bawa semua sisa obatmu.',
  },
  rujuk_rs: {
    label: 'Rujuk ke rumah sakit',
    sub: 'RS rujukan TBC kabupaten',
    pasien: 'Kamu dirujuk ke rumah sakit. Petugas akan menelepon untuk mengatur jadwalnya.',
  },
}

export const HASIL_AKHIR = {
  sembuh: { label: 'Sembuh', sub: 'Dahak negatif di akhir pengobatan dan sebelumnya', baik: true },
  lengkap: { label: 'Pengobatan lengkap', sub: 'Obat selesai, tanpa hasil dahak akhir', baik: true },
  gagal: { label: 'Gagal', sub: 'Dahak tetap positif di bulan ke-5 atau lebih' },
  putus: { label: 'Putus berobat', sub: 'Tidak minum obat 2 bulan berturut-turut atau lebih' },
  pindah: { label: 'Pindah', sub: 'Melanjutkan di fasilitas lain' },
  meninggal: { label: 'Meninggal', sub: 'Karena sebab apa pun selama pengobatan' },
}
export const BULAN_DAHAK = { 2: 'bulan ke-2', 5: 'bulan ke-5', 6: 'akhir pengobatan' }
const LAMA_PENGOBATAN = 180

/* ---------- aturan ---------- */

const cariKeluhan = (id) => KELUHAN.find((k) => k.id === id)
const kecil = (s) => s.charAt(0).toLowerCase() + s.slice(1)
/** ['mual', 'sendi'] -> "Mual, nyeri sendi" */
export const namaKeluhan = (ids) =>
  ids
    .map((id) => cariKeluhan(id)?.label ?? id)
    .map((l, i) => (i ? kecil(l) : l))
    .join(', ')

/** Tingkat bahaya sebuah laporan: satu gejala berat saja sudah membuat seluruh laporan berat. */
export function tingkatKeluhan(ids) {
  const dipilih = ids.map(cariKeluhan)
  if (dipilih.some((k) => k.berat)) return 'berat'
  if (dipilih.every((k) => k.normal)) return 'normal'
  return 'ringan'
}

/** Kontak serumah: bergejala = perlu tes; balita tanpa gejala = diutamakan untuk terapi pencegahan. */
export function nilaiKontak(umur, gejala) {
  if (gejala.length) return 'rujuk'
  return umur < 5 ? 'tpt' : 'aman'
}

/** Syarat tiap hasil akhir pengobatan. Nilai null = boleh dipilih, teks = alasan belum boleh. */
export function syaratAkhir({ hari, dahak, klinis = false }) {
  const belum = hari < LAMA_PENGOBATAN ? `Baru hari ke-${hari} dari ${LAMA_PENGOBATAN}.` : null
  const ada = (bulan, hasil) => dahak.some((d) => bulan.includes(d.bulan) && d.hasil === hasil)
  return {
    sembuh:
      belum ??
      (klinis
        ? 'Terdiagnosis klinis, pakai "Pengobatan lengkap".'
        : !ada([6], 'negatif')
          ? 'Perlu hasil dahak akhir yang negatif.'
          : !ada([2, 5], 'negatif')
            ? 'Perlu satu hasil negatif sebelumnya.'
            : null),
    lengkap: belum ?? (ada([6], 'positif') ? 'Dahak akhir positif.' : ada([6], 'negatif') && !klinis ? 'Dahak akhir negatif, pakai "Sembuh".' : null),
    gagal: ada([5, 6], 'positif') ? null : 'Belum ada dahak positif di bulan ke-5 atau lebih.',
    putus: null,
    pindah: null,
    meninggal: null,
  }
}

/** Kapan hasil dahak tiap bulan boleh dicatat. null = boleh, teks = alasan belum boleh. */
export function syaratDahak(hari) {
  const mulai = { 2: 49, 5: 140, 6: 170 } // sampel biasanya diambil sekitar seminggu sebelum jadwalnya
  return Object.fromEntries(Object.entries(mulai).map(([b, min]) => [b, hari < min ? `Belum waktunya, baru hari ke-${hari}.` : null]))
}

/* ---------- validasi ---------- */

const teks = (v, maks = 500) => (typeof v === 'string' ? v.trim().slice(0, maks) : '')
const pilihan = (v, daftar) => Array.isArray(v) && v.every((x) => daftar.includes(x)) && new Set(v).size === v.length
const bulat = (v, min, maks) => Number.isInteger(v) && v >= min && v <= maks

const PERIKSA = {
  dosis(d) {
    if (d.cara === 'video') return { cara: 'video', alasan: null }
    if (d.cara === 'pmo' && ALASAN_PMO.includes(d.alasan)) return { cara: 'pmo', alasan: d.alasan }
  },
  keluhan(d) {
    const ids = KELUHAN.map((k) => k.id)
    if (!pilihan(d.gejala, ids) || !d.gejala.length || !SEJAK.includes(d.sejak)) return
    return { gejala: d.gejala, sejak: d.sejak, tingkat: tingkatKeluhan(d.gejala) }
  },
  kunjungan(d) {
    const catatan = teks(d.catatan)
    if (d.bertemu === false) return { bertemu: false, sisa: null, seharusnya: null, alasan: [], tindakan: [], catatan }
    if (d.bertemu !== true || !bulat(d.sisa, 0, 999) || !bulat(d.seharusnya, 0, 999)) return
    if (!pilihan(d.alasan, ALASAN_TIDAK_MINUM) || !pilihan(d.tindakan, TINDAKAN_KADER) || !d.tindakan.length) return
    return { bertemu: true, sisa: d.sisa, seharusnya: d.seharusnya, alasan: d.alasan, tindakan: d.tindakan, catatan }
  },
  skrining(d) {
    if (!Array.isArray(d.hasil) || !d.hasil.length || d.hasil.length > 10) return
    const hasil = d.hasil.map((k) => {
      const nama = teks(k?.nama, 60)
      const hubungan = teks(k?.hubungan, 20)
      if (nama.length < 2 || !hubungan || !bulat(k.umur, 0, 110) || !pilihan(k.gejala, GEJALA_TB)) return null
      const kontakId = Number.isInteger(k.kontakId) ? k.kontakId : null
      return { kontakId, nama, hubungan, umur: k.umur, gejala: k.gejala, hasil: nilaiKontak(k.umur, k.gejala) }
    })
    if (hasil.every(Boolean)) return { hasil }
  },
  pesan(d) {
    const isi = teks(d.teks)
    if (isi && ['pasien', 'petugas'].includes(d.dari)) return { dari: d.dari, teks: isi }
  },
  pengingat(d) {
    if (JAM_PENGINGAT.includes(d.jam) && typeof d.kePmo === 'boolean') return { jam: d.jam, kePmo: d.kePmo }
  },
  dokter(d) {
    if (Object.hasOwn(KEPUTUSAN_DOKTER, d.keputusan)) return { keputusan: d.keputusan, catatan: teks(d.catatan) }
  },
  dahak(d) {
    if ([2, 5, 6].includes(d.bulan) && ['negatif', 'positif'].includes(d.hasil)) return { bulan: d.bulan, hasil: d.hasil }
  },
  akhir(d) {
    if (Object.hasOwn(HASIL_AKHIR, d.hasil)) return { hasil: d.hasil }
  },
}
export const JENIS_PERISTIWA = Object.keys(PERIKSA)

/** Jenis yang hanya ada di sistem asli. "buka" membatalkan penutupan pengobatan yang keliru. */
export const LAMA_OBAT = [7, 14, 28]
const PERIKSA_ASLI = {
  ...PERIKSA,
  tindakan(d) {
    if (Object.hasOwn(TINDAKAN_PETUGAS, d.kode)) return { kode: d.kode, catatan: teks(d.catatan) }
  },
  ambil(d) {
    if (LAMA_OBAT.includes(d.hari)) return { hari: d.hari }
  },
  buka(d) {
    const catatan = teks(d.catatan)
    if (catatan.length >= 3) return { catatan }
  },
}
export const JENIS_ASLI = Object.keys(PERIKSA_ASLI)
export function cekPeristiwaAsli(jenis, data) {
  if (!Object.hasOwn(PERIKSA_ASLI, jenis) || !data || typeof data !== 'object') return null
  return PERIKSA_ASLI[jenis](data) ?? null
}

/** Mengembalikan data yang sudah dirapikan, atau null kalau tidak valid. */
export function cekPeristiwa(jenis, data) {
  if (!Object.hasOwn(PERIKSA, jenis) || !data || typeof data !== 'object') return null
  return PERIKSA[jenis](data) ?? null
}

/* ---------- nilai turunan ---------- */

const JAWABAN_PETUGAS = new Set(['tindakan', 'dokter', 'akhir'])
// berapa hari sebuah catatan masih diperhitungkan di sistem asli
const BERLAKU = { keluhan: 7, beratDitangani: 14, kunjungan: 7, rujukanSelesai: 14, kabarKader: 3 }

/**
 * Menurunkan keadaan terkini dari data dasar + peristiwa (terurut dari yang paling lama).
 * Peristiwa dengan dasar: true adalah data awal; poinnya sudah termasuk di faktor risiko dasar.
 * kini: waktu sekarang (ms), hanya diisi sistem asli: catatan lama berhenti menambah skor. Di demo semuanya terjadi "hari ini".
 */
export function turunkan({ strip: stripDasar, reasons: faktorDasar }, peristiwa, kini = null) {
  const semua = (jenis) => peristiwa.filter((e) => e.jenis === jenis)
  const akhirnya = (jenis) => semua(jenis).at(-1) ?? null
  const masih = (e, hari) => kini === null || kini - Date.parse(e.at) <= hari * 864e5
  const strip = [...stripDasar]
  const iniHari = strip.length - 1

  const dosis = akhirnya('dosis')
  const verif = akhirnya('verifikasi')
  if (dosis) strip[iniHari] = dosis.cara === 'pmo' ? 'p' : { diterima: 'o', rekam_ulang: 't' }[dosis.keputusan] ?? 'v'
  else if (verif) strip[iniHari] = verif.keputusan === 'diterima' ? 'o' : 't'

  const dokter = akhirnya('dokter')
  const keluhan = akhirnya('keluhan')
  // satu hasil per bulan: yang terakhir dicatat berlaku
  const dahak = [2, 5, 6].map((b) => semua('dahak').filter((d) => d.bulan === b).at(-1)).filter(Boolean)
  // positif di bulan ke-2 tidak lagi dihitung kalau pemeriksaan sesudahnya negatif
  const dahakPositif = dahak.at(-1)?.hasil === 'positif' ? dahak.at(-1) : undefined
  const kunjungan = akhirnya('kunjungan')
  const sesudah = (e, lain) => Boolean(e && lain && lain.at >= e.at)

  const faktor = []
  // keluhan berat yang belum diputuskan dokter tetap dihitung walau sesudahnya ada keluhan ringan
  const beratTerbuka = semua('keluhan').findLast((e) => e.tingkat === 'berat' && !e.dasar && !sesudah(e, dokter))
  if (keluhan && !keluhan.dasar && (keluhan.tingkat !== 'normal' || beratTerbuka)) {
    const dinilai = beratTerbuka ?? keluhan
    const nama = kecil(namaKeluhan(dinilai.gejala))
    if (dinilai.tingkat === 'ringan') {
      if (masih(dinilai, BERLAKU.keluhan))
        faktor.push({ pts: Math.min(20, 5 + 5 * dinilai.gejala.length), text: `Melapor keluhan ringan: ${nama}` })
    } else if (!beratTerbuka) {
      if (masih(dokter, BERLAKU.beratDitangani)) faktor.push({ pts: 28, text: `Efek samping berat (${nama}), sudah ditangani dokter` })
    } else faktor.push({ pts: 70, text: `Keluhan berat: ${nama}. Perlu diperiksa hari ini` })
  }
  if (dahakPositif) {
    const label = `Dahak ${BULAN_DAHAK[dahakPositif.bulan]} masih positif`
    if (sesudah(dahakPositif, dokter)) faktor.push({ pts: 25, text: `${label}, sudah ditangani dokter` })
    else faktor.push({ pts: dahakPositif.bulan === 2 ? 40 : 70, text: label })
  }
  if (kunjungan && !kunjungan.bertemu && masih(kunjungan, BERLAKU.kunjungan)) faktor.push({ pts: 15, text: 'Kader berkunjung, pasien tidak di rumah' })
  faktor.sort((a, b) => b.pts - a.pts)

  // rujukan ke dokter: keluhan berat, dahak positif, atau dirujuk petugas
  const berat = semua('keluhan').findLast((e) => e.tingkat === 'berat')
  const pemicu = [
    berat && { sumber: 'keluhan', e: berat },
    dahakPositif && { sumber: 'dahak', e: dahakPositif },
    ...semua('tindakan')
      .filter((t) => t.kode === 'rujuk_dokter')
      .map((e) => ({ sumber: 'petugas', e })),
  ]
    .filter(Boolean)
    .sort((a, b) => a.e.at.localeCompare(b.e.at))
  const pemicuAkhir = pemicu.at(-1)
  const lama = pemicuAkhir && sesudah(pemicuAkhir.e, dokter) && dokter.keputusan !== 'henti_sementara' && !masih(dokter, BERLAKU.rujukanSelesai)
  const rujukan = pemicuAkhir && !lama
    ? {
        sumber: pemicuAkhir.sumber,
        at: pemicuAkhir.e.at,
        dasar: Boolean(pemicuAkhir.e.dasar),
        catatan: pemicu.findLast((x) => x.e.catatan)?.e.catatan ?? null,
        selesai: sesudah(pemicuAkhir.e, dokter),
      }
    : null

  // tanggapan terakhir petugas/dokter, dan kejadian baru yang belum ditanggapi sesudahnya
  const tanggapan = peristiwa
    .filter((e) => !e.dasar && (JAWABAN_PETUGAS.has(e.jenis) || (e.jenis === 'verifikasi' && e.keputusan === 'rekam_ulang')))
    .filter((e) => e.jenis !== 'akhir' || !sesudah(e, akhirnya('buka'))) // pengobatan yang dibuka lagi tidak lagi "sudah ditutup"
    .at(-1)
  const dibalas = peristiwa.filter((e) => !e.dasar && (JAWABAN_PETUGAS.has(e.jenis) || (e.jenis === 'pesan' && e.dari === 'petugas'))).at(-1)
  const masuk = peristiwa.filter(
    (e) =>
      !e.dasar &&
      (!dibalas || e.at > dibalas.at) &&
      ((e.jenis === 'keluhan' && e.tingkat !== 'normal') ||
        (e.jenis === 'pesan' && e.dari === 'pasien') ||
        (e.jenis === 'kunjungan' && masih(e, BERLAKU.kabarKader)) ||
        (e.jenis === 'skrining' && masih(e, BERLAKU.kabarKader) && e.hasil.some((k) => k.hasil !== 'aman'))),
  )
  // keluhan berat atau dahak positif yang baru membuat pasien kembali "belum ditangani"
  const genting = [beratTerbuka, dahakPositif && !dahakPositif.dasar && dahakPositif].filter(Boolean).some((e) => !sesudah(e, tanggapan))
  // di sistem asli "sudah ditangani" hanya berlaku sampai hari berganti
  const berlaku = tanggapan && (kini === null || tanggalWIB(tanggapan.at) === tanggalWIB(kini))

  return {
    strip,
    reasons: faktor.length ? [...faktor, ...faktorDasar] : faktorDasar,
    dosisHp: dosis,
    dokter,
    keluhan,
    dahak,
    kunjungan,
    skrining: akhirnya('skrining'),
    pesan: semua('pesan'),
    akhir: sesudah(akhirnya('akhir'), akhirnya('buka')) ? null : akhirnya('akhir'),
    beratTerbuka: beratTerbuka ?? null,
    rujukan,
    masuk,
    tanggapan: berlaku && !genting ? tanggapan : null,
  }
}

/** Nama singkat tanggapan petugas, untuk baris "sudah ditangani". */
export function namaTanggapan(e) {
  if (e.jenis === 'dokter') return `${e.oleh ?? ORANG.dokter.panggil}: ${kecil(KEPUTUSAN_DOKTER[e.keputusan].label)}`
  if (e.jenis === 'akhir') return `Pengobatan ditutup: ${kecil(HASIL_AKHIR[e.hasil].label)}`
  if (e.jenis === 'verifikasi') return 'Diminta rekam ulang'
  return TINDAKAN_PETUGAS[e.kode]
}

/** Satu kalimat untuk riwayat aktivitas di dasbor. */
export function kalimatPeristiwa(e) {
  switch (e.jenis) {
    case 'dosis':
      if (e.cara === 'pmo') return `PMO mengonfirmasi dosis (${kecil(e.alasan)})`
      return { diterima: 'Video dari HP diterima', rekam_ulang: 'Video dari HP diminta direkam ulang' }[e.keputusan] ?? 'Video masuk dari HP, menunggu dicek'
    case 'verifikasi':
      return e.keputusan === 'diterima' ? 'Video diverifikasi' : 'Diminta rekam ulang'
    case 'keluhan':
      return `Lapor keluhan${e.tingkat === 'berat' ? ' berat' : ''}: ${kecil(namaKeluhan(e.gejala))}`
    case 'kunjungan': {
      if (!e.bertemu) return `Kader berkunjung, pasien tidak di rumah${e.catatan ? `. ${e.catatan}` : ''}`
      const lebih = e.sisa - e.seharusnya
      const hitung = lebih > 0 ? `sisa ${e.sisa} tablet, lebih ${lebih}` : `sisa ${e.sisa} tablet, sesuai`
      const alasan = e.alasan.length ? ` Alasan: ${e.alasan.map(kecil).join(', ')}.` : ''
      return `Kunjungan kader: ${hitung}.${alasan} ${e.tindakan.map((t, i) => (i ? kecil(t) : t)).join(', ')}.${e.catatan ? ` ${e.catatan}` : ''}`
    }
    case 'skrining': {
      const tes = e.hasil.filter((k) => k.hasil === 'rujuk').length
      return `Kontak serumah diperiksa: ${e.hasil.length} orang, ${tes ? `${tes} perlu tes TBC` : 'tanpa gejala'}`
    }
    case 'pesan':
      return e.dari === 'pasien' ? `Pesan pasien: “${e.teks}”` : `Dibalas: “${e.teks}”`
    case 'dokter':
      return `${e.oleh ?? ORANG.dokter.panggil}: ${kecil(KEPUTUSAN_DOKTER[e.keputusan].label)}${e.catatan ? `. ${e.catatan}` : ''}`
    case 'dahak':
      return `Cek dahak ${BULAN_DAHAK[e.bulan]}: ${e.hasil}`
    case 'akhir':
      return `Pengobatan ditutup: ${kecil(HASIL_AKHIR[e.hasil].label)}`
    case 'ambil':
      return `Obat untuk ${e.hari} hari diambil`
    case 'buka':
      return `Pengobatan dibuka lagi. ${e.catatan}`
    case 'tindakan':
      return `${TINDAKAN_PETUGAS[e.kode]}${e.catatan ? `. ${e.catatan}` : ''}`
    default:
      return ''
  }
}
