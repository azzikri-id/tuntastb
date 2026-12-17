// Semua yang dicatat di sistem asli: dosis (video atau PMO), keluhan, kunjungan, pesan, keputusan dokter, dan seterusnya.
import { cekPeristiwaAsli, syaratAkhir, syaratDahak } from '../../src/data/peristiwa.js'
import { jadwalAmbilBerikut, jarakHari, tanggalWIB } from '../../src/data/harian.js'
import { Tolak, isiBody, jejak, json, naikkanVersi } from './dasar.js'
import { beriTahu, cariAkun } from './notif.js'
import { HARI_SIMPAN_VIDEO, pasienMilik } from './pasien.js'

/** Siapa boleh mencatat apa. Yang tidak tertulis di sini ditolak. */
export const IZIN = {
  petugas_tb: ['pesan', 'tindakan', 'dahak', 'akhir', 'ambil', 'buka'],
  dokter: ['dokter'],
  kader: ['kunjungan', 'skrining'],
  pasien: ['keluhan', 'pesan', 'pengingat'],
  pmo: ['dosis'],
}

const HARI_SUSULAN = 3
/** Waktu kejadian dari HP. Catatan yang tertahan tanpa sinyal diterima sampai 3 hari ke belakang, tidak pernah dari masa depan. */
function waktuKejadian(at) {
  const kini = Date.now()
  const t = at === undefined ? kini : Date.parse(at)
  if (Number.isNaN(t) || t < kini - HARI_SUSULAN * 864e5) throw new Tolak(400, `Catatan ini sudah lebih dari ${HARI_SUSULAN} hari, tidak bisa dikirim lagi.`)
  return new Date(Math.min(t, kini)).toISOString()
}
const KUNCI = /^[0-9a-f-]{36}$/
const kunciSah = (k) => (typeof k === 'string' && KUNCI.test(k) ? k : null)

const dahakPasien = async (db, id) => {
  const { results } = await db.prepare(`SELECT isi FROM peristiwa WHERE pasien_id = ? AND jenis = 'dahak' ORDER BY dibuat_pada, id`).bind(id).all()
  return [...new Map(results.map((r) => JSON.parse(r.isi)).map((d) => [d.bulan, d])).values()] // hasil terakhir per bulan
}

const sisip = (db, { pasienId, jenis, isi, akunId, at, kunci }) =>
  db
    .prepare(`INSERT INTO peristiwa (pasien_id, jenis, isi, akun_id, dibuat_pada, kunci) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (kunci) DO NOTHING`)
    .bind(pasienId, jenis, JSON.stringify(isi), akunId, at, kunci ?? null)

/* ---------- peristiwa umum ---------- */

export async function catatPeristiwa({ request, env, db, akun, nanti }) {
  const d = await isiBody(request, 8192)
  if (typeof d.jenis !== 'string' || !IZIN[akun.peran].includes(d.jenis)) throw new Tolak(403, 'Peran ini tidak boleh mencatat itu.')
  const { jenis } = d
  // pengirim pesan ditentukan dari akun, bukan dari isi kiriman
  const isi = cekPeristiwaAsli(jenis, jenis === 'pesan' ? { ...d.data, dari: akun.peran === 'pasien' ? 'pasien' : 'petugas' } : d.data)
  if (!isi) throw new Tolak(400, 'Isi catatan tidak valid.')
  const p = await pasienMilik(db, akun, d.pasienId)
  // hanya catatan dari HP yang bisa menyusul karena tanpa sinyal; dasbor selalu memakai waktu server
  const at = waktuKejadian(['petugas_tb', 'dokter'].includes(akun.peran) ? undefined : d.at)
  if (p.ditutup && jenis !== 'buka') throw new Tolak(409, 'Pengobatan pasien ini sudah ditutup.')
  if (jenis === 'dosis') return dosisPmo({ env, db, akun, p, isi, at, nanti })

  const hariIni = tanggalWIB()
  const hari = jarakHari(p.tanggal_mulai, hariIni) + 1
  const tambahan = []
  if (jenis === 'dahak') {
    const belum = syaratDahak(hari)[isi.bulan]
    if (belum) throw new Tolak(400, belum)
  }
  if (jenis === 'akhir') {
    const belum = syaratAkhir({ hari, dahak: await dahakPasien(db, p.id), klinis: p.hasil_tes === 'klinis' })[isi.hasil]
    if (belum) throw new Tolak(400, belum)
    tambahan.push(db.prepare(`UPDATE pasien SET ditutup = ? WHERE id = ?`).bind(hariIni, p.id))
  }
  if (jenis === 'buka') {
    if (!p.ditutup) throw new Tolak(409, 'Pengobatan pasien ini belum ditutup.')
    tambahan.push(db.prepare(`UPDATE pasien SET ditutup = NULL WHERE id = ?`).bind(p.id))
  }
  if (jenis === 'ambil') {
    const berikut = jadwalAmbilBerikut({ jadwalLama: p.ambil_obat, tanggal: tanggalWIB(at), hari: isi.hari })
    if (jarakHari(hariIni, berikut) > 45) throw new Tolak(409, 'Obat untuk jadwal ini sudah dicatat diambil.')
    tambahan.push(db.prepare(`UPDATE pasien SET ambil_obat = ? WHERE id = ?`).bind(berikut, p.id))
  }
  if (jenis === 'pengingat') {
    await db.batch([
      db.prepare(`UPDATE pasien SET jam_pengingat = ?, ingatkan_pmo = ? WHERE id = ?`).bind(isi.jam, isi.kePmo ? 1 : 0, p.id),
      naikkanVersi(db, p.puskesmas_id),
    ])
    return json({ ok: true, at }, 201)
  }
  if (jenis === 'skrining') {
    const { results } = await db.prepare(`SELECT id FROM kontak_serumah WHERE pasien_id = ?`).bind(p.id).all()
    const milik = new Set(results.map((r) => r.id))
    if (isi.hasil.some((k) => k.kontakId && !milik.has(k.kontakId))) throw new Tolak(400, 'Kontak serumah tidak dikenal.')
    const baru = isi.hasil.filter((k) => !k.kontakId)
    if (milik.size + baru.length > 20) throw new Tolak(400, 'Terlalu banyak anggota keluarga.')
    const kunci = kunciSah(d.kunci)
    const ulang = kunci && (await db.prepare(`SELECT 1 FROM peristiwa WHERE kunci = ?`).bind(kunci).first())
    if (ulang) return json({ ok: true, at }, 201)
    if (baru.length) {
      const hasil = await db.batch(
        baru.map((k) => db.prepare(`INSERT INTO kontak_serumah (pasien_id, nama, hubungan, umur) VALUES (?, ?, ?, ?) RETURNING id`).bind(p.id, k.nama, k.hubungan, k.umur)),
      )
      baru.forEach((k, i) => (k.kontakId = hasil[i].results[0].id))
    }
  }

  await db.batch([sisip(db, { pasienId: p.id, jenis, isi, akunId: akun.id, at, kunci: kunciSah(d.kunci) }), ...tambahan, naikkanVersi(db, p.puskesmas_id)])
  nanti(kabari({ env, db, akun, p, jenis, isi }))
  return json({ ok: true, at }, 201)
}

/** Siapa yang diberi tahu untuk tiap catatan. Teksnya sengaja umum: bisa terbaca orang lain di layar kunci. */
async function kabari({ env, db, akun, p, jenis, isi }) {
  const depan = p.nama.split(' ')[0]
  const { nama: judul } = await db.prepare(`SELECT nama FROM puskesmas WHERE id = ?`).bind(p.puskesmas_id).first()
  const cari = (peran, lain = {}) => cariAkun(db, { peran, puskesmasId: p.puskesmas_id, ...lain })
  const kirim = async (ids, isiNotif, ke) => beriTahu(env, db, (await ids).map((akunId) => ({ akunId, judul, isi: isiNotif, ke })))
  const pasien = { pasienId: p.id }

  if (jenis === 'keluhan' && isi.tingkat !== 'normal') {
    const berat = isi.tingkat === 'berat'
    await kirim(cari(berat ? ['petugas_tb', 'dokter'] : ['petugas_tb']), berat ? `${depan} melapor keluhan berat. Perlu dihubungi hari ini.` : `${depan} melapor keluhan.`, `/petugas?p=${p.id}`)
    if (berat) await kirim(cari(['pmo'], pasien), `${depan} melapor keluhan berat. Buka aplikasi untuk tahu yang harus dilakukan.`, '/pmo')
  }
  if (jenis === 'pesan') {
    if (akun.peran === 'pasien') await kirim(cari(['petugas_tb']), `Pesan baru dari ${depan}.`, `/petugas?p=${p.id}`)
    else await kirim(cari(['pasien'], pasien), 'Ada balasan dari petugas.', '/pasien?layar=pesan')
  }
  if (jenis === 'dokter') {
    await kirim(cari(['pasien', 'pmo'], pasien), 'Ada arahan baru dari dokter. Buka aplikasi sebelum minum obat berikutnya.', '')
    await kirim(cari(['petugas_tb']), `Dokter sudah memberi keputusan untuk ${depan}.`, `/petugas?p=${p.id}`)
  }
  if (jenis === 'dahak') {
    await kirim(cari(['pasien'], pasien), 'Hasil pemeriksaanmu sudah keluar.', '/pasien?layar=kabar')
    if (isi.hasil === 'positif') await kirim(cari(['dokter']), `${depan} perlu keputusan dokter.`, `/dokter?p=${p.id}`)
  }
  if (jenis === 'tindakan' && isi.kode === 'rujuk_dokter') await kirim(cari(['dokter']), `${depan} dirujuk dan menunggu keputusan.`, `/dokter?p=${p.id}`)
  if (jenis === 'tindakan' && isi.kode === 'kunjungan_rumah') await kirim(cari(['kader'], { desa: p.desa }), `Tugas kunjungan baru di ${p.desa}.`, '/kader')
  if (jenis === 'kunjungan') await kirim(cari(['petugas_tb']), `Laporan kunjungan untuk ${depan} sudah masuk.`, `/petugas?p=${p.id}`)
}

/* ---------- dosis ---------- */

const dosisHari = (db, pasienId, tanggal) => db.prepare(`SELECT * FROM dosis WHERE pasien_id = ? AND tanggal = ?`).bind(pasienId, tanggal).first()

/** Dosis untuk hari yang sama tidak boleh tercatat dua kali, kecuali petugas meminta rekam ulang. */
function bolehDosis(lama) {
  if (!lama || lama.keputusan === 'rekam_ulang') return
  throw new Tolak(409, lama.cara === 'pmo' ? 'Dosis hari itu sudah dikonfirmasi PMO.' : 'Video hari itu sudah terkirim.')
}

function tanggalDosis(p, at) {
  const tanggal = tanggalWIB(at)
  if (tanggal < p.tanggal_mulai) throw new Tolak(400, 'Pengobatan belum dimulai di tanggal itu.')
  return tanggal
}

const simpanDosis = (db, d) =>
  db
    .prepare(
      `INSERT INTO dosis (pasien_id, tanggal, cara, alasan, direkam_pada, diterima_pada, durasi, cek, video_kunci, video_jenis, oleh)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (pasien_id, tanggal) DO UPDATE SET
         cara = excluded.cara, alasan = excluded.alasan, direkam_pada = excluded.direkam_pada, diterima_pada = excluded.diterima_pada,
         durasi = excluded.durasi, cek = excluded.cek, video_kunci = excluded.video_kunci, video_jenis = excluded.video_jenis, oleh = excluded.oleh,
         keputusan = NULL, diputuskan_pada = NULL, diputuskan_oleh = NULL
       WHERE dosis.keputusan = 'rekam_ulang'`,
    )
    .bind(d.pasienId, d.tanggal, d.cara, d.alasan ?? null, d.at, new Date().toISOString(), d.durasi ?? null, d.cek ?? null, d.videoKunci ?? null, d.videoJenis ?? null, d.oleh)

async function dosisPmo({ env, db, akun, p, isi, at, nanti }) {
  if (isi.cara !== 'pmo') throw new Tolak(400, 'PMO hanya bisa mengonfirmasi dosis.')
  const tanggal = tanggalDosis(p, at)
  bolehDosis(await dosisHari(db, p.id, tanggal))
  await db.batch([simpanDosis(db, { pasienId: p.id, tanggal, cara: 'pmo', alasan: isi.alasan, at, oleh: akun.id }), naikkanVersi(db, p.puskesmas_id)])
  nanti(
    (async () => {
      const ids = await cariAkun(db, { peran: ['pasien'], puskesmasId: p.puskesmas_id, pasienId: p.id })
      await beriTahu(env, db, ids.map((akunId) => ({ akunId, judul: 'Dosis tercatat', isi: `${akun.nama} sudah mengonfirmasi untuk hari ini.`, ke: '/pasien', kunci: `pmo:${tanggal}` })))
    })(),
  )
  return json({ ok: true, at }, 201)
}

const JENIS_VIDEO = ['video/mp4', 'video/webm', 'video/quicktime']
const MAKS_VIDEO = 6 * 1024 * 1024
const LABEL_CEK = ['Cukup terang', 'Ada gerakan', 'Durasi cukup']

/**
 * Video minum obat dari HP pasien. Body = berkas video; keterangannya di header "x-rincian" (JSON):
 * { at, durasi, cek: [terang, gerak, durasi] } dengan nilai cek 0–1 yang dihitung di HP.
 */
export async function kirimVideo({ request, env, db, akun }) {
  const jenis = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (!JENIS_VIDEO.includes(jenis)) throw new Tolak(415, 'Format video tidak didukung.')
  let rincian
  try {
    rincian = JSON.parse(request.headers.get('x-rincian') ?? '')
  } catch {
    throw new Tolak(400, 'Keterangan video tidak terbaca.')
  }
  const p = await pasienMilik(db, akun, akun.pasien_id)
  if (p.ditutup) throw new Tolak(409, 'Pengobatanmu sudah ditutup.')
  if (!p.setuju_video) throw new Tolak(403, 'Persetujuan video sudah dicabut. Dosis dikonfirmasi lewat PMO.')
  const at = waktuKejadian(rincian?.at)
  const tanggal = tanggalDosis(p, at)
  bolehDosis(await dosisHari(db, p.id, tanggal))

  if (Number(request.headers.get('content-length') ?? 0) > MAKS_VIDEO) throw new Tolak(413, 'Video terlalu besar. Rekam paling lama 20 detik.')
  const isi = await request.arrayBuffer()
  if (isi.byteLength > MAKS_VIDEO) throw new Tolak(413, 'Video terlalu besar. Rekam paling lama 20 detik.')
  if (isi.byteLength < 2000) throw new Tolak(400, 'Video kosong. Coba rekam lagi.')
  const durasi = Math.round(Number(rincian.durasi))
  const nilai = Array.isArray(rincian.cek) ? rincian.cek : []
  const cek = LABEL_CEK.map((label, i) => ({ label, value: Math.min(1, Math.max(0, Number(nilai[i]) || 0)) }))

  // video tidak masuk database: disimpan di KV dan terhapus sendiri sesudah 7 hari, atau begitu petugas memutuskan
  const kunci = `${p.id}/${tanggal}/${crypto.randomUUID()}`
  await env.VIDEO.put(kunci, isi, { expirationTtl: HARI_SIMPAN_VIDEO * 86400 })
  const [tersimpan] = await db.batch([
    simpanDosis(db, {
      pasienId: p.id,
      tanggal,
      cara: 'video',
      at,
      durasi: durasi > 0 && durasi < 120 ? durasi : null,
      cek: JSON.stringify(cek),
      videoKunci: kunci,
      videoJenis: jenis,
      oleh: akun.id,
    }),
    naikkanVersi(db, p.puskesmas_id),
  ])
  if (!tersimpan.meta.changes) {
    await env.VIDEO.delete(kunci)
    throw new Tolak(409, 'Dosis hari itu sudah tercatat.')
  }
  return json({ ok: true, at }, 201)
}

const dosisPuskesmas = async (db, akun, id) => {
  const d = Number.isInteger(id)
    ? await db.prepare(`SELECT d.*, p.puskesmas_id, p.nama FROM dosis d JOIN pasien p ON p.id = d.pasien_id WHERE d.id = ? AND p.puskesmas_id = ?`).bind(id, akun.puskesmas_id).first()
    : null
  if (!d || d.cara !== 'video') throw new Tolak(404, 'Video tidak ditemukan.')
  return d
}

/** Petugas menonton video. Setiap pemutaran dicatat di jejak akses. */
export async function putarVideo({ env, db, akun, url }) {
  const d = await dosisPuskesmas(db, akun, Number(url.searchParams.get('dosis')))
  const isi = d.video_kunci && (await env.VIDEO.get(d.video_kunci, 'arrayBuffer'))
  if (!isi) throw new Tolak(410, 'Video sudah dihapus.')
  await jejak(db, akun.id, 'tonton_video', `${d.pasien_id}/${d.tanggal}`).run()
  return new Response(isi, { headers: { 'content-type': d.video_jenis, 'cache-control': 'no-store', 'content-disposition': 'inline' } })
}

/** Keputusan petugas atas video. Videonya langsung dihapus sesudah diputuskan. */
export async function verifikasi({ request, env, db, akun, nanti }) {
  const b = await isiBody(request)
  if (!['diterima', 'rekam_ulang'].includes(b.keputusan)) throw new Tolak(400, 'Keputusan tidak dikenal.')
  const d = await dosisPuskesmas(db, akun, b.dosisId)
  if (d.keputusan) throw new Tolak(409, 'Video ini sudah diputuskan petugas lain.')
  const [ubah] = await db.batch([
    db
      .prepare(`UPDATE dosis SET keputusan = ?, diputuskan_pada = ?, diputuskan_oleh = ?, video_kunci = NULL WHERE id = ? AND keputusan IS NULL`)
      .bind(b.keputusan, new Date().toISOString(), akun.id, d.id),
    naikkanVersi(db, d.puskesmas_id),
  ])
  if (!ubah.meta.changes) throw new Tolak(409, 'Video ini sudah diputuskan petugas lain.')
  if (d.video_kunci) await env.VIDEO.delete(d.video_kunci)
  if (b.keputusan === 'rekam_ulang' && d.tanggal === tanggalWIB()) {
    nanti(
      (async () => {
        const ids = await cariAkun(db, { peran: ['pasien'], puskesmasId: d.puskesmas_id, pasienId: d.pasien_id })
        await beriTahu(env, db, ids.map((akunId) => ({ akunId, judul: 'Rekam sekali lagi, ya', isi: 'Rekaman tadi kurang jelas. Buka aplikasi untuk merekam ulang.', ke: '/pasien?layar=rec' })))
      })(),
    )
  }
  return json({ ok: true })
}

/** PMO mengingatkan pasien lewat pemberitahuan. Paling banyak 3 kali sehari. */
export async function ingatkan({ env, db, akun }) {
  const p = await pasienMilik(db, akun, akun.pasien_id)
  const hariIni = tanggalWIB()
  if (p.ditutup) throw new Tolak(409, 'Pengobatan sudah ditutup.')
  const ids = await cariAkun(db, { peran: ['pasien'], puskesmasId: p.puskesmas_id, pasienId: p.id })
  if (!ids.length) throw new Tolak(409, 'Pasien belum memakai aplikasi di HP-nya. Ingatkan langsung, ya.')
  const { n } = await db.prepare(`SELECT count(*) AS n FROM notif WHERE akun_id = ? AND kunci LIKE ?`).bind(ids[0], `dari_pmo:${hariIni}:%`).first()
  if (n >= 3) throw new Tolak(429, 'Sudah diingatkan 3 kali hari ini. Coba telepon atau temui langsung.')
  const terkirim = await beriTahu(env, db, [{ akunId: ids[0], judul: `Pesan dari ${akun.nama}`, isi: 'Jangan lupa rutinitas hari ini, ya.', ke: '/pasien', kunci: `dari_pmo:${hariIni}:${n + 1}` }])
  return json({ ok: true, terkirim: terkirim > 0 })
}

