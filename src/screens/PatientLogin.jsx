import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import Logo from '../components/Logo'

const KODE = '482916'
const POIN = [
  { icon: 'eye', t: 'Video hanya dilihat petugas TB Puskesmas Sukamaju.' },
  { icon: 'lock', t: 'Video dihapus otomatis setelah dicek petugas.' },
  { icon: 'people', t: 'Tidak bisa merekam? Mas Dimas (PMO) bisa mengonfirmasi dosis.' },
]

/** Masuk dengan nomor HP + kode SMS, lalu persetujuan perekaman video sebelum aplikasi dipakai. */
export default function PatientLogin({ onDone, interactive = false }) {
  const [langkah, setLangkah] = useState('nomor') // nomor | kode | setuju
  const [isi, setIsi] = useState(0) // jumlah digit kode yang sudah terisi
  const [setuju, setSetuju] = useState(false)
  const tab = interactive ? 0 : -1

  // kode SMS terisi otomatis seperti di HP Android
  useEffect(() => {
    if (langkah !== 'kode' || isi >= KODE.length) return
    const id = setTimeout(() => setIsi((x) => x + 1), isi === 0 ? 700 : 120)
    return () => clearTimeout(id)
  }, [langkah, isi])

  return (
    <div className="ph-screen ph-login">
      {langkah !== 'nomor' && (
        <button className="ph-back" onClick={() => setLangkah(langkah === 'setuju' ? 'kode' : 'nomor')} tabIndex={tab}>
          <Icon name="back" size={18} /> Kembali
        </button>
      )}

      {langkah === 'nomor' && (
        <>
          <div className="ph-login__art" aria-hidden="true">
            <span className="ph-login__sun" />
            <span className="bub bub--ok">
              <Icon name="check" size={18} stroke={3} />
            </span>
            <span className="bub bub--ok">
              <Icon name="check" size={18} stroke={3} />
            </span>
            <span className="bub bub--today" />
          </div>
          <Logo size={26} />
          <p className="ph-title ph-login__h">Teman minum obat sampai tuntas.</p>
          <label className="ph-field">
            <span>Nomor HP yang didaftarkan di puskesmas</span>
            <span className="ph-field__box">
              <b>+62</b>
              <input defaultValue="815 2231 8190" inputMode="tel" tabIndex={tab} aria-label="Nomor HP" />
            </span>
          </label>
          <button className="ph-btn" onClick={() => setLangkah('kode')} tabIndex={tab}>
            Kirim kode lewat SMS
          </button>
          <p className="ph-dose__note ph-center">Belum terdaftar? Minta petugas TB di puskesmas untuk mendaftarkan.</p>
        </>
      )}

      {langkah === 'kode' && (
        <>
          <p className="ph-title">Masukkan kode</p>
          <p className="ph-hello">Kode 6 angka dikirim lewat SMS ke 0815-••••-8190.</p>
          <div className="ph-otp" aria-label="Kode SMS">
            {KODE.split('').map((d, i) => (
              <span key={i} className={i < isi ? 'is-on' : i === isi ? 'is-now' : ''}>
                {i < isi ? d : ''}
              </span>
            ))}
          </div>
          <p className="ph-dose__note">{isi < KODE.length ? 'Membaca kode dari SMS…' : 'Kode cocok.'}</p>
          <button className="ph-btn" disabled={isi < KODE.length} onClick={() => setLangkah('setuju')} tabIndex={tab}>
            Lanjut
          </button>
        </>
      )}

      {langkah === 'setuju' && (
        <>
          <p className="ph-title">Sebelum mulai, Bu Sari</p>
          <p className="ph-hello">Setiap pagi kamu merekam video 15 detik saat minum obat. Ini yang terjadi dengan videonya:</p>
          <ul className="ph-consent">
            {POIN.map((p) => (
              <li key={p.icon}>
                <span>
                  <Icon name={p.icon} size={18} />
                </span>
                {p.t}
              </li>
            ))}
          </ul>
          <label className="ph-check">
            <input type="checkbox" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} tabIndex={tab} />
            <span className="ph-pick__box">
              <Icon name="check" size={14} stroke={3} />
            </span>
            Saya mengerti dan setuju merekam video minum obat.
          </label>
          <button className="ph-btn" disabled={!setuju} onClick={onDone} tabIndex={tab}>
            Mulai
          </button>
          <p className="ph-dose__note ph-center">Persetujuan bisa dicabut kapan saja lewat menu Akun.</p>
        </>
      )}
    </div>
  )
}
