import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'

export default function FollowUp({ patient: p, onClose, onSave }) {
  const options = [
    { code: 'telepon', icon: 'phone', label: 'Telepon pasien', sub: p.phone },
    {
      code: p.pmo ? 'hubungi_pmo' : 'tunjuk_pmo',
      icon: 'people',
      label: p.pmo ? 'Hubungi PMO' : 'Tunjuk PMO baru',
      sub: p.pmo ? `${p.pmo.name} (${p.pmo.rel})` : 'Belum ada pendamping',
    },
    { code: 'kunjungan_rumah', icon: 'house', label: 'Jadwalkan kunjungan rumah', sub: `Kader ${p.desa}` },
    { code: 'rujuk_dokter', icon: 'user', label: 'Rujuk ke dokter', sub: 'dr. Hana · Poli TB' },
  ]
  const [pick, setPick] = useState(0)
  const [note, setNote] = useState('')
  const dialog = useRef(null)

  useEffect(() => {
    dialog.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.target.tagName === 'TEXTAREA') return
      if (['1', '2', '3', '4'].includes(e.key)) setPick(Number(e.key) - 1)
      if (e.key === 'Enter') {
        e.preventDefault()
        onSave(p.id, options[pick], note)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="st-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="fu-title" tabIndex={-1} ref={dialog}>
        <header className="st-dialog__head">
          <div>
            <p className="st-dialog__kicker">Catat tindak lanjut</p>
            <h2 id="fu-title">{p.name}</h2>
          </div>
          <button className="st-x" onClick={onClose} aria-label="Tutup">
            <Icon name="x" size={18} />
          </button>
        </header>
        <p className="st-dialog__why">
          Alasan utama: <b>{p.reasons[0].text}</b>
        </p>
        <div className="st-options" role="radiogroup" aria-label="Jenis tindakan">
          {options.map((o, i) => (
            <button
              key={o.label}
              role="radio"
              aria-checked={pick === i}
              className={`st-option ${pick === i ? 'is-on' : ''}`}
              onClick={() => setPick(i)}
            >
              <span className="st-option__icon">
                <Icon name={o.icon} size={18} />
              </span>
              <span>
                <b>{o.label}</b>
                <small>{o.sub}</small>
              </span>
              <kbd className="kbd">{i + 1}</kbd>
            </button>
          ))}
        </div>
        <label className="st-note">
          <span>Catatan (opsional)</span>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Mis. pasien sedang ke luar kota, minta PMO ingatkan setiap pagi"
          />
        </label>
        <footer className="st-dialog__foot">
          <button className="btn btn--ghost btn--sm" onClick={onClose}>
            Batal <kbd className="kbd">Esc</kbd>
          </button>
          <button className="btn btn--sm" onClick={() => onSave(p.id, options[pick], note)}>
            Simpan <kbd className="kbd kbd--dark">Enter</kbd>
          </button>
        </footer>
      </div>
    </div>
  )
}
