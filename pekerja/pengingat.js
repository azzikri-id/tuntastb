// Worker terjadwal: mengirim pengingat minum obat. Cloudflare Pages tidak punya jadwal sendiri, jadi dipisah.
// Memakai database dan kunci yang sama dengan sistem asli. Terbitkan: npm run deploy:pengingat
import { jalankanPengingat } from '../server/app/pengingat.js'

export default {
  async scheduled(jadwal, env) {
    const n = await jalankanPengingat(env, new Date(jadwal.scheduledTime))
    console.log(`${n} pengingat disiapkan`)
  },
}
