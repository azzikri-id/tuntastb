import { useEffect, useRef } from 'react'
import Icon from '../components/Icon'

/**
 * Kerangka dialog dasbor: pilihan bernomor (tekan 1–n) dan Enter untuk menyimpan.
 * options: [{ code, icon, label, sub, kunci }]. kunci = alasan pilihan ini belum boleh dipilih.
 */
export default function Dialog({ kicker, judul, pengantar, options, pick, onPick, onClose, onSimpan, sibuk, simpanLabel = 'Simpan', children }) {
  const dialog = useRef(null)
  const boleh = pick != null && !options[pick]?.kunci && !sibuk
  const simpan = () => boleh && onSimpan()

  useEffect(() => dialog.current?.focus(), [])
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.target.tagName === 'TEXTAREA') return
      const n = Number(e.key) - 1
      if (options[n] && !options[n].kunci) onPick(n)
      if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
        e.preventDefault()
        simpan()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="st-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-judul" tabIndex={-1} ref={dialog}>
        <header className="st-dialog__head">
          <div>
            <p className="st-dialog__kicker">{kicker}</p>
            <h2 id="dialog-judul">{judul}</h2>
          </div>
          <button className="st-x" onClick={onClose} aria-label="Tutup">
            <Icon name="x" size={18} />
          </button>
        </header>
        <p className="st-dialog__why">{pengantar}</p>
        <div className="st-options" role="radiogroup" aria-label={kicker}>
          {options.map((o, i) => (
            <button
              key={o.code}
              role="radio"
              aria-checked={pick === i}
              className={`st-option ${pick === i ? 'is-on' : ''}`}
              onClick={() => {
                onPick(i)
                dialog.current?.focus()
              }}
              disabled={Boolean(o.kunci)}
            >
              <span className="st-option__icon">
                <Icon name={o.kunci ? 'lock' : o.icon} size={18} />
              </span>
              <span>
                <b>{o.label}</b>
                <small>{o.kunci || o.sub}</small>
              </span>
              <kbd className="kbd">{i + 1}</kbd>
            </button>
          ))}
        </div>
        {children}
        <footer className="st-dialog__foot">
          <button className="btn btn--ghost btn--sm" onClick={onClose}>
            Batal <kbd className="kbd">Esc</kbd>
          </button>
          <button className="btn btn--sm" onClick={simpan} disabled={!boleh}>
            {sibuk ? 'Menyimpan…' : simpanLabel} <kbd className="kbd kbd--dark">Enter</kbd>
          </button>
        </footer>
      </div>
    </div>
  )
}
