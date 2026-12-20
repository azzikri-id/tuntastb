import Icon from '../components/Icon'
import { LogoMark } from '../components/Logo'
import { ORANG } from '../data/orang'

export const NAV_PASIEN = [
  ['home', 'home', 'Beranda'],
  ['riwayat', 'history', 'Riwayat'],
  ['keluhan', 'note', 'Keluhan'],
  ['akun', 'user', 'Akun'],
]
export const NAV_PMO = [
  ['pmo-home', 'home', 'Beranda'],
  ['pmo-riwayat', 'history', 'Riwayat'],
  ['pmo-panduan', 'book', 'Panduan'],
  ['pmo-akun', 'user', 'Akun'],
]
export const NAV_KADER = [
  ['kd-tasks', 'calendar', 'Tugas'],
  ['kd-contacts', 'people', 'Kontak'],
  ['kd-riwayat', 'history', 'Riwayat'],
  ['kd-akun', 'user', 'Akun'],
]

/**
 * Navigasi bawah aplikasi HP. Di halaman depan (interactive = false) hanya gambar.
 * Di sistem asli, layar selebar laptop memindahkannya ke atas beserta nama puskesmas (src/styles/lebar.css).
 */
export default function PhoneNav({ items, active, onNav, interactive = false }) {
  return (
    <nav className="ph-nav" aria-label="Navigasi aplikasi">
      {ORANG.nyata && (
        <div className="ph-nav__merek">
          <LogoMark size={24} />
          {ORANG.puskesmas.nama}
        </div>
      )}
      {items.map(([id, icon, label]) => {
        const on = id === active
        const isi = (
          <>
            <Icon name={icon} size={20} />
            {label}
          </>
        )
        return !interactive || on ? (
          <span key={id} className={on ? 'is-active' : ''} aria-current={on ? 'page' : undefined}>
            {isi}
          </span>
        ) : (
          <button key={id} onClick={() => onNav?.(id)}>
            {isi}
          </button>
        )
      })}
    </nav>
  )
}

/** Kelompok isi layar. Di HP tidak berpengaruh apa-apa; di layar lebar tiap kelompok menjadi satu kolom (src/styles/lebar.css). */
export function Kolom({ children }) {
  return <div className="ph-kolom">{children}</div>
}

/** Kerangka layar dengan navigasi bawah. */
export function Layar({ kelas = '', nav, active, onNav, interactive, children }) {
  return (
    <div className="ph-screen-wrap">
      <div className={`ph-screen ${kelas}`}>{children}</div>
      <PhoneNav items={nav} active={active} onNav={onNav} interactive={interactive} />
    </div>
  )
}

/** Lonceng di pojok kanan atas, dengan titik kalau ada kabar yang belum dibaca. */
export function Lonceng({ ada, onClick, interactive }) {
  if (!interactive)
    return (
      <span className="ph-iconbtn" aria-hidden="true">
        <Icon name="bell" size={20} />
      </span>
    )
  return (
    <button className={`ph-iconbtn ${ada ? 'is-ada' : ''}`} onClick={onClick} aria-label={ada ? 'Kabar, ada yang baru' : 'Kabar'}>
      <Icon name="bell" size={20} />
    </button>
  )
}
