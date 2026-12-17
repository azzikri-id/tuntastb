import { useEffect, useState } from 'react'
import Landing from './pages/Landing'
import MobileDemo from './pages/MobileDemo'
import Masuk from './pages/Masuk'
import StaffApp from './staff/StaffApp'

function parse(hash) {
  const raw = hash.replace(/^#/, '') || '/'
  const [path, qs = ''] = raw.split('?')
  return { path, query: Object.fromEntries(new URLSearchParams(qs)) }
}

export default function App() {
  const [route, setRoute] = useState(() => parse(window.location.hash))

  useEffect(() => {
    const on = () => {
      const next = parse(window.location.hash)
      setRoute((prev) => {
        if (prev.path !== next.path) window.scrollTo(0, 0)
        return next
      })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    const titles = {
      '/petugas': 'Hari ini · TuntasTB Petugas',
      '/kohort': 'Kohort · TuntasTB Petugas',
      '/daftar': 'Daftarkan pasien · TuntasTB Petugas',
      '/dokter': 'Rujukan · TuntasTB Dokter',
      '/pasien': 'Aplikasi pasien · TuntasTB',
      '/pmo': 'Aplikasi PMO · TuntasTB',
      '/kader': 'Aplikasi kader · TuntasTB',
      '/masuk': 'Coba demo · TuntasTB',
    }
    document.title = titles[route.path] ?? 'TuntasTB · Pendamping pengobatan TBC'
  }, [route.path])

  const staff = { '/petugas': 'today', '/kohort': 'kohort', '/daftar': 'daftar', '/dokter': 'dokter' }[route.path]
  if (staff) return <StaffApp view={staff} query={route.query} />
  const peran = { '/pasien': 'pasien', '/pmo': 'pmo', '/kader': 'kader' }[route.path]
  if (peran) return <MobileDemo key={peran} role={peran} />
  if (route.path === '/masuk') return <Masuk />
  return <Landing />
}
