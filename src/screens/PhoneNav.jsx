import Icon from '../components/Icon'

export const NAV_PASIEN = [
  ['home', 'home', 'Beranda'],
  ['riwayat', 'history', 'Riwayat'],
  ['keluhan', 'note', 'Keluhan'],
  [null, 'user', 'Akun'],
]
export const NAV_PMO = [
  ['pmo-home', 'home', 'Beranda'],
  [null, 'history', 'Riwayat'],
  [null, 'note', 'Panduan'],
  [null, 'user', 'Akun'],
]
export const NAV_KADER = [
  ['kd-tasks', 'calendar', 'Tugas'],
  ['kd-contacts', 'people', 'Kontak'],
  [null, 'history', 'Riwayat'],
  [null, 'user', 'Akun'],
]

/** Navigasi bawah aplikasi HP. Item tanpa id belum punya layar di prototipe, jadi tidak bisa diketuk. */
export default function PhoneNav({ items, active, onNav, interactive = false }) {
  return (
    <nav className="ph-nav" aria-label="Navigasi aplikasi">
      {items.map(([id, icon, label]) => {
        const on = id === active
        const body = (
          <>
            <Icon name={icon} size={20} />
            {label}
          </>
        )
        if (!interactive || !id || on)
          return (
            <span key={label} className={on ? 'is-active' : ''} aria-current={on ? 'page' : undefined}>
              {body}
            </span>
          )
        return (
          <button key={label} onClick={() => onNav?.(id)}>
            {body}
          </button>
        )
      })}
    </nav>
  )
}
