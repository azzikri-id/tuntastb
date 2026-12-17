import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { aturOrang } from '../data/orang'
import { pakaiKlien } from '../data/api'
import { kosongkan } from './antrean'
import { klien, lupakanSemua, sayaTersimpan, simpanSaya } from './klien'
import { matikanNotif, segarkanNotif } from './notif'
import { panggil } from './panggil'
import Masuk, { Aktivasi } from './Masuk'

// dasbor dan aplikasi HP dipisah, supaya HP pasien tidak ikut mengunduh dasbor petugas
const Dasbor = lazy(() => import('./Dasbor'))
const HpNyata = lazy(() => import('./HpNyata'))

pakaiKlien(klien)

const RUTE = {
  petugas_tb: { '/petugas': 'today', '/kohort': 'kohort', '/daftar': 'daftar', '/tim': 'tim', '/akun': 'akun' },
  dokter: { '/dokter': 'dokter', '/akun': 'akun' },
}
const JUDUL = { '/petugas': 'Hari ini', '/kohort': 'Kohort', '/daftar': 'Daftarkan pasien', '/tim': 'Tim', '/akun': 'Akun', '/dokter': 'Rujukan' }

function parse() {
  const [path, qs = ''] = (window.location.hash.replace(/^#/, '') || '/').split('?')
  return { path, query: Object.fromEntries(new URLSearchParams(qs)) }
}

/** Sistem asli di /app: satu pintu masuk, lalu tiap orang hanya mendapat bagiannya. */
export default function AppNyata() {
  const [rute, setRute] = useState(parse)
  const [data, setData] = useState(null) // jawaban GET saya
  const [status, setStatus] = useState('memuat') // memuat | luar | dalam | gagal
  const [pesan, setPesan] = useState('')

  useEffect(() => {
    const on = () => setRute(parse())
    const dariSw = (e) => typeof e.data?.ke === 'string' && (window.location.hash = e.data.ke || '/')
    window.addEventListener('hashchange', on)
    navigator.serviceWorker?.addEventListener('message', dariSw)
    return () => {
      window.removeEventListener('hashchange', on)
      navigator.serviceWorker?.removeEventListener('message', dariSw)
    }
  }, [])

  const muat = useCallback(async () => {
    let d
    try {
      d = await panggil('saya')
      await kosongkan(d.saya.id) // catatan orang lain yang pernah memakai HP ini tidak ikut terkirim
    } catch (e) {
      if (e.status === 401) {
        setData(null)
        return setStatus('luar')
      }
      // tanpa sinyal: HP pasien, PMO, dan kader tetap bisa dibuka dengan data terakhir
      d = sayaTersimpan()
      if (!d) {
        setPesan(e.message)
        return setStatus('gagal')
      }
    }
    const { saya, puskesmas, petugas, dokter, kader } = d
    aturOrang({ saya, puskesmas, petugas, dokter, kader })
    if (['pasien', 'pmo', 'kader'].includes(saya.peran)) simpanSaya(d)
    setData(d)
    setStatus('dalam')
  }, [])

  useEffect(() => {
    muat()
    // sesi habis atau aksesnya dicabut petugas, di halaman mana pun
    const habis = () => {
      lupakanSemua({ antrean: false })
      setStatus((s) => {
        if (s === 'dalam') setPesan('Sesimu sudah berakhir. Masuk lagi, ya.')
        return s === 'dalam' ? 'luar' : s
      })
      setData(null)
    }
    window.addEventListener('ttb-keluar', habis)
    return () => window.removeEventListener('ttb-keluar', habis)
  }, [muat])

  const sesudahMasuk = async () => {
    setPesan('')
    await lupakanSemua({ antrean: false }) // data akun sebelumnya di HP yang sama
    await muat()
    segarkanNotif().catch(() => {})
    window.location.replace('#/')
  }
  const keluar = async () => {
    await matikanNotif().catch(() => {})
    await panggil('keluar', {}).catch(() => {})
    await lupakanSemua()
    setData(null)
    setPesan('')
    setStatus('luar')
    window.location.replace('#/')
  }

  const peran = data?.saya.peran
  const daftar = RUTE[peran]
  const path = daftar ? (daftar[rute.path] ? rute.path : Object.keys(daftar)[0]) : null
  useEffect(() => {
    document.title = status === 'dalam' && path ? `${JUDUL[path]} · TuntasTB` : 'TuntasTB'
  }, [status, path])
  useEffect(() => {
    if (path) window.scrollTo(0, 0)
  }, [path])

  if (rute.path === '/aktivasi') return <Aktivasi key={rute.query.k ?? ''} kodeAwal={rute.query.k} onMasuk={sesudahMasuk} />
  if (status === 'memuat') return <Tunggu />
  if (status === 'gagal')
    return (
      <Tunggu>
        <p>{pesan}</p>
        <button
          className="btn btn--sm"
          onClick={() => {
            setStatus('memuat')
            muat()
          }}
        >
          Coba lagi
        </button>
      </Tunggu>
    )
  if (status === 'luar') return <Masuk onMasuk={sesudahMasuk} pesan={pesan} />

  return (
    <Suspense fallback={<Tunggu />}>
      {daftar ? (
        <Dasbor key={data.saya.id} data={data} view={daftar[path]} query={rute.query} onUbah={muat} onKeluar={keluar} />
      ) : (
        <HpNyata key={data.saya.id} saya={data.saya} kunciPush={data.kunciPush} query={rute.query} onKeluar={keluar} />
      )}
    </Suspense>
  )
}

function Tunggu({ children }) {
  return (
    <div className="na-muat" role="status">
      <svg width="44" height="44" viewBox="0 0 28 28" aria-hidden="true">
        <circle cx="14" cy="14" r="14" fill="#E8A33D" />
        <rect x="7.5" y="10.5" width="13" height="7" rx="3.5" fill="#2F5D50" />
        <path d="M14 10.5h3a3.5 3.5 0 0 1 0 7h-3z" fill="#F5EFE4" />
      </svg>
      {children ?? <span className="sr-only">Memuat…</span>}
    </div>
  )
}
