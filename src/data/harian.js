// Perhitungan harian untuk sistem asli: strip dibentuk dari catatan dosis, dan faktor risiko dihitung
// sendiri setiap hari. Fungsi murni tanpa database, jadi bisa diuji langsung (scripts/uji-aturan.mjs).
// Poinnya mengikuti contoh di data demo. Isi klinisnya perlu ditinjau tenaga kesehatan.

const HARI_MS = 864e5
const WIB_MS = 7 * 36e5

/** Tanggal di WIB (YYYY-MM-DD) untuk sebuah waktu. Server Cloudflare berjalan di UTC. */
export const tanggalWIB = (t = Date.now()) => new Date(new Date(t).getTime() + WIB_MS).toISOString().slice(0, 10)
/** Jam di WIB, "07.30". */
export const jamWIB = (t = Date.now()) => new Date(new Date(t).getTime() + WIB_MS).toISOString().slice(11, 16).replace(':', '.')
export const geser = (iso, n) => new Date(Date.parse(iso) + n * HARI_MS).toISOString().slice(0, 10)
export const jarakHari = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / HARI_MS)

/**
 * Masa obat ditahan: sejak pasien melapor keluhan berat atau dokter menghentikan sementara,
 * sampai dokter memberi keputusan lain. Mengembalikan fungsi(tanggal) -> true kalau di akhir hari itu masih ditahan.
 */
export function masaTahan(peristiwa) {
  const ubah = []
  for (const e of peristiwa) {
    if (e.jenis === 'keluhan' && e.tingkat === 'berat') ubah.push([tanggalWIB(e.at), true])
    if (e.jenis === 'dokter') ubah.push([tanggalWIB(e.at), e.keputusan === 'henti_sementara'])
  }
  return (tanggal) => {
    let tahan = false
    for (const [t, v] of ubah) if (t <= tanggal) tahan = v
    return tahan
  }
}

/**
 * Kode strip tiap hari dari hari ke-1 sampai hari ini.
 * dosis: Map tanggal -> { cara, keputusan }. Hari sebelum pasien didaftarkan di aplikasi tidak dihitung ('-').
 * ditutup: tanggal pengobatan ditutup, hari sesudahnya tidak dihitung.
 */
export function susunHari({ mulai, tercatatSejak = mulai, hariIni, dosis, tahan = () => false, ditutup = null }) {
  const out = []
  for (let t = mulai; t <= hariIni; t = geser(t, 1)) {
    const d = dosis.get(t)
    if (ditutup && t > ditutup) out.push('-')
    else if (d?.cara === 'pmo') out.push('p')
    else if (d?.keputusan === 'diterima') out.push('o')
    else if (d && !d.keputusan) out.push('v')
    else if (t === hariIni) out.push('t')
    else if (t < tercatatSejak || t === ditutup) out.push('-')
    else out.push(tahan(t) ? 'h' : 'm')
  }
  return out
}

/** Panjang deretan kode yang sama, dihitung mundur dari kemarin. Hari yang ditahan dokter dilewati. */
function beruntun(hari, kode) {
  let n = 0
  for (let i = hari.length - 2; i >= 0; i--) {
    if (hari[i] === kode) n++
    else if (hari[i] !== 'h') break
  }
  return n
}

/** Faktor risiko putus obat yang dihitung ulang setiap hari. hari: hasil susunHari(). */
export function faktorHarian({ hari, terlambatAmbil = 0, adaPmo = true, setujuVideo = true, umur = 0, sisaIntensif = 0 }) {
  const f = []
  const tambah = (pts, text) => f.push({ pts, text })
  const kemarin = hari.slice(0, -1)
  const jumlah = (list, kode) => list.filter((c) => c === kode).length

  const putus = beruntun(hari, 'm')
  if (putus >= 2) tambah(putus >= 7 ? 70 : putus >= 5 ? 55 : putus >= 3 ? 40 : 30, `${putus} dosis terlewat berturut-turut`)

  const duaMinggu = kemarin.slice(-14).filter((c) => c !== '-' && c !== 'h')
  const patuh = duaMinggu.length ? Math.round((1 - jumlah(duaMinggu, 'm') / duaMinggu.length) * 100) : 100
  const lepas = jumlah(kemarin.slice(-27), 'm') - (putus >= 2 ? putus : 0)
  if (putus < 2 && duaMinggu.length >= 10 && patuh < 75) tambah(35, `Kepatuhan 14 hari terakhir ${patuh}%`)
  else if (lepas > 0) tambah(Math.min(24, 10 * lepas), `${lepas} dosis ${putus >= 2 ? 'lain ' : ''}terlewat dalam 28 hari`)

  if (terlambatAmbil > 0) tambah(terlambatAmbil >= 3 ? 25 : terlambatAmbil === 2 ? 24 : 20, `Terlambat ambil obat ${terlambatAmbil} hari`)

  const ditahan = beruntun([...hari.slice(0, -1).map((c) => (c === 'h' ? 'H' : c)), hari.at(-1)], 'H')
  if (ditahan > 0) tambah(ditahan >= 7 ? 45 : ditahan >= 3 ? 30 : 10, `Obat ditahan ${ditahan} hari, perlu dipastikan kapan mulai lagi`)

  const tanpaVideo = beruntun(hari, 'p')
  if (setujuVideo && tanpaVideo >= 4) tambah(22, `${tanpaVideo} hari terakhir tanpa video, hanya konfirmasi PMO`)
  if (!adaPmo) tambah(15, 'Belum punya PMO')
  if (!setujuVideo) tambah(10, 'Tanpa video, dosis hanya dikonfirmasi PMO')
  if (hari.length <= 14) tambah(10, 'Dua minggu pertama pengobatan')
  if (sisaIntensif > 0 && sisaIntensif <= 9) tambah(6, `${sisaIntensif} hari lagi masuk fase lanjutan`)
  if (umur >= 60) tambah(5, 'Usia 60 tahun ke atas')
  f.sort((a, b) => b.pts - a.pts)
  return f.length ? f : [{ pts: 0, text: 'Belum ada tanda risiko' }]
}

/** Jadwal ambil obat berikutnya sesudah obat untuk `hari` hari diberikan pada `tanggal`. */
export const jadwalAmbilBerikut = ({ jadwalLama, tanggal, hari }) => geser(jadwalLama > tanggal ? jadwalLama : tanggal, hari)

/** Jadwal ambil obat saat pasien didaftarkan: tiap 14 hari (intensif) lalu 28 hari, yang pertama sesudah hari ini. */
export function jadwalAmbilAwal(mulai, hariIni) {
  let t = mulai
  while (t <= hariIni) t = geser(t, jarakHari(mulai, t) < 56 ? 14 : 28)
  return t
}

const HARI_DAHAK = { 2: 56, 5: 150, 6: 180 }
/** Cek dahak berikutnya: bulan pertama sesudah hasil terakhir yang jadwalnya tidak lewat sebelum pasien didaftarkan. */
export function jadwalDahak({ mulai, tercatatSejak = mulai, dahak }) {
  const terakhir = Math.max(0, ...dahak.map((d) => d.bulan))
  const bulan = [2, 5, 6].find((b) => b > terakhir && geser(mulai, HARI_DAHAK[b] - 1) >= geser(tercatatSejak, -7)) ?? 6
  return { bulan, tanggal: geser(mulai, HARI_DAHAK[bulan] - 1) }
}
