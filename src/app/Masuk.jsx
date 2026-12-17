import { useCallback, useEffect, useState } from 'react'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import { anda, panggilPasien } from '../data/orang'
import { panggil } from './panggil'
import { IsianSandi, Kolom } from './Isian'

const KELOMPOK = {
  pasien: { label: 'Pasien', sandi: 'PIN', lupa: 'Lupa PIN? Minta kode baru ke petugas puskesmas.' },
  pmo: { label: 'Pendamping', sandi: 'PIN', lupa: 'Lupa PIN? Minta kode baru ke petugas puskesmas.' },
  staf: { label: 'Puskesmas', sandi: 'Kata sandi', lupa: 'Lupa kata sandi? Petugas TB bisa membuatkan kode baru dari halaman Tim.' },
}
const HIAS = Array.from({ length: 40 }, (_, i) => (i === 39 ? 't' : i === 11 || i === 30 ? 'p' : 'o'))

/** Kerangka halaman sebelum masuk. */
function Halaman({ children }) {
  return (
    <div className="lg-page na-masuk">
      <aside className="lg-art">
        <a href="/" className="lg-art__logo">
          <Logo size={26} light />
        </a>
        <Blister strip={HIAS} size="md" cols={8} tone="dark" animate className="lg-art__strip" />
        <p className="lg-art__q">Satu kotak untuk satu hari. Isi sampai lembar terakhir, kami temani.</p>
      </aside>
      <main className="lg-main">{children}</main>
    </div>
  )
}

const terakhir = () => {
  try {
    return localStorage.getItem('ttb-kelompok')
  } catch {
    return null
  }
}

export default function Masuk({ onMasuk, pesan }) {
  const [kelompok, setKelompok] = useState(() => (KELOMPOK[terakhir()] ? terakhir() : 'pasien'))
  const [hp, setHp] = useState('')
  const [sandi, setSandi] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const k = KELOMPOK[kelompok]

  const kirim = async (e) => {
    e.preventDefault()
    if (!hp.trim() || !sandi) return setGalat(`Isi nomor HP dan ${k.sandi}.`)
    setSibuk(true)
    setGalat('')
    try {
      await panggil('masuk', { kelompok, hp, sandi })
      try {
        localStorage.setItem('ttb-kelompok', kelompok)
      } catch {
        /* tidak diingat */
      }
      await onMasuk()
    } catch (err) {
      setGalat(err.message)
      setSibuk(false)
    }
  }

  return (
    <Halaman>
      <form className="lg-form" onSubmit={kirim} noValidate>
        <h1>Masuk</h1>
        {pesan && (
          <p className="na-pesan" role="status">
            {pesan}
          </p>
        )}
        <div className="fm-seg" role="radiogroup" aria-label="Masuk sebagai">
          {Object.entries(KELOMPOK).map(([id, x]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={kelompok === id}
              className={kelompok === id ? 'is-on' : ''}
              onClick={() => {
                setKelompok(id)
                setSandi('')
                setGalat('')
              }}
            >
              {x.label}
            </button>
          ))}
        </div>
        <Kolom label="Nomor HP" hint={kelompok === 'staf' ? 'Petugas TB, dokter, dan kader' : 'Yang didaftarkan di puskesmas'}>
          <input name="hp" type="tel" inputMode="tel" autoComplete="username" value={hp} onChange={(e) => setHp(e.target.value)} placeholder="0812 3456 7890" />
        </Kolom>
        <IsianSandi key={kelompok} label={k.sandi} pin={kelompok !== 'staf'} nilai={sandi} onUbah={setSandi} />
        {galat && (
          <p className="fm-error" role="alert">
            {galat}
          </p>
        )}
        <button className="btn lg-submit" disabled={sibuk}>
          {sibuk ? 'Memeriksa…' : 'Masuk'}
        </button>
        <p className="lg-note">{k.lupa}</p>
      </form>
      <div className="na-lain">
        <a href="#/aktivasi">
          <Icon name="lock" size={18} />
          <span>
            <b>Baru pertama kali?</b>
            <small>Masukkan kode dari puskesmas</small>
          </span>
          <Icon name="arrow" size={16} />
        </a>
        <a href="/#/masuk">
          <Icon name="eye" size={18} />
          <span>
            <b>Cuma mau lihat-lihat?</b>
            <small>Buka demo, tanpa akun dan datanya contoh</small>
          </span>
          <Icon name="arrow" size={16} />
        </a>
      </div>
    </Halaman>
  )
}

const PERAN = { petugas_tb: 'Petugas TB', dokter: 'Dokter', kader: 'Kader', pasien: 'Pasien', pmo: 'Pendamping minum obat (PMO)' }
const POIN = (puskesmas) => [
  ['eye', `Video hanya bisa ditonton petugas TB ${puskesmas}.`],
  ['lock', 'Video dihapus begitu petugas selesai mengecek, paling lama 7 hari.'],
  ['people', 'Tidak bisa merekam hari itu? Pendamping (PMO) bisa mengonfirmasi.'],
]

/** Aktivasi akun dengan kode dari petugas: cek kode, persetujuan video (pasien), lalu membuat PIN atau kata sandi. */
export function Aktivasi({ kodeAwal = '', onMasuk }) {
  const [kode, setKode] = useState(kodeAwal)
  const [a, setA] = useState(null) // jawaban aktivasi/cek
  const [setuju, setSetuju] = useState(false)
  const [langkah, setLangkah] = useState('kode') // kode | setuju | sandi
  const [isi, setIsi] = useState({ nama: '', hp: '', sandi: '', ulang: '' })
  const [galat, setGalat] = useState({})
  const [sibuk, setSibuk] = useState(false)

  const periksa = useCallback(async (k) => {
    setSibuk(true)
    setGalat({})
    try {
      const r = await panggil('aktivasi/cek', { kode: k })
      setA(r)
      setLangkah(r.perluSetuju ? 'setuju' : 'sandi')
    } catch (e) {
      setGalat({ kode: e.message })
    }
    setSibuk(false)
  }, [])
  useEffect(() => {
    if (!kodeAwal) return
    // kodenya tidak ditinggal di riwayat browser
    history.replaceState(null, '', '#/aktivasi')
    periksa(kodeAwal)
  }, [kodeAwal, periksa])

  const pin = a && a.kelompok !== 'staf'
  const nama = pin ? 'PIN' : 'kata sandi'
  const ubah = (k) => (v) => {
    setIsi((x) => ({ ...x, [k]: v }))
    setGalat({})
  }
  const simpan = async (e) => {
    e.preventDefault()
    if (isi.sandi !== isi.ulang) return setGalat({ ulang: `Belum sama dengan ${nama} di atas.` })
    setSibuk(true)
    try {
      await panggil('aktivasi', { kode, sandi: isi.sandi, setuju, ...(a.perluHp && { nama: isi.nama, hp: isi.hp }) })
      try {
        localStorage.setItem('ttb-kelompok', a.kelompok)
      } catch {
        /* tidak diingat */
      }
      await onMasuk()
    } catch (err) {
      setGalat(err.galat ?? { umum: err.message })
      setSibuk(false)
    }
  }

  const orang = a?.peran === 'pasien' ? { name: a.nama, age: a.umur, sex: a.kelamin } : null
  return (
    <Halaman>
      {langkah === 'kode' && (
        <form
          className="lg-form"
          onSubmit={(e) => {
            e.preventDefault()
            periksa(kode)
          }}
        >
          <h1>Masukkan kode</h1>
          <p className="lg-sub">10 huruf dan angka dari petugas puskesmas, berlaku 7 hari dan hanya sekali pakai.</p>
          <Kolom label="Kode" galat={galat.kode}>
            <input className="na-kode" value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} placeholder="XXXXX-XXXXX" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={14} />
          </Kolom>
          <button className="btn lg-submit" disabled={sibuk || kode.replace(/[^A-Z0-9]/gi, '').length < 10}>
            {sibuk ? 'Memeriksa…' : 'Lanjut'}
          </button>
          <a className="na-tautan" href="#/">
            Sudah punya akun? Masuk
          </a>
        </form>
      )}

      {langkah === 'setuju' && (
        <div className="lg-form">
          <h1>Sebelum mulai, {panggilPasien(orang)}</h1>
          <p className="lg-sub">Setiap hari {anda(orang)} merekam video sekitar 15 detik saat minum obat. Ini yang terjadi dengan videonya:</p>
          <ul className="ph-consent na-poin">
            {POIN(a.puskesmas).map(([icon, t]) => (
              <li key={icon}>
                <span>
                  <Icon name={icon} size={18} />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <label className="fm-check">
            <input type="checkbox" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
            <span className="fm-box">
              <Icon name="check" size={13} stroke={3} />
            </span>
            Saya mengerti dan setuju merekam video minum obat.
          </label>
          <button className="btn lg-submit" disabled={!setuju} onClick={() => setLangkah('sandi')}>
            Lanjut
          </button>
          <p className="lg-note">Persetujuan bisa dicabut kapan saja lewat petugas. Belum setuju? Bicarakan dulu dengan petugas, dosis tetap bisa dikonfirmasi pendamping.</p>
        </div>
      )}

      {langkah === 'sandi' && (
        <form className="lg-form" onSubmit={simpan} noValidate>
          <h1>{a.perluHp ? 'Akun petugas pertama' : `Halo, ${orang ? panggilPasien(orang) : a.nama}`}</h1>
          <p className="lg-sub">
            {PERAN[a.peran]}
            {a.perluHp ? '' : ` di ${a.puskesmas}`}. Buat {nama} untuk masuk berikutnya.
          </p>
          {a.perluHp && (
            <>
              <Kolom label="Nama lengkap" galat={galat.nama}>
                <input value={isi.nama} onChange={(e) => ubah('nama')(e.target.value)} autoComplete="name" placeholder="Ns. Rina Kartika" />
              </Kolom>
              <Kolom label="Nomor HP" galat={galat.hp} hint="Dipakai untuk masuk">
                <input type="tel" inputMode="tel" autoComplete="username" value={isi.hp} onChange={(e) => ubah('hp')(e.target.value)} />
              </Kolom>
            </>
          )}
          <IsianSandi baru label={pin ? 'PIN baru' : 'Kata sandi baru'} pin={pin} nilai={isi.sandi} onUbah={ubah('sandi')} galat={galat.sandi} hint={pin ? '6 angka. Jangan pakai tanggal lahir atau 123456' : 'Minimal 8 karakter'} />
          <IsianSandi baru label={`Ulangi ${nama}`} pin={pin} nilai={isi.ulang} onUbah={ubah('ulang')} galat={galat.ulang} />
          {galat.umum && (
            <p className="fm-error" role="alert">
              {galat.umum}
            </p>
          )}
          <button className="btn lg-submit" disabled={sibuk || !isi.sandi || !isi.ulang}>
            {sibuk ? 'Menyimpan…' : 'Simpan dan masuk'}
          </button>
        </form>
      )}
    </Halaman>
  )
}
