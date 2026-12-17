import { fmtShort, waktuPeristiwa } from '../data/patients'

export const NAMA_PERAN = { petugas_tb: 'Petugas TB', dokter: 'Dokter', kader: 'Kader', pasien: 'Pasien', pmo: 'PMO' }
export const tanggal = (iso) => fmtShort(new Date(iso))

/** Keadaan akun untuk halaman Tim dan panel pasien. */
export function statusAkun(a) {
  if (a.aktif) return a.terakhir ? `Aktif, terakhir masuk ${waktuPeristiwa({ at: a.terakhir }).replace(/^(Hari|Kemarin)/, (k) => k.toLowerCase())}` : 'Aktif'
  if (a.kodeSampai && Date.parse(a.kodeSampai) > Date.now()) return `Belum diaktifkan, kodenya berlaku sampai ${tanggal(a.kodeSampai)}`
  return 'Belum diaktifkan, kodenya sudah kedaluwarsa'
}
