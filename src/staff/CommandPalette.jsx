import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../components/Icon'
import Blister from '../components/Blister'
import { TIER_LABEL } from '../data/patients'
import { ORANG } from '../data/orang'

const COMMANDS = [
  {
    id: 'video',
    label: 'Verifikasi video berikutnya',
    icon: 'video',
    hint: 'V',
    run: ({ openVideo }) => openVideo(),
  },
  { id: 'today', label: 'Buka antrean Hari ini', icon: 'calendar', run: () => (window.location.hash = '/petugas') },
  { id: 'kohort', label: 'Buka Kohort (dinding strip)', icon: 'people', run: () => (window.location.hash = '/kohort') },
  {
    id: 'green',
    label: 'Tampilkan pasien sesuai jalur',
    icon: 'check',
    run: ({ setGreenOpen }) => {
      window.location.hash = '/petugas'
      setGreenOpen(true)
    },
  },
  { id: 'daftar', label: 'Daftarkan pasien baru', icon: 'plus', run: () => (window.location.hash = '/daftar') },
  { id: 'patient', label: 'Lihat aplikasi pasien', icon: 'user', run: () => (window.location.hash = '/pasien') },
  { id: 'kader', label: 'Lihat aplikasi kader', icon: 'house', run: () => (window.location.hash = '/kader') },
  { id: 'dokter', label: 'Lihat halaman dokter', icon: 'stetoskop', run: () => (window.location.hash = '/dokter') },
  { id: 'reset', label: 'Atur ulang demo saya', icon: 'sync', run: ({ resetDemo }) => resetDemo() },
  { id: 'home', label: 'Ke halaman depan TuntasTB', icon: 'home', run: () => (window.location.hash = '/') },
  { id: 'keluar', label: 'Keluar', icon: 'logout', run: () => (window.location.hash = '/masuk') },
]

// di sistem asli tidak ada demo untuk dibuka, dan petugas tidak membuka aplikasi orang lain
const PERINTAH_ASLI = [
  ...COMMANDS.filter((c) => ['video', 'today', 'kohort', 'green', 'daftar'].includes(c.id)),
  { id: 'tim', label: 'Tim dan profil puskesmas', icon: 'people', run: () => (window.location.hash = '/tim') },
  { id: 'akun', label: 'Akun saya, ganti kata sandi, keluar', icon: 'user', run: () => (window.location.hash = '/akun') },
]

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

export default function CommandPalette({ patients, onClose, onPick }) {
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const input = useRef(null)
  const list = useRef(null)

  const items = useMemo(() => {
    const t = norm(q.trim())
    const rank = (p) => {
      const n = norm(p.name)
      if (n.startsWith(t)) return 0
      if (n.split(' ').some((w) => w.startsWith(t))) return 1
      if (n.includes(t)) return 2
      return 3
    }
    const pts = (t
      ? patients
          .filter((p) => norm(`${p.name} ${p.id} ${p.desa}`).includes(t))
          .sort((a, b) => rank(a) - rank(b) || b.score - a.score)
      : patients.filter((p) => p.tier !== 'hijau' && !p.akhir).slice(0, 5)
    )
      .slice(0, 7)
      .map((p) => ({ type: 'patient', key: p.id, id: p.id, p }))
    const cmds = (ORANG.nyata ? PERINTAH_ASLI : COMMANDS).filter((c) => !t || norm(c.label).includes(t)).map((c) => ({ type: 'cmd', key: c.id, ...c }))
    return t ? [...pts, ...cmds] : [...cmds.slice(0, 3), ...pts, ...cmds.slice(3)]
  }, [q, patients])

  useEffect(() => {
    input.current?.focus()
  }, [])
  useEffect(() => setI(0), [q])
  useEffect(() => {
    list.current?.querySelector('.is-on')?.scrollIntoView({ block: 'nearest' })
  }, [i])

  const onKey = (e) => {
    if (e.key === 'Escape') onClose()
    else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setI((x) => Math.min(items.length - 1, x + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setI((x) => Math.max(0, x - 1))
    } else if (e.key === 'Enter' && items[i]) {
      e.preventDefault()
      onPick(items[i])
    }
  }

  let lastType = null
  return (
    <div className="st-modal st-modal--top" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="st-palette" role="dialog" aria-modal="true" aria-label="Cari pasien atau perintah">
        <div className="st-palette__input">
          <Icon name="search" size={18} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Ketik nama pasien, nomor TB, desa, atau perintah…"
            aria-controls="palette-list"
            aria-activedescendant={items[i] ? `opt-${items[i].key}` : undefined}
          />
          <kbd className="kbd">Esc</kbd>
        </div>
        <ul className="st-palette__list" id="palette-list" role="listbox" ref={list}>
          {items.length === 0 && <li className="st-palette__empty">Tidak ada yang cocok dengan “{q}”.</li>}
          {items.map((it, idx) => {
            const header =
              it.type !== lastType ? (
                <li key={`g-${it.key}`} className="st-palette__group" role="presentation">
                  {it.type === 'patient' ? (q ? 'Pasien' : 'Pasien yang perlu perhatian') : 'Perintah'}
                </li>
              ) : null
            lastType = it.type
            return [
              header,
              <li
                key={it.key}
                id={`opt-${it.key}`}
                role="option"
                aria-selected={idx === i}
                className={`st-palette__item ${idx === i ? 'is-on' : ''}`}
                onMouseMove={() => setI(idx)}
                onClick={() => onPick(it)}
              >
                {it.type === 'patient' ? (
                  <>
                    <span className={`st-palette__score tier-${it.p.tier}`}>{it.p.score}</span>
                    <span className="st-palette__text">
                      <b>{it.p.name}</b>
                      <small>
                        {it.p.id} · {it.p.desa} · {it.p.akhir ? 'Selesai' : TIER_LABEL[it.p.tier]}
                      </small>
                    </span>
                    <Blister strip={it.p.strip.slice(-14)} size="xs" cols={14} />
                  </>
                ) : (
                  <>
                    <span className="st-palette__icon">
                      <Icon name={it.icon} size={16} />
                    </span>
                    <span className="st-palette__text">
                      <b>{it.label}</b>
                    </span>
                    {it.hint && <kbd className="kbd">{it.hint}</kbd>}
                  </>
                )}
              </li>,
            ]
          })}
        </ul>
        <footer className="st-palette__foot">
          <span>
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd> pilih
          </span>
          <span>
            <kbd className="kbd">Enter</kbd> buka
          </span>
        </footer>
      </div>
    </div>
  )
}
