import Logo from '../components/Logo'
import Icon from '../components/Icon'
import Blister from '../components/Blister'

const DEMO = [
  { href: '#/petugas', peran: 'Petugas TB', nama: 'Ns. Rina Kartika', icon: 'calendar', teks: 'Antrean risiko, verifikasi video, tindak lanjut' },
  { href: '#/dokter', peran: 'Dokter', nama: 'dr. Hana', icon: 'stetoskop', teks: 'Memutuskan rujukan: keluhan berat dan dahak positif' },
  { href: '#/kader', peran: 'Kader', nama: 'Pak Udin', icon: 'house', teks: 'Kunjungan rumah dan kontak serumah' },
  { href: '#/pasien', peran: 'Pasien', nama: 'Bu Sari', icon: 'video', teks: 'Rekam minum obat, riwayat, keluhan' },
  { href: '#/pmo', peran: 'PMO', nama: 'Mas Dimas', icon: 'people', teks: 'Mendampingi dan mengonfirmasi dosis' },
]

// strip hiasan: satu bulan pengobatan yang hampir sempurna
const HIAS = Array.from({ length: 40 }, (_, i) => (i === 39 ? 't' : i === 11 || i === 30 ? 'p' : i === 22 ? 'm' : 'o'))

/** Pintu demo: pilih peran, tanpa akun. Yang punya akun masuk lewat /app (sistem asli). */
export default function Masuk() {
  return (
    <div className="lg-page">
      <aside className="lg-art">
        <a href="#/" className="lg-art__logo">
          <Logo size={26} light />
        </a>
        <Blister strip={HIAS} size="md" cols={8} tone="dark" animate className="lg-art__strip" />
        <p className="lg-art__q">
          Setiap pagi, 47 pasien Puskesmas Sukamaju minum obat. TuntasTB memberi tahu siapa yang perlu dibantu hari ini.
        </p>
      </aside>

      <main className="lg-main">
        <section className="lg-demo" aria-labelledby="lg-demo-h">
          <h1 id="lg-demo-h">Mau lihat dari sisi siapa?</h1>
          <p className="lg-sub">Demo ini terbuka tanpa akun. Kelima peran memakai data contoh yang sama, jadi yang dikirim dari satu layar muncul di layar lain.</p>
          <ul>
            {DEMO.map((d) => (
              <li key={d.href}>
                <a href={d.href}>
                  <span className="lg-demo__icon">
                    <Icon name={d.icon} size={18} />
                  </span>
                  <span>
                    <b>{d.peran}</b> · {d.nama}
                    <small>{d.teks}</small>
                  </span>
                  <Icon name="arrow" size={16} className="arrow" />
                </a>
              </li>
            ))}
          </ul>
          <p className="lg-asli">
            Sudah punya akun dari puskesmas? <a href="/app">Masuk ke aplikasi</a>
          </p>
        </section>
      </main>
    </div>
  )
}
