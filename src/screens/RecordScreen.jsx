import { useEffect, useState } from 'react'
import CameraScene from './CameraScene'
import Icon from '../components/Icon'

const STEPS = ['Siapkan obat & air', 'Rekam saat minum', 'Kirim ke puskesmas']
const LENGTH = 15

/**
 * Layar perekaman minum obat. Waktu dipercepat (15 detik video = ±3 detik demo).
 * autoplay: berputar sendiri tanpa interaksi (dipakai di landing page).
 * onKirim mengembalikan false kalau gagal, supaya videonya bisa dikirim ulang.
 */
export default function RecordScreen({ autoplay = false, active = true, luring = false, onClose, onKirim, onSent, interactive = false }) {
  const [phase, setPhase] = useState(autoplay ? 'rec' : 'ready')
  const [t, setT] = useState(0)
  const [sibuk, setSibuk] = useState(false)

  useEffect(() => {
    if (!active) return
    if (phase === 'rec') {
      if (t >= LENGTH) {
        setPhase('review')
        return
      }
      const id = setTimeout(() => setT((x) => x + 1), 190)
      return () => clearTimeout(id)
    }
    if (phase === 'review' && autoplay) {
      const id = setTimeout(() => setPhase('sent'), 1100)
      return () => clearTimeout(id)
    }
    if (phase === 'sent') {
      const id = setTimeout(() => {
        if (autoplay) {
          setT(0)
          setPhase('rec')
        } else onSent?.()
      }, 1900)
      return () => clearTimeout(id)
    }
  }, [phase, t, active, autoplay, onSent])

  const kirim = async () => {
    setSibuk(true)
    const ok = await onKirim?.()
    setSibuk(false)
    if (ok !== false) setPhase('sent')
  }

  const step = phase === 'ready' ? 1 : phase === 'rec' ? 1 : 2
  const detected = phase !== 'ready' && t >= 6
  const tab = interactive ? 0 : -1

  return (
    <div className="ph-screen ph-rec">
      <header className="ph-rec__top">
        <button className="ph-rec__close" onClick={onClose} aria-label="Tutup" tabIndex={tab}>
          <Icon name="x" size={18} stroke={2.2} />
        </button>
        <p>Rekam minum obat</p>
        <span style={{ width: 34 }} />
      </header>

      <div className="ph-rec__steps" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span key={s} className={i < step ? 'is-done' : i === step ? 'is-now' : ''} />
        ))}
      </div>
      <p className="ph-rec__stepname">
        Langkah {step + 1} dari 3 · {STEPS[step]}
      </p>

      <div className={`ph-rec__cam ${phase === 'sent' ? 'is-sent' : ''}`}>
        <CameraScene detected={detected} />
        {phase !== 'ready' && phase !== 'sent' && (
          <span className="ph-rec__badge">
            <span className={phase === 'rec' ? 'rec-dot' : 'rec-dot rec-dot--off'} />
            00:{String(Math.min(t, LENGTH)).padStart(2, '0')}
          </span>
        )}
        {detected && phase !== 'sent' && (
          <span className="ph-rec__ai">
            <Icon name="check" size={14} stroke={3} /> Wajah &amp; obat terdeteksi
          </span>
        )}
        {phase === 'rec' && (
          <span className="ph-rec__bar">
            <span style={{ width: `${(t / LENGTH) * 100}%` }} />
          </span>
        )}
        {phase === 'sent' && (
          <div className="ph-rec__sent">
            <svg viewBox="0 0 52 52" width="72" height="72">
              <circle cx="26" cy="26" r="24" fill="#E8A33D" />
              <path d="M15 27l7.5 7.5L37 19" fill="none" stroke="#14201B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
            </svg>
            <p>{luring ? 'Tersimpan di HP' : 'Terkirim'}</p>
            <span>{luring ? 'Dikirim sendiri saat ada sinyal' : 'Petugas akan mengecek videomu'}</span>
          </div>
        )}
      </div>

      <p className="ph-rec__hint">
        {phase === 'ready' && 'Pegang obat di depan wajah, lalu tekan tombol rekam.'}
        {phase === 'rec' && 'Minum obat dengan air, tetap menghadap kamera.'}
        {phase === 'review' && 'Rekaman 15 detik siap dikirim.'}
        {phase === 'sent' && 'Sampai jumpa besok pagi, Bu Sari.'}
      </p>

      <div className="ph-rec__controls">
        {phase === 'ready' && (
          <button className="rec-btn" onClick={() => setPhase('rec')} aria-label="Mulai rekam" tabIndex={tab}>
            <span />
          </button>
        )}
        {phase === 'rec' && (
          <button className="rec-btn rec-btn--on" aria-label="Sedang merekam" tabIndex={-1}>
            <span />
          </button>
        )}
        {phase === 'review' && (
          <div className="ph-rec__review">
            <button
              className="ph-ghost"
              tabIndex={tab}
              onClick={() => {
                setT(0)
                setPhase('ready')
              }}
            >
              Ulangi
            </button>
            <button className="ph-btn" tabIndex={tab} onClick={kirim} disabled={sibuk}>
              {sibuk ? 'Mengirim…' : 'Kirim video'}
            </button>
          </div>
        )}
      </div>
      <p className="ph-rec__offline">
        <Icon name="wifi" size={14} /> Sinyal lemah? Video disimpan dulu di HP.
      </p>
    </div>
  )
}
