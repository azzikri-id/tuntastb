// Masuk, aktivasi, akun tim, profil puskesmas, dan langganan pemberitahuan.
import { rapikanHp } from '../../src/data/aturan.js'
import { namaPanggil } from '../../src/data/orang.js'
import { Tolak, isiBody, jejak, json, naikkanVersi, teks } from './dasar.js'
import {
  alamatHash,
  buatKode,
  buatSandi,
  buatSesi,
  cekSandi,
  cocokSandi,
  kembalikanJatah,
  kueKosong,
  pakaiJatah,
  rapikanKode,
  sidik,
} from './kunci.js'
import { endpointSah, kunciPublik } from './notif.js'

const PERAN_STAF = ['petugas_tb', 'dokter', 'kader']
const hpBentrok = (e) => /UNIQUE/i.test(String(e?.message))

/* ---------- masuk ---------- */

export async function masuk({ request, env, db }) {
  const b = await isiBody(request)
  const grup = ['staf', 'pasien', 'pmo'].includes(b.kelompok) ? b.kelompok : null
  const hp = rapikanHp(b.hp)
  if (!grup || !hp || typeof b.sandi !== 'string' || !b.sandi || b.sandi.length > 100) throw new Tolak(400, 'Isi nomor HP dan kata sandi.')

  const kunciAkun = `akun:${await sidik(`${grup}|${hp}`)}`
  await pakaiJatah(db, [
    [kunciAkun, 5],
    [`ip:${await alamatHash(request, env.LADA)}`, 60],
  ])
  const akun = await db.prepare(`SELECT * FROM akun WHERE hp = ? AND kelompok = ? AND aktif = 1`).bind(hp, grup).first()
  const cocok = await cocokSandi(b.sandi, akun, env.LADA)
  if (!akun || !cocok) throw new Tolak(401, grup === 'staf' ? 'Nomor HP atau kata sandi salah.' : 'Nomor HP atau PIN salah.')
  await kembalikanJatah(db, kunciAkun)
  return jawabMasuk(db, akun, 'masuk')
}

async function jawabMasuk(db, akun, aksi) {
  const kue = await buatSesi(db, akun)
  await jejak(db, akun.id, aksi).run()
  const res = json({ ok: true, peran: akun.peran })
  res.headers.set('set-cookie', kue)
  return res
}

export async function keluar({ db, akun }) {
  await db.batch([db.prepare(`DELETE FROM sesi_masuk WHERE token_hash = ?`).bind(akun.token_hash), jejak(db, akun.id, 'keluar')])
  const res = json({ ok: true })
  res.headers.set('set-cookie', kueKosong)
  return res
}

/* ---------- aktivasi dengan kode dari petugas ---------- */

async function akunDariKode(db, request, env, kode) {
  await pakaiJatah(db, [[`kode:${await alamatHash(request, env.LADA)}`, 20]])
  const akun = await db
    .prepare(
      `SELECT a.*, p.nama AS puskesmas, s.setuju_video, s.umur, s.jenis_kelamin
       FROM kode_aktivasi k JOIN akun a ON a.id = k.akun_id JOIN puskesmas p ON p.id = a.puskesmas_id LEFT JOIN pasien s ON s.id = a.pasien_id
       WHERE k.kode_hash = ? AND k.kedaluwarsa > ? AND a.aktif = 1`,
    )
    .bind(await sidik(rapikanKode(kode)), new Date().toISOString())
    .first()
  if (!akun) throw new Tolak(404, 'Kode tidak dikenal atau sudah kedaluwarsa. Minta kode baru ke petugas puskesmas.')
  return akun
}

export async function cekKode({ request, env, db }) {
  const { kode } = await isiBody(request)
  const a = await akunDariKode(db, request, env, kode)
  return json({
    ok: true,
    nama: a.nama,
    peran: a.peran,
    kelompok: a.kelompok,
    puskesmas: a.puskesmas,
    perluHp: !a.hp, // hanya akun petugas pertama yang dibuat lewat skrip
    perluSetuju: a.peran === 'pasien' && Boolean(a.setuju_video),
    ...(a.peran === 'pasien' && { umur: a.umur, kelamin: a.jenis_kelamin }),
  })
}

export async function aktivasi({ request, env, db }) {
  const b = await isiBody(request)
  const a = await akunDariKode(db, request, env, b.kode)
  const salah = cekSandi(a.kelompok, b.sandi)
  if (salah) throw new Tolak(400, salah, { sandi: salah })
  if (a.peran === 'pasien' && a.setuju_video && b.setuju !== true) throw new Tolak(400, 'Setujui dulu perekaman videonya, atau bicarakan dengan petugas.')
  let { nama, hp } = a
  if (!hp) {
    nama = teks(b.nama, 60)
    hp = rapikanHp(b.hp)
    const galat = {}
    if (nama.length < 3) galat.nama = 'Isi nama lengkap.'
    if (!hp) galat.hp = 'Nomor HP diawali 08, 10–13 angka.'
    if (Object.keys(galat).length) throw new Tolak(400, Object.values(galat)[0], galat)
  }
  const s = await buatSandi(b.sandi, env.LADA)
  // Satu transaksi: dua orang dengan kode yang sama tidak mungkin sama-sama berhasil, dan kalau nomor HP-nya bentrok
  // semuanya dibatalkan sehingga kodenya masih bisa dipakai dengan nomor lain.
  const kode = await sidik(rapikanKode(b.kode))
  const masihAda = `EXISTS (SELECT 1 FROM kode_aktivasi WHERE kode_hash = ?)`
  let terpakai
  try {
    ;[terpakai] = await db.batch([
      db.prepare(`UPDATE akun SET nama = ?, hp = ?, sandi_hash = ?, sandi_garam = ?, sandi_putaran = ? WHERE id = ? AND ${masihAda}`).bind(nama, hp, s.hash, s.garam, s.putaran, a.id, kode),
      db.prepare(`DELETE FROM sesi_masuk WHERE akun_id = ? AND ${masihAda}`).bind(a.id, kode),
      db.prepare(`DELETE FROM kode_aktivasi WHERE kode_hash = ?`).bind(kode),
    ])
  } catch (e) {
    if (hpBentrok(e)) throw new Tolak(409, 'Nomor HP ini sudah dipakai akun lain. Pakai nomor lain, kodenya masih berlaku.', { hp: 'Sudah dipakai akun lain. Pakai nomor lain.' })
    throw e
  }
  if (!terpakai.meta.changes) throw new Tolak(409, 'Kode ini baru saja dipakai.')
  await db.batch([
    jejak(db, a.id, a.peran === 'pasien' && a.setuju_video ? 'aktivasi_setuju_video' : 'aktivasi'),
    naikkanVersi(db, a.puskesmas_id),
  ])
  return jawabMasuk(db, a, 'masuk')
}

export async function gantiSandi({ request, env, db, akun }) {
  const b = await isiBody(request)
  const penuh = await db.prepare(`SELECT * FROM akun WHERE id = ?`).bind(akun.id).first()
  const kunci = `sandi:${akun.id}`
  await pakaiJatah(db, [[kunci, 5]])
  if (!(await cocokSandi(String(b.lama ?? ''), penuh, env.LADA))) throw new Tolak(400, 'Yang lama tidak cocok.', { lama: 'Tidak cocok.' })
  const salah = cekSandi(akun.kelompok, b.baru)
  if (salah) throw new Tolak(400, salah, { baru: salah })
  const s = await buatSandi(b.baru, env.LADA)
  await db.batch([
    db.prepare(`UPDATE akun SET sandi_hash = ?, sandi_garam = ?, sandi_putaran = ? WHERE id = ?`).bind(s.hash, s.garam, s.putaran, akun.id),
    db.prepare(`DELETE FROM sesi_masuk WHERE akun_id = ? AND token_hash <> ?`).bind(akun.id, akun.token_hash), // HP lain ikut keluar
    jejak(db, akun.id, 'ganti_sandi'),
  ])
  await kembalikanJatah(db, kunci)
  return json({ ok: true })
}

/* ---------- siapa saya ---------- */

export async function saya({ env, db, akun }) {
  const [pkm, staf] = await db.batch([
    db.prepare(`SELECT * FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id),
    db
      .prepare(`SELECT id, nama, peran FROM akun WHERE puskesmas_id = ? AND aktif = 1 AND peran IN ('petugas_tb', 'dokter', 'kader') AND (sandi_hash IS NOT NULL OR id = ?) ORDER BY id`)
      .bind(akun.puskesmas_id, akun.id),
  ])
  const p = pkm.results[0]
  const orang = (peran, cadangan) => {
    const milik = akun.peran === peran ? akun : staf.results.find((a) => a.peran === peran)
    return milik ? { nama: milik.nama, panggil: namaPanggil(milik.nama) } : { nama: cadangan, panggil: cadangan }
  }
  return json({
    ok: true,
    saya: { id: akun.id, nama: akun.nama, panggil: namaPanggil(akun.nama), peran: akun.peran, kelompok: akun.kelompok, hp: akun.hp, pasienId: akun.pasien_id, wilayah: JSON.parse(akun.wilayah) },
    puskesmas: { nama: p.nama, kode: p.kode, telepon: p.telepon, jam: p.jam, desa: JSON.parse(p.desa), siap: Boolean(p.siap) },
    petugas: orang('petugas_tb', 'Petugas'),
    dokter: orang('dokter', 'Dokter'),
    kader: orang('kader', 'Kader'),
    kunciPush: kunciPublik(env),
  })
}

/** Murah dipanggil berkala: hanya memberi tahu apakah ada data baru. */
export async function denyut({ db, akun }) {
  const { versi } = await db.prepare(`SELECT versi FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id).first()
  return json({ ok: true, versi })
}

/* ---------- tim dan puskesmas (petugas TB) ---------- */

const milikPuskesmas = async (db, akun, id) => {
  const a = Number.isInteger(id) ? await db.prepare(`SELECT * FROM akun WHERE id = ? AND puskesmas_id = ? AND aktif = 1`).bind(id, akun.puskesmas_id).first() : null
  if (!a) throw new Tolak(404, 'Akun tidak ditemukan.')
  return a
}

export async function daftarTim({ db, akun }) {
  const { results } = await db
    .prepare(
      `SELECT a.id, a.nama, a.peran, a.hp, a.wilayah, a.sandi_hash IS NOT NULL AS aktif, a.terakhir_masuk, k.kedaluwarsa
       FROM akun a LEFT JOIN kode_aktivasi k ON k.akun_id = a.id
       WHERE a.puskesmas_id = ? AND a.aktif = 1 AND a.kelompok = 'staf' ORDER BY a.id`,
    )
    .bind(akun.puskesmas_id)
    .all()
  return json({
    ok: true,
    tim: results.map((a) => ({ id: a.id, nama: a.nama, peran: a.peran, hp: a.hp, wilayah: JSON.parse(a.wilayah), aktif: Boolean(a.aktif), terakhir: a.terakhir_masuk, kodeSampai: a.kedaluwarsa, saya: a.id === akun.id })),
  })
}

export async function tambahTim({ request, db, akun }) {
  const b = await isiBody(request)
  const nama = teks(b.nama, 60)
  const hp = rapikanHp(b.hp)
  const pkm = await db.prepare(`SELECT desa FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id).first()
  const wilayah = b.peran === 'kader' && Array.isArray(b.wilayah) ? b.wilayah.filter((d) => JSON.parse(pkm.desa).includes(d)) : []
  const galat = {}
  if (nama.length < 3) galat.nama = 'Isi nama lengkap.'
  if (!PERAN_STAF.includes(b.peran)) galat.peran = 'Pilih peran.'
  if (!hp) galat.hp = 'Nomor HP diawali 08, 10–13 angka.'
  if (Object.keys(galat).length) throw new Tolak(400, Object.values(galat)[0], galat)
  let baru
  try {
    ;[
      {
        results: [baru],
      },
    ] = await db.batch([
      db
        .prepare(`INSERT INTO akun (puskesmas_id, peran, kelompok, nama, hp, wilayah, dibuat_pada) VALUES (?, ?, 'staf', ?, ?, ?, ?) RETURNING id`)
        .bind(akun.puskesmas_id, b.peran, nama, hp, JSON.stringify(wilayah), new Date().toISOString()),
      jejak(db, akun.id, `tambah_${b.peran}`, nama),
    ])
  } catch (e) {
    if (hpBentrok(e)) throw new Tolak(409, 'Nomor HP ini sudah dipakai akun lain.', { hp: 'Sudah dipakai akun lain.' })
    throw e
  }
  return json({ ok: true, id: baru.id, kode: [{ peran: b.peran, nama, hp, ...(await buatKode(db, baru.id)) }] }, 201)
}

/** Kode baru = akses lama dicabut: sandi dihapus dan semua HP yang sedang masuk keluar. Dipakai kalau lupa PIN atau HP hilang. */
export async function kodeBaru({ request, db, akun }) {
  const { akunId } = await isiBody(request)
  const a = await milikPuskesmas(db, akun, akunId)
  if (a.id === akun.id) throw new Tolak(400, 'Untuk akun sendiri, pakai “Ganti kata sandi”.')
  await db.batch([
    db.prepare(`UPDATE akun SET sandi_hash = NULL, sandi_garam = NULL WHERE id = ?`).bind(a.id),
    db.prepare(`DELETE FROM sesi_masuk WHERE akun_id = ?`).bind(a.id),
    db.prepare(`DELETE FROM langganan WHERE akun_id = ?`).bind(a.id),
    jejak(db, akun.id, 'kode_baru', `akun ${a.id}`),
    naikkanVersi(db, akun.puskesmas_id),
  ])
  return json({ ok: true, kode: [{ peran: a.peran, nama: a.nama, hp: a.hp, ...(await buatKode(db, a.id)) }] }, 201)
}

export async function nonaktifkan({ request, db, akun }) {
  const { akunId } = await isiBody(request)
  const a = await milikPuskesmas(db, akun, akunId)
  if (a.id === akun.id) throw new Tolak(400, 'Akun sendiri tidak bisa dinonaktifkan.')
  if (a.kelompok !== 'staf') throw new Tolak(400, 'Akun pasien dan PMO diatur dari halaman pasien.')
  await db.batch([
    db.prepare(`UPDATE akun SET aktif = 0 WHERE id = ?`).bind(a.id),
    db.prepare(`DELETE FROM sesi_masuk WHERE akun_id = ?`).bind(a.id),
    db.prepare(`DELETE FROM kode_aktivasi WHERE akun_id = ?`).bind(a.id),
    db.prepare(`DELETE FROM langganan WHERE akun_id = ?`).bind(a.id),
    jejak(db, akun.id, 'nonaktifkan', `akun ${a.id}`),
  ])
  return json({ ok: true })
}

export async function aturPuskesmas({ request, db, akun }) {
  const b = await isiBody(request)
  const nama = teks(b.nama, 80)
  const kode = teks(b.kode, 5).toUpperCase()
  const telepon = teks(b.telepon, 20)
  const jam = teks(b.jam, 40)
  const desa = Array.isArray(b.desa) ? [...new Set(b.desa.map((d) => teks(d, 40)).filter(Boolean))] : []
  const lama = await db.prepare(`SELECT kode, desa FROM puskesmas WHERE id = ?`).bind(akun.puskesmas_id).first()
  const galat = {}
  if (nama.length < 3) galat.nama = 'Isi nama puskesmas.'
  if (!/^[A-Z]{2,5}$/.test(kode)) galat.kode = '2–5 huruf.'
  if (telepon && !/^[\d\s()+-]{6,20}$/.test(telepon)) galat.telepon = 'Nomor telepon tidak dikenal.'
  if (!jam) galat.jam = 'Isi jam layanan.'
  if (!desa.length || desa.length > 60) galat.desa = 'Isi minimal satu desa.'
  const { results } = await db.prepare(`SELECT DISTINCT desa FROM pasien WHERE puskesmas_id = ? AND ditutup IS NULL`).bind(akun.puskesmas_id).all()
  const hilang = results.map((r) => r.desa).filter((d) => !desa.includes(d))
  if (hilang.length && !galat.desa) galat.desa = `Masih ada pasien di ${hilang.join(', ')}.`
  if (Object.keys(galat).length) throw new Tolak(400, Object.values(galat)[0], galat)
  if (kode !== lama.kode && results.length) throw new Tolak(409, 'Kode tidak bisa diubah sesudah ada pasien.', { kode: 'Sudah dipakai di nomor register.' })
  await db.batch([
    db.prepare(`UPDATE puskesmas SET nama = ?, kode = ?, telepon = ?, jam = ?, desa = ?, siap = 1, versi = versi + 1 WHERE id = ?`).bind(nama, kode, telepon, jam, JSON.stringify(desa), akun.puskesmas_id),
    jejak(db, akun.id, 'atur_puskesmas'),
  ])
  return json({ ok: true })
}

/* ---------- pemberitahuan ---------- */

export async function langganan({ request, db, akun }) {
  const { endpoint, hapus } = await isiBody(request)
  if (typeof endpoint !== 'string' || !endpointSah(endpoint)) throw new Tolak(400, 'Browser ini belum didukung untuk pemberitahuan.')
  if (hapus) await db.prepare(`DELETE FROM langganan WHERE endpoint = ? AND akun_id = ?`).bind(endpoint, akun.id).run()
  else
    await db
      .prepare(`INSERT INTO langganan (endpoint, akun_id, dibuat_pada) VALUES (?, ?, ?) ON CONFLICT (endpoint) DO UPDATE SET akun_id = excluded.akun_id, dibuat_pada = excluded.dibuat_pada`)
      .bind(endpoint, akun.id, new Date().toISOString())
      .run()
  return json({ ok: true })
}

/** Dipanggil service worker saat HP diketuk: pemberitahuan yang belum pernah ditampilkan, paling lama 6 jam. */
export async function ambilNotif({ db, akun }) {
  const { results } = await db
    .prepare(`UPDATE notif SET tampil = 1 WHERE akun_id = ? AND tampil = 0 RETURNING id, judul, isi, ke, dibuat_pada`)
    .bind(akun.id)
    .all()
  const batas = new Date(Date.now() - 6 * 36e5).toISOString()
  return json({ ok: true, notif: results.filter((n) => n.dibuat_pada >= batas).slice(-3).map(({ id, judul, isi, ke }) => ({ id, judul, isi, ke })) })
}
