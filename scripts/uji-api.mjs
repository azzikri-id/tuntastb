// Uji asap API terhadap server yang sedang berjalan (lokal atau produksi).
// Pakai: node scripts/uji-api.mjs [basis-url]   (bawaan http://127.0.0.1:8788)
import assert from 'node:assert/strict'

const BASIS = (process.argv[2] ?? 'http://127.0.0.1:8788').replace(/\/$/, '')
const SESI = `uji-${Date.now().toString(36)}`
const SESI_LAIN = `${SESI}-lain`

const ambil = async (sesi) => {
  const r = await fetch(`${BASIS}/api/pasien?sesi=${sesi}`)
  assert.equal(r.status, 200)
  assert.match(r.headers.get('content-type'), /application\/json/)
  return (await r.json()).pasien
}
const kirim = async (path, body, harap = 200) => {
  const r = await fetch(BASIS + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  assert.equal(r.status, harap, `${path} -> ${r.status}`)
  return r.json()
}

const uji = []
const it = (nama, fn) => uji.push([nama, fn])

let pasien, video
it('GET /api/pasien mengembalikan 47 pasien dengan strip 28 hari', async () => {
  pasien = await ambil(SESI)
  assert.equal(pasien.length, 47)
  assert.ok(pasien.every((p) => p.strip.length === 28))
  video = pasien.find((p) => p.video)
  assert.ok(video, 'ada video menunggu verifikasi')
  assert.equal(video.strip.at(-1), 'v')
})
it('verifikasi "diterima" mengubah dosis hari ini menjadi terverifikasi', async () => {
  await kirim('/api/verifikasi', { sesi: SESI, pasienId: video.id, keputusan: 'diterima' })
  const p = (await ambil(SESI)).find((x) => x.id === video.id)
  assert.equal(p.strip.at(-1), 'o')
})
it('tindak lanjut tersimpan beserta waktunya', async () => {
  const id = pasien[0].id
  const r = await kirim('/api/tindak-lanjut', { sesi: SESI, pasienId: id, jenis: 'telepon', catatan: 'uji' })
  assert.match(r.dibuatPada, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/)
  const p = (await ambil(SESI)).find((x) => x.id === id)
  assert.equal(p.handled.action, 'Telepon pasien')
})
it('sesi lain tidak melihat perubahan tersebut', async () => {
  const lain = await ambil(SESI_LAIN)
  assert.equal(lain.find((x) => x.id === video.id).strip.at(-1), 'v')
  assert.equal(lain.find((x) => x.id === pasien[0].id).handled, null)
})
it('input tidak valid ditolak', async () => {
  await kirim('/api/tindak-lanjut', { sesi: SESI, pasienId: pasien[0].id, jenis: 'hapus' }, 400)
  await kirim('/api/verifikasi', { sesi: 'x', pasienId: video.id, keputusan: 'diterima' }, 400)
  await kirim('/api/tindak-lanjut', { sesi: SESI, pasienId: 'TB-TIDAK-ADA', jenis: 'telepon' }, 404)
  assert.equal((await fetch(`${BASIS}/api/verifikasi`)).status, 405)
  assert.equal((await fetch(`${BASIS}/api/tidak-ada`)).status, 404)
})
const BARU = {
  nama: 'Pasien Uji',
  umur: 40,
  jenisKelamin: 'L',
  desa: 'Sukamaju',
  rt: '02',
  telepon: '081234567890',
  hasilTes: 'bta',
  beratBadan: 60,
  pmo: { nama: 'Keluarga Uji', hubungan: 'istri', telepon: '' },
  setujuVideo: true,
}
let idBaru
it('pendaftaran pasien baru: data salah ditolak per kolom', async () => {
  const r = await kirim('/api/pasien', { sesi: SESI, ...BARU, umur: 9, telepon: '12', beratBadan: 20 }, 400)
  assert.deepEqual(Object.keys(r.galat).sort(), ['beratBadan', 'telepon', 'umur'])
  await kirim('/api/pasien', { sesi: SESI, ...BARU, pmo: null, setujuVideo: false }, 400)
  // tipe data aneh harus ditolak dengan 400, bukan membuat server galat
  const aneh = await kirim('/api/pasien', { sesi: SESI, ...BARU, nama: 12345, desa: 'Luar Wilayah', pmo: { nama: 7, hubungan: 'istri' } }, 400)
  assert.deepEqual(Object.keys(aneh.galat).sort(), ['desa', 'nama', 'pmoNama'])
})
it('pendaftaran pasien baru tersimpan dan mulai minum obat hari ini', async () => {
  const r = await kirim('/api/pasien', { sesi: SESI, ...BARU }, 201)
  assert.match(r.id, /^TB-SKM-\d{4}$/)
  idBaru = r.id
  const list = await ambil(SESI)
  assert.equal(list.length, 48)
  const p = list.find((x) => x.id === idBaru)
  assert.equal(p.strip.at(-1), 't')
  assert.equal(p.strip.slice(0, 27).join(''), '-'.repeat(27))
  assert.equal(p.phone, '0812-••••-7890')
})
it('pasien baru hanya terlihat oleh sesi yang mendaftarkan', async () => {
  const lain = await ambil(SESI_LAIN)
  assert.equal(lain.length, 47)
  assert.ok(!lain.some((x) => x.id === idBaru))
})
it('atur ulang demo mengembalikan kondisi awal', async () => {
  await kirim('/api/demo/reset', { sesi: SESI })
  const p = await ambil(SESI)
  assert.equal(p.length, 47)
  assert.equal(p.find((x) => x.id === video.id).strip.at(-1), 'v')
  assert.equal(p.find((x) => x.id === pasien[0].id).handled, null)
})

/* ---------- peristiwa: alur antarperan ---------- */
const satu = async (id, sesi = SESI) => {
  const r = await fetch(`${BASIS}/api/pasien?sesi=${sesi}&id=${id}`)
  assert.equal(r.status, 200)
  const { pasien: list } = await r.json()
  assert.equal(list.length, 1)
  return list[0]
}
const catat = (pasienId, jenis, data, harap = 201, sesi = SESI) => kirim('/api/peristiwa', { sesi, pasienId, jenis, data }, harap)
const skor = (p) => p.reasons.reduce((s, r) => s + r.pts, 0)
const idDari = (nama) => pasien.find((p) => p.name === nama).id

it('GET ?id= hanya mengembalikan satu pasien, id asing 404', async () => {
  assert.equal((await satu(idDari('Sari Wulandari'))).name, 'Sari Wulandari')
  assert.equal((await fetch(`${BASIS}/api/pasien?sesi=${SESI}&id=TB-SKM-9999`)).status, 404)
})
it('video dari HP pasien masuk antrean, diminta ulang, lalu diterima', async () => {
  const id = idDari('Sari Wulandari')
  await catat(id, 'dosis', { cara: 'video' })
  assert.equal((await satu(id)).strip.at(-1), 'v')
  await kirim('/api/verifikasi', { sesi: SESI, pasienId: id, keputusan: 'rekam_ulang' })
  assert.equal((await satu(id)).strip.at(-1), 't')
  await catat(id, 'dosis', { cara: 'video' })
  await kirim('/api/verifikasi', { sesi: SESI, pasienId: id, keputusan: 'diterima' })
  assert.equal((await satu(id)).strip.at(-1), 'o')
})
it('dosis lewat PMO tercatat berbeda dari video, alasan wajib', async () => {
  const id = idDari('Rudi Hartono')
  await catat(id, 'dosis', { cara: 'pmo' }, 400)
  await catat(id, 'dosis', { cara: 'pmo', alasan: 'Tidak ada kuota' })
  assert.equal((await satu(id)).strip.at(-1), 'p')
})
it('keluhan ringan menambah skor sedikit, air kencing merah tidak', async () => {
  const id = idDari('Agus Prasetyo')
  const awal = skor(await satu(id))
  await catat(id, 'keluhan', { gejala: ['kencing'], sejak: 'Hari ini' })
  assert.equal(skor(await satu(id)), awal)
  await catat(id, 'keluhan', { gejala: ['mual', 'nafsu'], sejak: 'Hari ini' })
  assert.equal(skor(await satu(id)), awal + 15)
})
it('keluhan berat -> skor merah dan masuk antrean dokter; keputusan dokter menurunkannya', async () => {
  const id = idDari('Maria Ngongo')
  const awal = skor(await satu(id))
  await catat(id, 'keluhan', { gejala: ['mual', 'kuning'], sejak: '2–3 hari' })
  let p = await satu(id)
  assert.equal(skor(p), awal + 70)
  assert.equal(p.handled, null)
  assert.equal(p.events.at(-1).tingkat, 'berat')
  await catat(id, 'dokter', { keputusan: 'sembarang' }, 400)
  await catat(id, 'dokter', { keputusan: 'henti_sementara', catatan: 'cek SGOT' })
  p = await satu(id)
  assert.equal(skor(p), awal + 28)
  assert.match(p.handled.action, /hentikan obat sementara/)
})
it('kunjungan kader: sisa tablet tersimpan, tidak bertemu menambah skor', async () => {
  const id = idDari('Yohanes Bria')
  const awal = skor(await satu(id))
  await catat(id, 'kunjungan', { bertemu: true, sisa: 30, seharusnya: 12, alasan: ['Lupa'], tindakan: [], catatan: '' }, 400)
  await catat(id, 'kunjungan', { bertemu: false, catatan: 'Rumah kosong' })
  assert.equal(skor(await satu(id)), awal + 15)
  await catat(id, 'kunjungan', { bertemu: true, sisa: 30, seharusnya: 12, alasan: ['Lupa'], tindakan: ['Minum obat di depan kader'], catatan: '' })
  const p = await satu(id)
  assert.equal(skor(p), awal)
  assert.deepEqual([p.events.at(-1).sisa, p.events.at(-1).alasan], [30, ['Lupa']])
})
it('skrining kontak serumah: bergejala dirujuk, balita diprioritaskan, anggota baru ikut tersimpan', async () => {
  const id = idDari('Rudi Hartono')
  const { contacts } = await satu(id)
  assert.equal(contacts.length, 4)
  const hasil = contacts.map((c) => ({ kontakId: c.id, nama: c.nama, hubungan: c.hubungan, umur: c.umur, gejala: c.umur > 60 ? ['Batuk 2 minggu atau lebih'] : [] }))
  await catat(id, 'skrining', { hasil: [...hasil, { kontakId: null, nama: 'Dini', hubungan: 'adik', umur: 20, gejala: [] }] })
  const p = await satu(id)
  assert.equal(p.contacts.length, 5)
  const nilai = p.events.findLast((e) => e.jenis === 'skrining').hasil.map((h) => h.hasil)
  assert.deepEqual(nilai.toSorted(), ['aman', 'aman', 'aman', 'rujuk', 'tpt'])
  // kontak milik pasien lain ditolak
  await catat(idDari('Siti Aminah'), 'skrining', { hasil: [hasil[0]] }, 400)
})
it('pesan dua arah dan pengingat tersimpan', async () => {
  const id = idDari('Sari Wulandari')
  await catat(id, 'pesan', { dari: 'pasien', teks: 'Obat saya hampir habis' })
  await catat(id, 'pesan', { dari: 'petugas', teks: 'Datang besok ya, Bu' })
  await catat(id, 'pesan', { dari: 'orang', teks: 'x' }, 400)
  await catat(id, 'pengingat', { jam: '06.00', kePmo: false })
  const p = await satu(id)
  assert.deepEqual(p.events.filter((e) => e.jenis === 'pesan').map((e) => e.dari), ['pasien', 'petugas'])
  assert.deepEqual(p.reminder, { jam: '06.00', kePmo: false })
})
it('dahak terlalu dini ditolak; dahak positif bulan ke-2 menambah 40', async () => {
  await catat(idDari('Yohanes Bria'), 'dahak', { bulan: 2, hasil: 'negatif' }, 400)
  const id = idDari('Dewi Lestari')
  const awal = skor(await satu(id))
  await catat(id, 'dahak', { bulan: 2, hasil: 'positif' })
  assert.equal(skor(await satu(id)), awal + 40)
})
it('hasil akhir "sembuh" butuh hari ke-180 dan dahak akhir negatif', async () => {
  await catat(idDari('Siti Aminah'), 'akhir', { hasil: 'sembuh' }, 400)
  const id = idDari('Sri Wahyuni')
  await catat(id, 'akhir', { hasil: 'sembuh' }, 400)
  await catat(id, 'dahak', { bulan: 6, hasil: 'negatif' })
  await catat(id, 'akhir', { hasil: 'lengkap' }, 400)
  await catat(id, 'akhir', { hasil: 'sembuh' })
  assert.equal((await satu(id)).events.at(-1).hasil, 'sembuh')
})
it('peristiwa satu sesi tidak terlihat di sesi lain, dan hilang setelah diatur ulang', async () => {
  const baru = (p) => p.events.filter((e) => !e.dasar).length
  assert.equal((await ambil(SESI_LAIN)).reduce((n, p) => n + baru(p), 0), 0)
  assert.ok((await ambil(SESI)).reduce((n, p) => n + baru(p), 0) > 10)
  await kirim('/api/demo/reset', { sesi: SESI })
  const p = await ambil(SESI)
  assert.equal(p.reduce((n, x) => n + baru(x), 0), 0)
  assert.equal(p.find((x) => x.name === 'Rudi Hartono').contacts.length, 4)
  assert.equal(p.find((x) => x.name === 'Sari Wulandari').reminder, null)
})
it('jenis peristiwa dan isi yang aneh ditolak dengan 400', async () => {
  const id = idDari('Sari Wulandari')
  await catat(id, 'hapus', {}, 400)
  await catat(id, 'constructor', {}, 400)
  await catat(id, 'keluhan', { gejala: 'mual', sejak: 'Hari ini' }, 400)
  await catat(id, 'keluhan', { gejala: [], sejak: 'Hari ini' }, 400)
  await catat(id, 'pesan', { dari: 'pasien', teks: '   ' }, 400)
  await catat('TB-TIDAK-ADA', 'pesan', { dari: 'pasien', teks: 'halo' }, 404)
})

let gagal = 0
for (const [nama, fn] of uji) {
  try {
    await fn()
    console.log(`  ok  ${nama}`)
  } catch (e) {
    gagal++
    console.log(`GAGAL ${nama}\n      ${e.message}`)
  }
}
await kirim('/api/demo/reset', { sesi: SESI }).catch(() => {})
console.log(gagal ? `\n${gagal} uji gagal` : `\nSemua ${uji.length} uji lulus (${BASIS})`)
process.exit(gagal ? 1 : 0)
