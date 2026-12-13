import { useEffect, useState } from 'react'
import Icon from '../components/Icon'
import Blister from '../components/Blister'
import CameraScene from '../screens/CameraScene'
import { aiCheck, TIER_LABEL } from '../data/patients'

const pct = (v) => `${Math.round(v * 100)}%`

export default function VideoReview({ patients, ids, start, onClose, onDecision }) {
  const [idx, setIdx] = useState(start)
  const [decisions, setDecisions] = useState({}) // id -> 'ok' | 'redo'
  const [progress, setProgress] = useState(0)
  const done = idx >= ids.length
  const p = done ? null : patients.find((x) => x.id === ids[idx])
  const ai = p ? (p.video ?? aiCheck(p)) : null

  // "putar" video: penanda waktu berjalan sekali per pasien
  useEffect(() => {
    if (done) return
    setProgress(0)
    const t0 = performance.now()
    let raf
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 3200)
      setProgress(k)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [idx, done])

  const nextOpen = (from, dec) => {
    let n = from + 1
    while (n < ids.length && dec[ids[n]]) n++
    if (n >= ids.length) {
      n = ids.findIndex((id) => !dec[id])
      if (n === -1) n = ids.length
    }
    return n
  }

  const decide = (ok) => {
    if (!p) return
    const dec = { ...decisions, [p.id]: ok ? 'ok' : 'redo' }
    setDecisions(dec)
    onDecision(p.id, ok)
    setIdx(nextOpen(idx, dec))
  }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') return onClose()
      if (done) return
      const k = e.key.toLowerCase()
      if (k === 'enter' || k === 'y') {
        e.preventDefault()
        decide(true)
      } else if (k === 'r') decide(false)
      else if (k === 'arrowright' || k === 's') setIdx((i) => nextOpen(i, decisions))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const accepted = Object.values(decisions).filter((d) => d === 'ok').length
  const redo = Object.values(decisions).filter((d) => d === 'redo').length

  return (
    <div className="vr" role="dialog" aria-modal="true" aria-label="Verifikasi video minum obat">
      <header className="vr-top">
        <div>
          <p className="vr-kicker">Verifikasi video · Senin pagi</p>
          <p className="vr-progress">
            {Object.keys(decisions).length} dari {ids.length} selesai
            <span>
              {accepted} diterima · {redo} diminta ulang
            </span>
          </p>
        </div>
        <button className="vr-close" onClick={onClose}>
          Selesai <kbd className="kbd">Esc</kbd>
        </button>
      </header>

      {done ? (
        <div className="vr-done">
          <svg viewBox="0 0 52 52" width="84" height="84" aria-hidden="true">
            <circle cx="26" cy="26" r="24" fill="#E8A33D" />
            <path d="M15 27l7.5 7.5L37 19" fill="none" stroke="#14201B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
          </svg>
          <h2>Semua video pagi ini sudah dicek.</h2>
          <p>
            {accepted} dosis tercatat di strip pasien dan akan terkirim ke SITB. {redo ? `${redo} pasien diminta merekam ulang.` : ''}
          </p>
          <button className="btn btn--kunyit" onClick={onClose}>
            Kembali ke daftar <Icon name="arrow" size={18} className="arrow" />
          </button>
        </div>
      ) : (
        <div className="vr-main" key={p.id}>
          <div className="vr-player">
            <CameraScene detected={progress > 0.45} />
            <span className="vr-player__meta">
              Direkam {ai.recordedAt} · {ai.duration} detik
            </span>
            {progress > 0.45 && !ai.flagged && (
              <span className="ph-rec__ai">
                <Icon name="check" size={14} stroke={3} /> Wajah &amp; obat terdeteksi
              </span>
            )}
            {ai.flagged && progress > 0.45 && (
              <span className="ph-rec__ai vr-warnchip">Tablet kurang jelas</span>
            )}
            <div className="vr-scrub">
              <Icon name="play" size={14} />
              <span className="vr-scrub__bar">
                <span style={{ width: `${progress * 100}%` }} />
              </span>
              <span className="vr-scrub__t">
                00:{String(Math.round(progress * ai.duration)).padStart(2, '0')} / 00:{ai.duration}
              </span>
            </div>
          </div>

          <aside className="vr-side">
            <div className="vr-who">
              <span className={`pill tier-${p.tier}`}>
                <span className="tier-dot" /> {TIER_LABEL[p.tier]} · {p.score}
              </span>
              <h2>{p.name}</h2>
              <p>
                Hari ke-{p.day} · Fase {p.phase} · {p.id}
              </p>
              <Blister strip={p.strip.slice(-14)} size="sm" cols={14} tone="dark" />
            </div>

            <div className="vr-ai">
              <p className="vr-ai__title">Pra-cek otomatis</p>
              {ai.checks.map((c) => (
                <div key={c.label} className={`vr-check ${c.value < 0.7 ? 'is-low' : ''}`}>
                  <span>{c.label}</span>
                  <b>{pct(c.value)}</b>
                  <span className="vr-check__bar">
                    <span style={{ width: pct(c.value) }} />
                  </span>
                </div>
              ))}
              {ai.flagged ? (
                <p className="vr-ai__note vr-ai__note--warn">
                  Tablet tidak terlihat jelas. Tonton sampai selesai sebelum menerima, atau minta pasien merekam ulang.
                </p>
              ) : (
                <p className="vr-ai__note">Semua pemeriksaan di atas ambang. Keputusan akhir tetap di tangan petugas.</p>
              )}
            </div>

            <div className="vr-buttons">
              <button className="btn btn--kunyit" onClick={() => decide(true)}>
                <Icon name="check" size={18} stroke={2.6} /> Terima dosis <kbd className="kbd">Enter</kbd>
              </button>
              <button className="btn btn--ghost vr-ghost" onClick={() => decide(false)}>
                Minta rekam ulang <kbd className="kbd">R</kbd>
              </button>
              <button className="vr-skip" onClick={() => setIdx((i) => nextOpen(i, decisions))}>
                Lewati dulu <kbd className="kbd">→</kbd>
              </button>
            </div>
          </aside>
        </div>
      )}

      <footer className="vr-queue" aria-label="Antrean video">
        {ids.map((id, i) => {
          const q = patients.find((x) => x.id === id)
          const d = decisions[id]
          return (
            <button key={id} className={`vr-q ${i === idx ? 'is-now' : ''} ${d ? `is-${d}` : ''}`} onClick={() => setIdx(i)}>
              <span className="vr-q__dot">{d === 'ok' ? '✓' : d === 'redo' ? '↺' : ''}</span>
              {q.name.split(' ')[0]}
            </button>
          )
        })}
      </footer>
    </div>
  )
}
