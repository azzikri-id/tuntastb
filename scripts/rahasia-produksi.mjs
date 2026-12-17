// Membuat rahasia baru dan menyimpannya langsung di Cloudflare. Nilainya tidak ditampilkan dan tidak ditulis ke berkas.
// Cukup sekali. Jalankan sesudah: npm run deploy && npm run deploy:pengingat
// Pakai: npm run app:rahasia
import { execSync } from 'node:child_process'
import { rahasiaBaru } from './rahasia.mjs'

const daftar = execSync('npx wrangler pages secret list --project-name tuntastb', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
if (/\bLADA\b/.test(daftar)) {
  console.log('Rahasia produksi sudah ada, tidak diubah. Mengganti LADA membuat semua kata sandi dan PIN tidak berlaku.')
  process.exit(0)
}
const r = await rahasiaBaru()
const simpan = (perintah, nilai) => execSync(`npx wrangler ${perintah}`, { input: nilai, stdio: ['pipe', 'ignore', 'inherit'] })
// kunci push dulu: kalau gagal di tengah jalan, LADA belum tersimpan dan skrip ini bisa diulang
simpan('secret put VAPID_JWK --config pekerja/wrangler.toml', r.VAPID_JWK)
simpan('pages secret put VAPID_JWK --project-name tuntastb', r.VAPID_JWK)
simpan('pages secret put LADA --project-name tuntastb', r.LADA)
console.log('Rahasia produksi tersimpan. Terbitkan ulang supaya terpakai: npm run deploy')
