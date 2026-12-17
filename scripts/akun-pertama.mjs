// Membuat puskesmas (kalau belum ada) dan akun petugas TB pertama, lalu mencetak tautan aktivasinya.
// Nama, nomor HP, dan kata sandi diisi sendiri oleh petugas di tautan itu; skrip ini tidak pernah mengetahuinya.
// Pakai: node scripts/akun-pertama.mjs            -> database lokal
//        node scripts/akun-pertama.mjs --remote   -> database produksi
import { execFileSync } from 'node:child_process'
import { createHash, randomInt } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const jauh = process.argv.includes('--remote')
const alamat = jauh ? 'https://tuntastb.pages.dev' : 'http://127.0.0.1:8788'
const HURUF = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'
const kode = Array.from({ length: 10 }, () => HURUF[randomInt(HURUF.length)]).join('')
const hash = createHash('sha256').update(kode).digest('hex')
const kini = new Date().toISOString()
const sampai = new Date(Date.now() + 7 * 864e5).toISOString()

const sql = `
INSERT INTO puskesmas (id, nama, kode) SELECT 1, 'Puskesmas', 'PKM' WHERE NOT EXISTS (SELECT 1 FROM puskesmas);
DELETE FROM akun WHERE hp IS NULL AND sandi_hash IS NULL AND kelompok = 'staf';
INSERT INTO akun (puskesmas_id, peran, kelompok, nama, dibuat_pada) VALUES (1, 'petugas_tb', 'staf', 'Petugas TB', '${kini}');
INSERT INTO kode_aktivasi (kode_hash, akun_id, kedaluwarsa) SELECT '${hash}', max(id), '${sampai}' FROM akun WHERE hp IS NULL AND kelompok = 'staf';
`
// lewat berkas sementara: kodenya tidak muncul di daftar proses
const folder = mkdtempSync(join(tmpdir(), 'tuntastb-'))
const berkas = join(folder, 'akun.sql')
try {
  writeFileSync(berkas, sql)
  execFileSync('npx', ['wrangler', 'd1', 'execute', 'tuntastb-asli', jauh ? '--remote' : '--local', '--yes', '--file', `"${berkas}"`], { stdio: ['ignore', 'ignore', 'inherit'], shell: true })
} finally {
  rmSync(folder, { recursive: true, force: true })
}
console.log(`Tautan aktivasi petugas pertama (sekali pakai, berlaku 7 hari):\n${alamat}/app#/aktivasi?k=${kode.slice(0, 5)}-${kode.slice(5)}`)
