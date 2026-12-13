import { useState } from 'react'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import PhoneNav, { NAV_PMO } from './PhoneNav'
import { SARI } from './PatientHome'
import { TODAY, addDays, dayShort, fmtWithDay } from '../data/patients'

const ALASAN = ['HP Ibu rusak', 'Tidak ada kuota', 'Ibu kesulitan merekam', 'Lainnya']
const TANDA_BAHAYA = ['Kulit atau mata menguning', 'Ruam atau kulit melepuh', 'Penglihatan kabur']

/** Beranda PMO: status dosis pasien yang didampingi hari ini. today: t (belum) | p (dikonfirmasi PMO). */
export function PmoHome({ today = 't', onConfirm, onNav, interactive = false }) {
  const [diingatkan, setDiingatkan] = useState(false)
  const tab = interactive ? 0 : -1
  const week = SARI.strip.slice(-7).map((c, i) => (i === 6 ? today : c))
  const labels = week.map((_, i) => dayShort(addDays(TODAY, i - 6)))

  return (
    <div className="ph-screen-wrap">
      <div className="ph-screen ph-pmo-home">
        <header className="ph-top">
          <div>
            <p className="ph-hello">Halo, Dimas</p>
            <p className="ph-name">Mendampingi Ibu Sari</p>
          </div>
          <span className="ph-iconbtn" aria-hidden="true">
            <Icon name="bell" size={20} />
          </span>
        </header>

        {today === 'p' ? (
          <section className="ph-card ph-dose ph-dose--ok">
            <div className="ph-dose__status">
              <Icon name="check" size={16} stroke={2.6} /> Dikonfirmasi olehmu · 07.10
            </div>
            <p className="ph-dose__title">Dosis Ibu hari ini tercatat</p>
            <p className="ph-dose__note">Terima kasih sudah mendampingi. Besok, coba bantu Ibu merekam video sendiri.</p>
          </section>
        ) : (
          <section className="ph-card ph-dose">
            <div className="ph-dose__status">
              <span className="ph-dot" /> Ibu belum minum obat · jadwal 07.00
            </div>
            <p className="ph-dose__title">Hari ke-{SARI.day} · 4 tablet KDT</p>
            <button className="ph-btn" onClick={onConfirm} tabIndex={tab}>
              <Icon name="eye" size={20} /> Saya melihat Ibu minum obat
            </button>
            <button className="ph-btn ph-btn--ghost" onClick={() => setDiingatkan(true)} disabled={diingatkan} tabIndex={tab}>
              {diingatkan ? (
                <>
                  <Icon name="check" size={18} /> Pengingat terkirim ke HP Ibu
                </>
              ) : (
                <>
                  <Icon name="bell" size={18} /> Ingatkan Ibu
                </>
              )}
            </button>
          </section>
        )}

        <section className="ph-card ph-pmo-week">
          <div className="ph-strip__head">
            <span>7 hari terakhir</span>
          </div>
          <Blister strip={week} size="md" cols={7} />
          <div className="ph-strip__labels">
            {labels.map((l, i) => (
              <span key={i} className={i === 6 ? 'is-today' : ''}>
                {i === 6 ? 'Hari ini' : l}
              </span>
            ))}
          </div>
        </section>

        <section className="ph-card ph-news">
          <p className="ph-sec">Kabar dari Ibu</p>
          <p>
            <b>Kemarin, 19.40</b> · Ibu melapor mual ringan. Ingatkan minum obat sesudah sarapan.
          </p>
        </section>

        <section className="ph-danger">
          <p className="ph-sec">Bawa Ibu ke puskesmas hari itu juga bila muncul</p>
          <ul>
            {TANDA_BAHAYA.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      </div>
      <PhoneNav items={NAV_PMO} active="pmo-home" onNav={onNav} interactive={interactive} />
    </div>
  )
}

/** PMO mengonfirmasi bahwa ia melihat langsung pasien menelan obat (tanpa video). */
export function PmoConfirm({ onDone, onCancel, interactive = false }) {
  const [lihat, setLihat] = useState(false)
  const [alasan, setAlasan] = useState(null)
  const tab = interactive ? 0 : -1

  return (
    <div className="ph-screen ph-se">
      <button className="ph-back" onClick={onCancel} tabIndex={tab}>
        <Icon name="back" size={18} /> Batal
      </button>
      <p className="ph-title">Konfirmasi dosis Ibu</p>
      <p className="ph-hello">{fmtWithDay(TODAY)} · 4 tablet KDT</p>

      <label className="ph-check ph-check--card">
        <input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} tabIndex={tab} />
        <span className="ph-pick__box">
          <Icon name="check" size={14} stroke={3} />
        </span>
        Saya melihat langsung Ibu menelan keempat tablet pagi ini.
      </label>

      <p className="ph-sec">Kenapa tidak lewat video?</p>
      <div className="ph-chips" role="radiogroup" aria-label="Alasan">
        {ALASAN.map((a) => (
          <button key={a} role="radio" aria-checked={alasan === a} className={alasan === a ? 'is-on' : ''} onClick={() => setAlasan(a)} tabIndex={tab}>
            {a}
          </button>
        ))}
      </div>

      <div className="ph-info">
        <Icon name="note" size={16} />
        <p>Dosis lewat PMO tetap dihitung. Petugas melihat bedanya, dan akan menghubungi bila terlalu sering.</p>
      </div>

      <button className="ph-btn" disabled={!lihat || !alasan} onClick={onDone} tabIndex={tab}>
        Konfirmasi dosis
      </button>
    </div>
  )
}
