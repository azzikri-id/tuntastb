// Sandi, PIN, kode aktivasi, dan sesi masuk.
import { Tolak, gagal } from './dasar.js'

const enc = new TextEncoder()
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
export const sidik = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)))
const acak = (n) => hex(crypto.getRandomValues(new Uint8Array(n)))

const PUTARAN = 50_000

/**
 * PBKDF2 di atas HMAC dengan LADA (rahasia server). PIN 6 angka saja mudah ditebak kalau isi database bocor;
 * dengan lada, tebakan tidak bisa diperiksa tanpa rahasia yang disimpan di luar database.
 */
async function olah(sandi, garam, putaran, lada) {
  const kunci = await crypto.subtle.importKey('raw', enc.encode(lada), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const campur = await crypto.subtle.sign('HMAC', kunci, enc.encode(sandi))
  const bahan = await crypto.subtle.importKey('raw', campur, 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(garam), iterations: putaran }, bahan, 256))
}
export async function buatSandi(sandi, lada) {
  const garam = acak(16)
  return { hash: await olah(sandi, garam, PUTARAN, lada), garam, putaran: PUTARAN }
}
export async function cocokSandi(sandi, akun, lada) {
  // akun yang tidak ada atau belum aktif tetap dihitung, supaya lamanya jawaban tidak membocorkan nomor mana yang terdaftar
  const hasil = await olah(sandi, akun?.sandi_garam ?? 'kosong', akun?.sandi_putaran ?? PUTARAN, lada)
  const harap = akun?.sandi_hash ?? ''
  if (harap.length !== hasil.length) return false
  let beda = 0
  for (let i = 0; i < hasil.length; i++) beda |= hasil.charCodeAt(i) ^ harap.charCodeAt(i)
  return beda === 0
}

const PIN_LEMAH = new Set(['123456', '654321', '012345', '123123', '121212', '112233'])
/** Pesan kesalahan, atau null kalau boleh dipakai. Pasien dan PMO memakai PIN 6 angka, staf memakai kata sandi. */
export function cekSandi(kelompok, sandi) {
  if (typeof sandi !== 'string') return 'Isi kata sandi.'
  if (kelompok === 'staf') return sandi.length < 8 || sandi.length > 100 ? 'Kata sandi minimal 8 huruf.' : null
  if (!/^\d{6}$/.test(sandi)) return 'PIN harus 6 angka.'
  return PIN_LEMAH.has(sandi) || /^(\d)\1{5}$/.test(sandi) ? 'PIN ini terlalu mudah ditebak. Pilih yang lain.' : null
}

/* ---------- kode aktivasi ---------- */

const HURUF = 'ABCDEFGHJKMNPQRSTVWXYZ23456789' // tanpa huruf yang mirip angka
const HARI_KODE = 7
export const rapikanKode = (k) => String(k ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')

/** Kode baru untuk sebuah akun. Kode lama akun itu tidak berlaku lagi. */
export async function buatKode(db, akunId) {
  const kode = [...crypto.getRandomValues(new Uint32Array(10))].map((n) => HURUF[n % HURUF.length]).join('')
  const kedaluwarsa = new Date(Date.now() + HARI_KODE * 864e5).toISOString()
  await db.batch([
    db.prepare(`DELETE FROM kode_aktivasi WHERE akun_id = ?`).bind(akunId),
    db.prepare(`INSERT INTO kode_aktivasi (kode_hash, akun_id, kedaluwarsa) VALUES (?, ?, ?)`).bind(await sidik(kode), akunId, kedaluwarsa),
  ])
  return { kode: `${kode.slice(0, 5)}-${kode.slice(5)}`, kedaluwarsa }
}

/* ---------- sesi masuk ---------- */

const NAMA_KUE = '__Host-ttb'
const UMUR_SESI = { petugas_tb: 12 * 3600, dokter: 12 * 3600, kader: 30 * 86400, pasien: 200 * 86400, pmo: 200 * 86400 } // detik

const kue = (isi, umur) => `${NAMA_KUE}=${isi}; Path=/; Max-Age=${umur}; HttpOnly; Secure; SameSite=Strict`
export const kueKosong = kue('', 0)

export async function buatSesi(db, akun) {
  const token = acak(32)
  const umur = UMUR_SESI[akun.peran]
  const kini = new Date()
  await db.batch([
    db.prepare(`DELETE FROM sesi_masuk WHERE kedaluwarsa < ?`).bind(kini.toISOString()),
    db
      .prepare(`INSERT INTO sesi_masuk (token_hash, akun_id, kedaluwarsa, dibuat_pada) VALUES (?, ?, ?, ?)`)
      .bind(await sidik(token), akun.id, new Date(kini.getTime() + umur * 1000).toISOString(), kini.toISOString()),
    db.prepare(`UPDATE akun SET terakhir_masuk = ? WHERE id = ?`).bind(kini.toISOString(), akun.id),
  ])
  return kue(token, umur)
}

const tokenDari = (request) =>
  (request.headers.get('cookie') ?? '')
    .split(/;\s*/)
    .find((k) => k.startsWith(`${NAMA_KUE}=`))
    ?.slice(NAMA_KUE.length + 1)

export async function akunDariSesi(db, request) {
  const token = tokenDari(request)
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null
  return db
    .prepare(
      `SELECT a.id, a.puskesmas_id, a.peran, a.kelompok, a.nama, a.hp, a.pasien_id, a.wilayah, s.token_hash
       FROM sesi_masuk s JOIN akun a ON a.id = s.akun_id
       WHERE s.token_hash = ? AND s.kedaluwarsa > ? AND a.aktif = 1`,
    )
    .bind(await sidik(token), new Date().toISOString())
    .first()
}

/* ---------- pembatas percobaan ---------- */

const JEDA_MENIT = 15
export const alamatHash = (request, lada) => sidik(`${lada}|${request.headers.get('cf-connecting-ip') ?? 'lokal'}`)

/**
 * Pakai satu jatah percobaan untuk tiap kunci, SEBELUM sandinya diperiksa: percobaan yang dikirim bersamaan
 * pun ikut terhitung. Menolak kalau jatahnya habis. batas: [[kunci, maks], ...]
 */
export async function pakaiJatah(db, batas) {
  const kini = new Date().toISOString()
  const sampai = new Date(Date.now() + JEDA_MENIT * 6e4).toISOString()
  const hasil = await db.batch([
    ...batas.map(([kunci]) =>
      db
        .prepare(
          `INSERT INTO percobaan (kunci, jumlah, sampai) VALUES (?1, 1, ?2)
           ON CONFLICT (kunci) DO UPDATE SET
             jumlah = CASE WHEN sampai < ?3 THEN 1 ELSE jumlah + 1 END,
             sampai = CASE WHEN sampai < ?3 THEN ?2 ELSE sampai END
           RETURNING jumlah`,
        )
        .bind(kunci, sampai, kini),
    ),
    db.prepare(`DELETE FROM percobaan WHERE sampai < ?`).bind(kini),
  ])
  if (batas.some(([, maks], i) => hasil[i].results[0].jumlah > maks)) {
    throw new Tolak(429, `Terlalu banyak percobaan. Coba lagi ${JEDA_MENIT} menit lagi.`)
  }
}
export const kembalikanJatah = (db, kunci) => db.prepare(`DELETE FROM percobaan WHERE kunci = ?`).bind(kunci).run()

/** Permintaan yang mengubah data harus datang dari halaman kita sendiri. */
export function asalSah(request, url) {
  return request.headers.get('origin') === url.origin ? null : gagal(403, 'Permintaan ditolak.')
}
