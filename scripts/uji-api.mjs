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
  assert.match(r.dibuatPada, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)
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
