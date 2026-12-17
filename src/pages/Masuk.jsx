import { useState } from 'react'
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

export default function Masuk() {
  const [id, setId] = useState('')
  const [sandi, setSandi] = useState('')
  const [lihat, setLihat] = useState(false)
  const [galat, setGalat] = useState('')

  const kirim = (e) => {
    e.preventDefault()
    if (!id.trim() || !sandi) {
      setGalat('Isi email atau NIP dan kata sandi.')
      return
    }
    // prototipe: belum ada autentikasi sungguhan, semua akun masuk sebagai petugas TB demo
    window.location.hash = '/petugas'
  }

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
        <form className="lg-form" onSubmit={kirim} noValidate>
          <h1>Masuk</h1>
          <p className="lg-sub">Untuk petugas puskesmas, dokter, dan kader.</p>

          <label className="fm-field">
            <span>Email atau NIP</span>
            <input
              value={id}
              onChange={(e) => setId(e.target.value)}
              autoComplete="username"
              placeholder="rina@puskesmas-sukamaju.go.id"
              aria-invalid={Boolean(galat && !id.trim())}
            />
          </label>
          <label className="fm-field">
            <span>Kata sandi</span>
            <span className="fm-pass">
              <input
                type={lihat ? 'text' : 'password'}
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(galat && !sandi)}
              />
              <button type="button" onClick={() => setLihat((x) => !x)} aria-label={lihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>
                <Icon name="eye" size={18} />
              </button>
            </span>
          </label>
          {galat && (
            <p className="fm-error" role="alert">
              {galat}
            </p>
          )}
          <button className="btn lg-submit">
            Masuk <Icon name="arrow" size={16} className="arrow" />
          </button>
          <p className="lg-note">
            <Icon name="lock" size={14} /> Akses tercatat. Data pasien dilindungi sesuai UU Pelindungan Data Pribadi.
          </p>
        </form>

        <section className="lg-demo" aria-labelledby="lg-demo-h">
          <h2 id="lg-demo-h">Coba tanpa akun</h2>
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
          <p className="lg-note">Pasien dan PMO masuk lewat aplikasi HP dengan nomor HP dan kode SMS.</p>
        </section>
      </main>
    </div>
  )
}
