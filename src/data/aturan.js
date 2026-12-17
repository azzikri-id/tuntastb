// Aturan klinis sederhana yang dipakai bersama oleh frontend dan API (functions/api/pasien.js),
// supaya keduanya selalu menghitung hal yang sama. Contoh untuk prototipe; perlu ditinjau tenaga kesehatan.

/** Jumlah tablet KDT (4 obat) per hari berdasarkan berat badan dewasa. null = perlu dosis khusus dari dokter. */
export function tabletKdt(beratBadan) {
  if (!Number.isFinite(beratBadan) || beratBadan < 30) return null
  if (beratBadan <= 37) return 2
  if (beratBadan <= 54) return 3
  if (beratBadan <= 70) return 4
  return 5
}

/** Faktor risiko putus obat saat pasien baru didaftarkan. */
export function faktorAwal({ adaPmo, setujuVideo }) {
  const f = [{ pts: 10, text: 'Dua minggu pertama pengobatan' }]
  if (!adaPmo) f.push({ pts: 15, text: 'Belum punya PMO' })
  if (!setujuVideo) f.push({ pts: 10, text: 'Tanpa video, dosis hanya dikonfirmasi PMO' })
  return f
}

/** Jarak (hari) dari hari pertama minum obat ke jadwal awal. */
export const JADWAL_AWAL = { ambilObat: 14, cekDahak: 55 }

export const HASIL_TES = {
  tcm: 'TCM: MTB terdeteksi, rifampisin sensitif',
  bta: 'Mikroskopis BTA positif',
  klinis: 'Terdiagnosis klinis',
}

/** Desa di wilayah kerja Puskesmas Sukamaju (fiktif). */
export const DESA = ['Sukamaju', 'Cibeureum', 'Margahayu', 'Sukasari', 'Cipadung', 'Mekarwangi']

export const HUBUNGAN_PMO = ['suami', 'istri', 'anak', 'ibu', 'ayah', 'kakak', 'adik', 'kerabat', 'tetangga', 'kader']

/** Nomor HP disamarkan: hanya 4 angka depan dan belakang yang disimpan. */
export function samarkanTelepon(nomor) {
  const d = String(nomor ?? '').replace(/\D/g, '')
  return d.length >= 10 ? `${d.slice(0, 4)}-••••-${d.slice(-4)}` : null
}

/** "+62 812-3456-7890" -> "081234567890". null kalau bukan nomor HP Indonesia. */
export function rapikanHp(nomor) {
  const d = String(nomor ?? '').replace(/\D/g, '').replace(/^62/, '0')
  return /^08\d{8,11}$/.test(d) ? d : null
}

/**
 * Validasi data pendaftaran. Mengembalikan objek galat per kolom (kosong = valid).
 * asli: aturan sistem asli: { desa: [...], hariIni: 'YYYY-MM-DD' }. Pasien boleh tanpa HP kalau PMO punya,
 * dan boleh didaftarkan di tengah pengobatan (mulai). Kosong = aturan demo.
 */
export function cekPendaftaran(d, asli = null) {
  const g = {}
  const daftarDesa = asli?.desa ?? DESA
  const teks = (v) => (typeof v === 'string' ? v.trim() : '')
  const nama = teks(d.nama)
  if (nama.length < 3 || nama.length > 60) g.nama = 'Nama 3–60 huruf.'
  if (!Number.isInteger(d.umur) || d.umur < 15 || d.umur > 110) g.umur = 'Umur 15–110 tahun (pasien anak memakai alur lain).'
  if (!['L', 'P'].includes(d.jenisKelamin)) g.jenisKelamin = 'Pilih jenis kelamin.'
  if (!daftarDesa.includes(d.desa)) g.desa = 'Pilih desa di wilayah puskesmas.'
  if (!/^\d{1,3}$/.test(String(d.rt ?? ''))) g.rt = 'RT berupa angka.'
  const tanpaHp = asli && !teks(d.telepon)
  if (tanpaHp && !rapikanHp(d.pmo?.telepon)) g.telepon = 'Isi nomor HP pasien, atau nomor HP PMO kalau pasien tidak punya.'
  if (!tanpaHp && !rapikanHp(d.telepon)) g.telepon = 'Nomor HP diawali 08, 10–13 angka.'
  if (asli && d.mulai !== undefined) {
    const sah = /^\d{4}-\d\d-\d\d$/.test(String(d.mulai)) && !Number.isNaN(Date.parse(d.mulai))
    const lalu = sah ? Math.round((Date.parse(asli.hariIni) - Date.parse(d.mulai)) / 864e5) : -1
    if (lalu < 0 || lalu > 179) g.mulai = 'Pilih hari ini atau tanggal dalam 6 bulan terakhir.'
  }
  if (!Object.hasOwn(HASIL_TES, d.hasilTes)) g.hasilTes = 'Pilih dasar diagnosis.'
  if (!Number.isInteger(d.beratBadan) || d.beratBadan > 150 || tabletKdt(d.beratBadan) === null)
    g.beratBadan = 'Berat 30–150 kg. Di bawah 30 kg perlu dosis khusus dari dokter.'
  if (d.pmo) {
    const n = teks(d.pmo.nama).length
    if (n < 2 || n > 60) g.pmoNama = 'Isi nama PMO (2–60 huruf).'
    if (!HUBUNGAN_PMO.includes(d.pmo.hubungan)) g.pmoHubungan = 'Pilih hubungan.'
    if (d.pmo.telepon && !rapikanHp(d.pmo.telepon))
      g.pmoTelepon = 'Nomor HP diawali 08, 10–13 angka.'
  }
  if (!d.setujuVideo && !d.pmo) g.setujuVideo = 'Tanpa persetujuan video, pasien wajib punya PMO.'
  return g
}
