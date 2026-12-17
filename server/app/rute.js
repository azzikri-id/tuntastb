// Daftar semua alamat /api/app/* beserta siapa yang boleh memakainya. Yang tidak ada di sini tidak bisa dibuka.
import { Tolak, gagal } from './dasar.js'
import { akunDariSesi, asalSah } from './kunci.js'
import * as akun from './akun.js'
import * as pasien from './pasien.js'
import * as catat from './catat.js'

const SEMUA = ['petugas_tb', 'dokter', 'kader', 'pasien', 'pmo']
const PETUGAS = ['petugas_tb']

/** 'METODE alamat': [peran yang boleh, atau null kalau tanpa masuk, fungsi] */
export const RUTE = {
  'POST masuk': [null, akun.masuk],
  'POST aktivasi/cek': [null, akun.cekKode],
  'POST aktivasi': [null, akun.aktivasi],

  'POST keluar': [SEMUA, akun.keluar],
  'GET saya': [SEMUA, akun.saya],
  'POST sandi': [SEMUA, akun.gantiSandi],
  'GET denyut': [SEMUA, akun.denyut],
  'GET pasien': [SEMUA, pasien.daftarPasien],
  'POST peristiwa': [SEMUA, catat.catatPeristiwa], // izin per jenis catatan: IZIN di catat.js
  'POST langganan': [SEMUA, akun.langganan],
  'GET notif': [SEMUA, akun.ambilNotif],

  'POST dosis': [['pasien'], catat.kirimVideo],
  'POST ingatkan': [['pmo'], catat.ingatkan],

  'POST pasien': [PETUGAS, pasien.tambahPasien],
  'POST pasien/ubah': [PETUGAS, pasien.ubahPasien],
  'POST pasien/pmo': [PETUGAS, pasien.gantiPmo],
  'POST pasien/hapus': [PETUGAS, pasien.hapusPasien],
  'GET video': [PETUGAS, catat.putarVideo],
  'POST verifikasi': [PETUGAS, catat.verifikasi],
  'GET tim': [PETUGAS, akun.daftarTim],
  'POST tim': [PETUGAS, akun.tambahTim],
  'POST akun/kode': [PETUGAS, akun.kodeBaru],
  'POST akun/nonaktif': [PETUGAS, akun.nonaktifkan],
  'POST puskesmas': [PETUGAS, akun.aturPuskesmas],
}

export async function tangani({ request, env, waitUntil }) {
  const url = new URL(request.url)
  const alamat = url.pathname.replace(/^\/api\/app\//, '').replace(/\/$/, '')
  const rute = RUTE[`${request.method} ${alamat}`]
  if (!rute) {
    const lain = ['GET', 'POST'].find((m) => RUTE[`${m} ${alamat}`])
    return lain ? gagal(405, `Gunakan ${lain}.`) : gagal(404, 'Endpoint tidak ditemukan.')
  }
  const db = env.DB_APP
  if (!db || !env.VIDEO || !env.LADA) return gagal(503, 'Sistem belum disiapkan di server ini. Lihat docs/sistem-asli.md.')

  if (request.method === 'POST') {
    const tolak = asalSah(request, url)
    if (tolak) return tolak
  }
  try {
    const [peran, fungsi] = rute
    const yangMasuk = peran ? await akunDariSesi(db, request) : null
    if (peran && !yangMasuk) return gagal(401, 'Silakan masuk dulu.')
    if (peran && !peran.includes(yangMasuk.peran)) return gagal(403, 'Akunmu tidak punya akses ke sini.')
    return await fungsi({ request, env, db, url, akun: yangMasuk, nanti: (janji) => waitUntil(Promise.resolve(janji).catch((e) => console.error(e))) })
  } catch (e) {
    if (e instanceof Tolak) {
      const res = gagal(e.status, e.message)
      return e.galat ? Response.json({ ok: false, pesan: e.message, galat: e.galat }, { status: e.status, headers: { 'cache-control': 'no-store' } }) : res
    }
    console.error(e)
    return gagal(500, 'Server sedang bermasalah. Coba lagi sebentar.')
  }
}
