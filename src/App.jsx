import { useEffect, useState } from 'react'
import Landing from './pages/Landing'
import PatientDemo from './pages/PatientDemo'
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
      '/pasien': 'Aplikasi pasien · TuntasTB',
    }
    document.title = titles[route.path] ?? 'TuntasTB · Pendamping pengobatan TBC'
  }, [route.path])

  if (route.path === '/petugas' || route.path === '/kohort')
    return <StaffApp view={route.path === '/kohort' ? 'kohort' : 'today'} query={route.query} />
  if (route.path === '/pasien') return <PatientDemo />
  return <Landing />
}
