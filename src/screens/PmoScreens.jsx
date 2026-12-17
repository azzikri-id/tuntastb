import { useState } from 'react'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import { Layar, Lonceng, NAV_PMO } from './PhoneNav'
import { SARI, arahan } from './PatientHome'
import { STRIP_DAYS, TODAY, addDays, dayShort, fmtWithDay, jamLokal, waktuPeristiwa } from '../data/patients'
import { ALASAN_PMO, KEPUTUSAN_DOKTER, namaKeluhan } from '../data/peristiwa'
import { tabletKdt } from '../data/aturan'

const TANDA_BAHAYA = ['Kulit atau mata menguning', 'Ruam atau kulit melepuh', 'Penglihatan kabur']

/** Kartu dosis hari ini dari sisi PMO. */
function DosisIbu({ p, onConfirm, tab }) {
  const [diingatkan, setDiingatkan] = useState(false)
  const today = p.strip[STRIP_DAYS - 1]
  const a = arahan(p)
  const jam = p.dosisHp ? jamLokal(p.dosisHp.at) : null

  if (today === 't' && a?.tahan)
    return (
      <section className="ph-arah is-tunggu">
        <p className="ph-arah__t">{p.akhir ? 'Pengobatan Ibu sudah ditutup' : 'Ibu jangan minum obat dulu'}</p>
        <p>
          {p.akhir
            ? 'Tidak ada lagi dosis yang perlu dikonfirmasi.'
            : a.jenis === 'dokter'
            ? KEPUTUSAN_DOKTER[a.dokter.keputusan].pasien
            : `Ibu melapor ${namaKeluhan(p.keluhan.gejala).toLowerCase()}. Antar Ibu ke puskesmas hari ini dan bawa obatnya.`}
        </p>
      </section>
    )
  if (today !== 't')
    return (
      <section className="ph-card ph-dose ph-dose--ok">
        <div className="ph-dose__status">
          <Icon name="check" size={16} stroke={2.6} />{' '}
          {p.dosisHp?.tertunda ? 'Menunggu sinyal' : today === 'p' ? 'Dikonfirmasi olehmu' : today === 'o' ? 'Video Ibu diterima' : 'Ibu sudah mengirim video'}
          {jam && ` · ${jam}`}
        </div>
        <p className="ph-dose__title">Dosis Ibu hari ini tercatat</p>
        <p className="ph-dose__note">
          {today === 'p' ? 'Terima kasih sudah mendampingi. Besok, coba bantu Ibu merekam video sendiri.' : 'Kamu tidak perlu mengonfirmasi hari ini.'}
        </p>
      </section>
    )
  return (
    <section className="ph-card ph-dose">
      <div className="ph-dose__status">
        <span className="ph-dot" /> Ibu belum minum obat · jadwal {p.reminder?.jam ?? '07.00'}
      </div>
      <p className="ph-dose__title">
        Hari ke-{p.day} · {tabletKdt(p.weight) ?? 4} tablet KDT
      </p>
      <button className="ph-btn" onClick={onConfirm} tabIndex={tab}>
        <Icon name="eye" size={20} /> Saya melihat Ibu minum obat
      </button>
      <button className="ph-btn ph-btn--ghost" onClick={() => setDiingatkan(true)} disabled={diingatkan} tabIndex={tab}>
        <Icon name={diingatkan ? 'check' : 'bell'} size={18} /> {diingatkan ? 'Pengingat terkirim ke HP Ibu' : 'Ingatkan Ibu'}
      </button>
    </section>
  )
}

/** Beranda PMO: status dosis pasien yang didampingi hari ini. */
export function PmoHome({ p = SARI, adaKabar, onConfirm, onNav, interactive = false }) {
  const tab = interactive ? 0 : -1
  const week = p.strip.slice(-7)
  const labels = week.map((_, i) => dayShort(addDays(TODAY, i - 6)))

  return (
    <Layar kelas="ph-pmo-home" nav={NAV_PMO} active="pmo-home" onNav={onNav} interactive={interactive}>
        <header className="ph-top">
          <div>
            <p className="ph-hello">Halo, Dimas</p>
            <p className="ph-name">Mendampingi Ibu Sari</p>
          </div>
          <Lonceng ada={adaKabar} onClick={() => onNav?.('pmo-kabar')} interactive={interactive} />
        </header>

        <DosisIbu p={p} onConfirm={onConfirm} tab={tab} />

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
          {p.keluhan ? (
            <p>
              <b>{waktuPeristiwa(p.keluhan)}</b> · Ibu melapor {namaKeluhan(p.keluhan.gejala).toLowerCase()}.{' '}
              {p.keluhan.tingkat === 'berat' ? 'Ini perlu diperiksa hari itu juga.' : 'Ingatkan minum obat sesudah sarapan.'}
            </p>
          ) : (
            <p>Belum ada keluhan.</p>
          )}
        </section>

        <section className="ph-danger">
          <p className="ph-sec">Bawa Ibu ke puskesmas hari itu juga bila muncul</p>
          <ul>
            {TANDA_BAHAYA.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
    </Layar>
  )
}

/** PMO mengonfirmasi bahwa ia melihat langsung pasien menelan obat (tanpa video). */
export function PmoConfirm({ p = SARI, onDone, onCancel, interactive = false }) {
  const [lihat, setLihat] = useState(false)
  const [alasan, setAlasan] = useState(null)
  const [sibuk, setSibuk] = useState(false)
  const tab = interactive ? 0 : -1
  const kirim = async () => {
    setSibuk(true)
    await onDone?.({ cara: 'pmo', alasan })
    setSibuk(false)
  }

  return (
    <div className="ph-screen ph-se">
      <button className="ph-back" onClick={onCancel} tabIndex={tab}>
        <Icon name="back" size={18} /> Batal
      </button>
      <p className="ph-title">Konfirmasi dosis Ibu</p>
      <p className="ph-hello">{fmtWithDay(TODAY)} · {tabletKdt(p.weight) ?? 4} tablet KDT</p>

      <label className="ph-check ph-check--card">
        <input type="checkbox" checked={lihat} onChange={(e) => setLihat(e.target.checked)} tabIndex={tab} />
        <span className="ph-pick__box">
          <Icon name="check" size={14} stroke={3} />
        </span>
        Saya melihat langsung Ibu menelan semua tablet hari ini.
      </label>

      <p className="ph-sec">Kenapa tidak lewat video?</p>
      <div className="ph-chips" role="radiogroup" aria-label="Alasan">
        {ALASAN_PMO.map((a) => (
          <button key={a} role="radio" aria-checked={alasan === a} className={alasan === a ? 'is-on' : ''} onClick={() => setAlasan(a)} tabIndex={tab}>
            {a.replace('pasien', 'Ibu').replace('Pasien', 'Ibu')}
          </button>
        ))}
      </div>

      <div className="ph-info">
        <Icon name="note" size={16} />
        <p>Dosis lewat PMO tetap dihitung. Petugas melihat bedanya, dan akan menghubungi bila terlalu sering.</p>
      </div>

      <button className="ph-btn" disabled={!lihat || !alasan || sibuk} onClick={kirim} tabIndex={tab}>
        {sibuk ? 'Mengirim…' : 'Konfirmasi dosis'}
      </button>
    </div>
  )
}
