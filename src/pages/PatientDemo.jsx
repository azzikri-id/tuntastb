import { useState } from 'react'
import Logo from '../components/Logo'
import Icon from '../components/Icon'
import PhoneFrame from '../components/PhoneFrame'
import PatientHome from '../screens/PatientHome'
import RecordScreen from '../screens/RecordScreen'
import Milestone from '../screens/Milestone'
import { useFitScale } from '../hooks/useFitScale'

const SCREENS = [
  {
    id: 'home',
    title: 'Beranda',
    text: 'Hari ke berapa, strip 7 hari terakhir, dan satu tugas utama hari ini. Tidak ada menu yang perlu dicari.',
  },
  {
    id: 'rec',
    title: 'Rekam minum obat',
    text: 'Panduan oval wajah, pra-cek otomatis, dan antrean luring saat sinyal lemah. Waktu di demo ini dipercepat.',
  },
  {
    id: 'ms',
    title: 'Pencapaian fase',
    text: 'Hari ke-56 dirayakan. Pasien bisa meneruskan kabar baik ke keluarga dengan satu ketukan.',
  },
]

export default function PatientDemo() {
  const [screen, setScreen] = useState('home')
  const [today, setToday] = useState('t')
  const [runId, setRunId] = useState(0)
  // HP diperkecil kalau layar laptop tidak cukup tinggi
  const scale = useFitScale(1, 100, 0.6)

  const open = (id) => {
    setScreen(id)
    setRunId((x) => x + 1)
  }

  return (
    <div className="pd">
      <header className="pd-bar">
        <a href="#/" className="pd-bar__back">
          <Icon name="back" size={16} />
          <Logo size={22} />
        </a>
        <a className="btn btn--sm btn--ghost" href="#/petugas">
          Dasbor petugas <Icon name="arrow" size={16} className="arrow" />
        </a>
      </header>

      <main className="pd-main">
        <section className="pd-copy">
          <p className="lp-kicker">Aplikasi pasien · Android</p>
          <h1>Yang dilihat Bu Sari setiap pagi.</h1>
          <p className="pd-lead">
            Dirancang untuk HP Android layar kecil, huruf besar yang mudah dibaca, dan satu tombol utama. Ilustrasi hanya muncul di
            momen yang penting secara emosional.
          </p>
          <ol className="pd-list">
            {SCREENS.map((s, i) => (
              <li key={s.id}>
                <button className={screen === s.id ? 'is-on' : ''} onClick={() => open(s.id)} aria-pressed={screen === s.id}>
                  <span className="pd-list__n">0{i + 1}</span>
                  <span>
                    <b>{s.title}</b>
                    <small>{s.text}</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {screen === 'home' && today === 't' && (
            <p className="pd-tip">
              <Icon name="video" size={16} /> Coba tekan <b>Rekam saat minum obat</b> di layar HP.
            </p>
          )}
          {today === 'v' && (
            <button className="pd-reset" onClick={() => setToday('t')}>
              Ulangi demo dari awal
            </button>
          )}
        </section>

        <div className="pd-phone">
          <PhoneFrame dark={screen === 'rec'} scale={scale}>
            <div className="pd-screen" key={`${screen}-${runId}`}>
              {screen === 'home' && <PatientHome today={today} onRecord={() => open('rec')} interactive />}
              {screen === 'rec' && (
                <RecordScreen
                  interactive
                  onClose={() => open('home')}
                  onSent={() => {
                    setToday('v')
                    open('home')
                  }}
                />
              )}
              {screen === 'ms' && <Milestone interactive />}
            </div>
          </PhoneFrame>
        </div>
      </main>
    </div>
  )
}
