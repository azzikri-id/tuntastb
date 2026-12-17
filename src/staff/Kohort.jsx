import { useMemo, useState } from 'react'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import { HASIL_AKHIR } from '../data/peristiwa'
import { ORANG } from '../data/orang'
import {
  STRIP_DAYS,
  TIER_LABEL,
  TODAY,
  TOTAL_DAYS,
  INTENSIVE_DAYS,
  addDays,
  adherence,
  fmtShort,
} from '../data/patients'

const TIERS = [
  ['semua', 'Semua'],
  ['merah', TIER_LABEL.merah],
  ['kuning', TIER_LABEL.kuning],
  ['hijau', TIER_LABEL.hijau],
]
const PHASES = [
  ['semua', 'Semua fase'],
  ['intensif', 'Intensif'],
  ['lanjutan', 'Lanjutan'],
]
const SORTS = {
  risk: ['Risiko tertinggi', (a, b) => b.score - a.score],
  adh: ['Kepatuhan terendah', (a, b) => adherence(a.strip) - adherence(b.strip)],
  day: ['Hari pengobatan', (a, b) => b.day - a.day],
  name: ['Nama (A–Z)', (a, b) => a.name.localeCompare(b.name)],
}

const LEGEND = [
  ['ok', 'Video terverifikasi'],
  ['pmo', 'Dikonfirmasi PMO'],
  ['wait', 'Menunggu verifikasi'],
  ['miss', 'Terlewat'],
  ['today', 'Hari ini, belum'],
  ['none', 'Belum mulai'],
]

/** Pasien aktif; yang pengobatannya sudah ditutup ada di saringan "Selesai". */
export default function Kohort({ sum }) {
  const [tier, setTier] = useState('semua')
  const [phase, setPhase] = useState('semua')
  const [sort, setSort] = useState('risk')

  const rows = useMemo(
    () =>
      (tier === 'semua' ? sum.aktif : sum.by[tier]).filter((p) => phase === 'semua' || p.phase === phase).sort(SORTS[sort][1]),
    [sum, tier, phase, sort],
  )
  const firstDay = addDays(TODAY, -(STRIP_DAYS - 1))
  const count = (t) => (t === 'semua' ? sum.aktif.length : sum.by[t].length)
  const tiers = sum.by.selesai.length ? [...TIERS, ['selesai', 'Selesai']] : TIERS

  return (
    <main className="st-page st-kohort">
      <header className="kh-head">
        <div>
          <p className="st-date">Kohort aktif · {ORANG.puskesmas.nama}</p>
          <h1 className="kh-title">
            {sum.aktif.length} pasien, {STRIP_DAYS} hari terakhir.
            <span> Kepatuhan rata-rata {sum.adherence}%.</span>
          </h1>
        </div>
        <div className="kh-side">
          <a className="btn btn--sm kh-add" href="#/daftar">
            <Icon name="plus" size={16} stroke={2.2} /> Daftarkan pasien
          </a>
          <ul className="kh-legend" aria-label="Keterangan">
            {(ORANG.nyata ? [...LEGEND, ['hold', 'Ditahan dokter']] : LEGEND).map(([k, label]) => (
              <li key={k}>
                <span className={`bub bub--${k}`} />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </header>

      <div className="kh-tools">
        <div className="kh-chips" role="group" aria-label="Saring risiko">
          {tiers.map(([k, label]) => (
            <button key={k} className={`kh-chip ${k !== 'semua' ? `tier-${k}` : ''} ${tier === k ? 'is-on' : ''}`} onClick={() => setTier(k)}>
              {k !== 'semua' && <span className="tier-dot" />}
              {label}
              <span className="kh-chip__n">{count(k)}</span>
            </button>
          ))}
        </div>
        <div className="kh-seg" role="group" aria-label="Saring fase">
          {PHASES.map(([k, label]) => (
            <button key={k} className={phase === k ? 'is-on' : ''} onClick={() => setPhase(k)}>
              {label}
            </button>
          ))}
        </div>
        <label className="kh-sort">
          Urutkan
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, [label]]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="kh-table" role="table" aria-label="Dinding strip pasien">
        <div className="kh-row kh-row--head" role="row">
          <span role="columnheader">Pasien</span>
          <span role="columnheader">Pengobatan</span>
          <span role="columnheader" className="kh-dates">
            {[0, 7, 14, 21].map((d) => (
              <span key={d}>{fmtShort(addDays(firstDay, d))}</span>
            ))}
            <span className="kh-dates__today">Hari ini</span>
          </span>
          <span role="columnheader" className="kh-num">
            Patuh
          </span>
          <span role="columnheader" className="kh-num">
            Skor
          </span>
        </div>
        {rows.map((p, i) => {
          const adh = adherence(p.strip)
          return (
            <a
              key={p.id}
              href={`#/petugas?p=${p.id}`}
              className={`kh-row tier-${p.akhir ? 'selesai' : p.tier}`}
              role="row"
              style={{ '--i': Math.min(i, 20) }}
            >
              <span role="cell" className="kh-who">
                <b>{p.name}</b>
                <small>
                  {p.id} · {p.desa}
                </small>
              </span>
              <span role="cell" className="kh-phase">
                <span>
                  {p.akhir ? HASIL_AKHIR[p.akhir.hasil].label : `Hari ${p.day}`} · <em>{p.phase}</em>
                </span>
                <span className="kh-phase__bar">
                  <span className="kh-phase__int" style={{ width: `${(INTENSIVE_DAYS / TOTAL_DAYS) * 100}%` }} />
                  <span className="kh-phase__fill" style={{ width: `${Math.min(100, (p.day / TOTAL_DAYS) * 100)}%` }} />
                </span>
              </span>
              <span role="cell">
                <Blister strip={p.strip} size="sm" cols={STRIP_DAYS} gapEvery={7} showDates />
              </span>
              <span role="cell" className={`kh-num ${adh < 85 ? 't-merah' : ''}`}>
                {adh}%
              </span>
              <span role="cell" className="kh-num">
                <span className="kh-score">{p.akhir ? '–' : p.score}</span>
              </span>
            </a>
          )
        })}
        {rows.length === 0 && <p className="kh-empty">{sum.aktif.length ? 'Tidak ada pasien dengan saringan ini.' : 'Belum ada pasien aktif.'}</p>}
      </div>
    </main>
  )
}
