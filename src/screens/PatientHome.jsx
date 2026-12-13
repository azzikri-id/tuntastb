import Blister from '../components/Blister'
import Icon from '../components/Icon'
import PhoneNav, { NAV_PASIEN } from './PhoneNav'
import { PATIENTS, TODAY, addDays, dayShort, TOTAL_DAYS, INTENSIVE_DAYS } from '../data/patients'

export const SARI = PATIENTS.find((p) => p.name === 'Sari Wulandari')

function Sun() {
  return (
    <svg className="ph-sun" width="150" height="150" viewBox="0 0 150 150" aria-hidden="true">
      <g stroke="#F6DDB0" strokeWidth="5" strokeLinecap="round">
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2
          return (
            <line
              key={i}
              x1={75 + Math.cos(a) * 46}
              y1={75 + Math.sin(a) * 46}
              x2={75 + Math.cos(a) * 60}
              y2={75 + Math.sin(a) * 60}
            />
          )
        })}
      </g>
      <circle cx="75" cy="75" r="34" fill="#F6DDB0" />
    </svg>
  )
}

export function DoseCard({ today, onRecord, interactive }) {
  if (today === 'v')
    return (
      <div className="ph-card ph-dose ph-dose--sent">
        <div className="ph-dose__status">
          <span className="ph-dot ph-dot--wait" /> Video terkirim · 07.04
        </div>
        <p className="ph-dose__title">Menunggu dicek petugas</p>
        <p className="ph-dose__note">Kabar verifikasi biasanya datang sebelum jam 10.00. Terima kasih sudah minum obat hari ini.</p>
      </div>
    )
  if (today === 'o')
    return (
      <div className="ph-card ph-dose ph-dose--ok">
        <div className="ph-dose__status">
          <Icon name="check" size={16} stroke={2.6} /> Terverifikasi · Ns. Rina, 07.20
        </div>
        <p className="ph-dose__title">Dosis hari ini beres</p>
        <p className="ph-dose__note">Sampai jumpa besok pagi.</p>
      </div>
    )
  return (
    <div className="ph-card ph-dose">
      <div className="ph-dose__status">
        <span className="ph-dot" /> Belum diminum · jadwal 07.00
      </div>
      <p className="ph-dose__title">4 tablet KDT · sesudah sarapan</p>
      <button className="ph-btn" onClick={onRecord} tabIndex={interactive ? 0 : -1}>
        <Icon name="video" size={20} /> Rekam saat minum obat
      </button>
      <p className="ph-dose__note">Video 15 detik · tetap tersimpan walau tanpa sinyal</p>
    </div>
  )
}

export default function PatientHome({ today = 't', onRecord, onNav, interactive = false }) {
  const week = SARI.strip.slice(-7).map((c, i) => (i === 6 ? today : c))
  const done = week.slice(0, 6).filter((c) => c === 'o' || c === 'p').length
  const labels = week.map((_, i) => dayShort(addDays(TODAY, i - 6)))
  const pct = (SARI.day / TOTAL_DAYS) * 100

  return (
    <div className="ph-screen-wrap">
    <div className="ph-screen ph-home">
      <Sun />
      <header className="ph-top">
        <div>
          <p className="ph-hello">Selamat pagi,</p>
          <p className="ph-name">Bu Sari</p>
        </div>
        <span className="ph-iconbtn" aria-hidden="true">
          <Icon name="bell" size={20} />
        </span>
      </header>

      <section className="ph-hero">
        <p className="ph-day">
          Hari ke-<span>{SARI.day}</span>
        </p>
        <p className="ph-sub">dari {TOTAL_DAYS} hari pengobatan</p>
        <div className="ph-track" aria-hidden="true">
          <span className="ph-track__phase" style={{ width: `${(INTENSIVE_DAYS / TOTAL_DAYS) * 100}%` }} />
          <span className="ph-track__fill" style={{ width: `${pct}%` }} />
        </div>
        <span className="ph-chip">Fase intensif · {INTENSIVE_DAYS - SARI.day} hari lagi</span>
      </section>

      <section className="ph-strip">
        <div className="ph-strip__head">
          <span>7 hari terakhir</span>
          <span className="ph-strip__count">
            {done} dari 6 dosis terverifikasi
          </span>
        </div>
        <Blister strip={week} size="md" cols={7} tone="dark" />
        <div className="ph-strip__labels">
          {labels.map((l, i) => (
            <span key={i} className={i === 6 ? 'is-today' : ''}>
              {i === 6 ? 'Hari ini' : l}
            </span>
          ))}
        </div>
      </section>

      <DoseCard today={today} onRecord={onRecord} interactive={interactive} />

      <div className="ph-pair">
        <div className="ph-card ph-mini">
          <Icon name="pill" size={18} />
          <p className="ph-mini__k">Ambil obat</p>
          <p className="ph-mini__v">Sab, 19 Des</p>
          <p className="ph-mini__s">Puskesmas Sukamaju</p>
        </div>
        <div className="ph-card ph-mini">
          <Icon name="flask" size={18} />
          <p className="ph-mini__k">Cek dahak</p>
          <p className="ph-mini__v">Bulan ke-2</p>
          <p className="ph-mini__s">± 16 Jan 2027</p>
        </div>
      </div>

      <button className="ph-card ph-report" onClick={() => onNav?.('keluhan')} tabIndex={interactive ? 0 : -1}>
        <span className="ph-report__icon">
          <Icon name="note" size={18} />
        </span>
        <span>
          <b>Ada keluhan setelah minum obat?</b>
          <small>Laporkan, petugas akan membalas</small>
        </span>
        <Icon name="arrow" size={16} />
      </button>

      <div className="ph-pmo">
        <span className="ph-avatar">D</span>
        <div>
          <p className="ph-pmo__t">Didampingi Mas Dimas (PMO)</p>
          <p className="ph-pmo__s">Terakhir mendampingi: kemarin, 07.12</p>
        </div>
      </div>
    </div>

      <PhoneNav items={NAV_PASIEN} active="home" onNav={onNav} interactive={interactive} />
    </div>
  )
}
