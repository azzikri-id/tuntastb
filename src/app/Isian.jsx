import { useState } from 'react'
import Icon from '../components/Icon'

export function Kolom({ label, galat, hint, children, lebar }) {
  return (
    <label className={`fm-field ${galat ? 'is-bad' : ''} ${lebar ? 'fm-field--wide' : ''}`}>
      <span>{label}</span>
      {children}
      {galat ? (
        <small className="fm-error" role="alert">
          {galat}
        </small>
      ) : (
        hint && <small>{hint}</small>
      )}
    </label>
  )
}

/** pin: PIN 6 angka dengan papan angka; selain itu kata sandi biasa. baru: sedang membuat, bukan masuk. */
export function IsianSandi({ label, pin, nilai, onUbah, galat, hint, baru }) {
  const [lihat, setLihat] = useState(false)
  return (
    <Kolom label={label} galat={galat} hint={hint}>
      <span className={`fm-pass ${pin ? 'na-pin' : ''}`}>
        <input
          type={lihat ? 'text' : 'password'}
          value={nilai}
          onChange={(e) => onUbah(pin ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value)}
          inputMode={pin ? 'numeric' : undefined}
          maxLength={pin ? 6 : 100}
          autoComplete={baru ? 'new-password' : 'current-password'}
        />
        <button type="button" onClick={() => setLihat((x) => !x)} aria-label={lihat ? `Sembunyikan ${label}` : `Tampilkan ${label}`} aria-pressed={lihat}>
          <Icon name="eye" size={18} />
        </button>
      </span>
    </Kolom>
  )
}
