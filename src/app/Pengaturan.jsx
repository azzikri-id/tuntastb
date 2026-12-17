import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { Saklar } from '../screens/AccountScreens'
import { IsianSandi } from './Isian'
import { keadaanNotif, matikanNotif, nyalakanNotif } from './notif'
import { panggil } from './panggil'

const KET = {
  ditolak: 'Pemberitahuan diblokir di browser ini. Buka setelan situs di browser, lalu izinkan Notifikasi.',
  pasang: 'Di iPhone, pasang dulu aplikasinya: tekan tombol Bagikan di Safari, pilih “Tambah ke Layar Utama”, lalu buka dari sana.',
  'tidak-didukung': 'Browser ini belum bisa menerima pemberitahuan. Coba lewat Chrome.',
}

export function useNotif(kunciPush) {
  const [keadaan, setKeadaan] = useState('memeriksa')
  const [galat, setGalat] = useState('')
  useEffect(() => {
    if (!kunciPush) return setKeadaan('tidak-didukung')
    let batal = false
    keadaanNotif().then((k) => !batal && setKeadaan(k))
    return () => {
      batal = true
    }
  }, [kunciPush])
  const ubah = async (nyala) => {
    setGalat('')
    try {
      setKeadaan(nyala ? await nyalakanNotif(kunciPush) : await matikanNotif())
    } catch (e) {
      setGalat(e.message)
    }
  }
  return { keadaan, ubah, ket: galat || KET[keadaan] }
}

export function SaklarNotif({ kunciPush, children, tampilan = 'hp' }) {
  const { keadaan, ubah, ket } = useNotif(kunciPush)
  const bisa = keadaan === 'nyala' || keadaan === 'mati'
  return (
    <div className={`na-notif is-${tampilan}`}>
      {bisa && (
        <Saklar nyala={keadaan === 'nyala'} onUbah={ubah}>
          {children}
        </Saklar>
      )}
      {ket && <p className="ph-dose__note">{ket}</p>}
    </div>
  )
}

/** Ganti PIN (HP) atau kata sandi (dasbor). HP lain yang sedang masuk otomatis keluar. */
export function GantiSandi({ pin, onSelesai, onBatal }) {
  const [isi, setIsi] = useState({ lama: '', baru: '' })
  const [galat, setGalat] = useState({})
  const [sibuk, setSibuk] = useState(false)
  const nama = pin ? 'PIN' : 'Kata sandi'
  const ubah = (k) => (v) => {
    setIsi((x) => ({ ...x, [k]: v }))
    setGalat({})
  }
  const kirim = async (e) => {
    e.preventDefault()
    setSibuk(true)
    try {
      await panggil('sandi', isi)
      onSelesai(`${nama} sudah diganti. Perangkat lain otomatis keluar.`)
    } catch (err) {
      setGalat(err.galat ?? { umum: err.message })
      setSibuk(false)
    }
  }
  return (
    <form className="na-sandi" onSubmit={kirim} noValidate>
      <IsianSandi label={`${nama} sekarang`} pin={pin} nilai={isi.lama} onUbah={ubah('lama')} galat={galat.lama} />
      <IsianSandi baru label={`${nama} baru`} pin={pin} nilai={isi.baru} onUbah={ubah('baru')} galat={galat.baru} hint={pin ? '6 angka' : 'Minimal 8 karakter'} />
      {galat.umum && <p className="fm-error">{galat.umum}</p>}
      <div className="na-sandi__aksi">
        <button type="button" className="btn btn--sm btn--ghost" onClick={onBatal}>
          Batal
        </button>
        <button className="btn btn--sm" disabled={sibuk || !isi.lama || !isi.baru}>
          {sibuk ? 'Menyimpan…' : 'Simpan'}
        </button>
      </div>
    </form>
  )
}

/** Bagian tambahan di menu Akun aplikasi HP. */
export function PengaturanHp({ kunciPush, teksNotif, onPesan }) {
  const [ganti, setGanti] = useState(false)
  return (
    <>
      <SaklarNotif kunciPush={kunciPush}>{teksNotif}</SaklarNotif>
      {ganti ? (
        <div className="ph-card na-lembar">
          <GantiSandi
            pin
            onBatal={() => setGanti(false)}
            onSelesai={(t) => {
              setGanti(false)
              onPesan(t)
            }}
          />
        </div>
      ) : (
        <div className="ph-tautan na-ganti">
          <button onClick={() => setGanti(true)}>
            <Icon name="lock" size={18} /> Ganti PIN <Icon name="arrow" size={15} />
          </button>
        </div>
      )}
    </>
  )
}
