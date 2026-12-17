import { useState } from 'react'
import Icon from '../components/Icon'
import { Layar, NAV_PASIEN } from './PhoneNav'
import { KELUHAN, SEJAK, tingkatKeluhan } from '../data/peristiwa'
import { ORANG, inisialNama, koma, panggilPasien } from '../data/orang'
import { SARI } from './PatientHome'

/** Lapor efek samping. Pemilahan tingkat bahayanya ada di src/data/peristiwa.js, sama dengan yang dipakai API. */
export default function SideEffectReport({ p = SARI, onKirim, onNav, luring = false, interactive = false }) {
  const [pilih, setPilih] = useState([])
  const [sejak, setSejak] = useState(SEJAK[0])
  const [kirim, setKirim] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const [telepon, setTelepon] = useState(false)
  const tab = interactive ? 0 : -1
  const toggle = (id) => setPilih((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))

  const laporkan = async () => {
    setSibuk(true)
    const ok = await onKirim?.({ gejala: pilih, sejak })
    setSibuk(false)
    if (ok !== false) setKirim(true)
  }

  if (p.akhir && !kirim)
    return (
      <Layar kelas="ph-se" nav={NAV_PASIEN} active="keluhan" onNav={onNav} interactive={interactive}>
        <p className="ph-title">Ada keluhan?</p>
        <p className="ph-syarat">Pengobatanmu sudah ditutup, jadi laporan dari sini tidak lagi dipantau setiap hari. Datang langsung ke {ORANG.puskesmas.nama}, apalagi kalau batuk lagi 2 minggu atau lebih.</p>
        {ORANG.puskesmas.telepon && (
          <a className="ph-btn" href={`tel:${ORANG.puskesmas.telepon.replace(/[^\d+]/g, '')}`} tabIndex={tab}>
            <Icon name="phone" size={20} /> Telepon puskesmas
          </a>
        )}
      </Layar>
    )

  if (kirim) {
    const tingkat = tingkatKeluhan(pilih)
    const dipilih = KELUHAN.filter((k) => pilih.includes(k.id))
    return (
      <Layar kelas="ph-se" nav={NAV_PASIEN} active="keluhan" onNav={onNav} interactive={interactive}>
          <button className="ph-back" onClick={() => setKirim(false)} tabIndex={tab}>
            <Icon name="back" size={18} /> Lapor lagi
          </button>

          {tingkat === 'berat' && (
            <section className="ph-verdict is-berat">
              <Icon name="flag" size={26} />
              <p className="ph-verdict__t">Datang ke puskesmas hari ini</p>
              <p>
                Keluhan ini perlu diperiksa langsung. Bawa obatmu, dan tunggu arahan petugas sebelum minum dosis berikutnya.
              </p>
            </section>
          )}
          {tingkat === 'ringan' && (
            <section className="ph-verdict is-ringan">
              <Icon name="pill" size={26} />
              <p className="ph-verdict__t">Tetap minum obat ya{koma(p)}</p>
              <p>Keluhan ini sering muncul dan biasanya bisa diatasi. Berhenti minum obat justru membuat pengobatan gagal.</p>
            </section>
          )}
          {tingkat === 'normal' && (
            <section className="ph-verdict is-normal">
              <Icon name="check" size={26} />
              <p className="ph-verdict__t">Ini normal{koma(p)}</p>
              <p>Tidak perlu khawatir. Lanjutkan minum obat seperti biasa.</p>
            </section>
          )}

          {tingkat !== 'berat' && (
            <ul className="ph-tips">
              {dipilih.map((k) => (
                <li key={k.id}>
                  <b>{k.label}</b>
                  {k.saran}
                </li>
              ))}
            </ul>
          )}

          <div className="ph-card ph-sent">
            <span className="ph-avatar">{inisialNama(ORANG.petugas.nama)[0]}</span>
            <div>
              <p className="ph-pmo__t">{luring ? 'Laporan tersimpan, menunggu sinyal' : `Laporan terkirim ke ${ORANG.petugas.panggil}`}</p>
              <p className="ph-pmo__s">
                {luring
                  ? 'Kalau keluhanmu berat, jangan tunggu sinyal. Langsung ke puskesmas.'
                  : tingkat === 'berat'
                    ? ORANG.nyata
                      ? 'Petugas dan dokter langsung diberi tahu. Jangan menunggu telepon, datang saja.'
                      : 'Petugas akan menelepon dalam 1 jam.'
                    : 'Petugas akan membalas bila perlu.'}{' '}
                Keluhan sejak: {sejak.toLowerCase()}.
              </p>
            </div>
          </div>

          {tingkat === 'berat' && ORANG.nyata ? (
            ORANG.puskesmas.telepon && (
              <a className="ph-btn ph-btn--merah" href={`tel:${ORANG.puskesmas.telepon.replace(/[^\d+]/g, '')}`}>
                <Icon name="phone" size={20} /> Telepon puskesmas
              </a>
            )
          ) : tingkat === 'berat' ? (
            <button className="ph-btn ph-btn--merah" onClick={() => setTelepon(true)} disabled={telepon} tabIndex={tab}>
              <Icon name="phone" size={20} /> {telepon ? 'Menghubungi Puskesmas Sukamaju…' : 'Telepon puskesmas'}
            </button>
          ) : (
            <button className="ph-btn ph-btn--ghost" onClick={() => onNav?.('home')} tabIndex={tab}>
              Kembali ke beranda
            </button>
          )}
      </Layar>
    )
  }

  return (
    <Layar kelas="ph-se" nav={NAV_PASIEN} active="keluhan" onNav={onNav} interactive={interactive}>
        <p className="ph-title">Apa yang {panggilPasien(p)} rasakan?</p>
        <p className="ph-hello">Boleh pilih lebih dari satu.</p>

        <div className="ph-pick" role="group" aria-label="Keluhan">
          {KELUHAN.map((k) => (
            <button
              key={k.id}
              className={`${pilih.includes(k.id) ? 'is-on' : ''} ${k.berat ? 'is-berat' : ''}`}
              aria-pressed={pilih.includes(k.id)}
              onClick={() => toggle(k.id)}
              tabIndex={tab}
            >
              <span className="ph-pick__box">
                <Icon name="check" size={14} stroke={3} />
              </span>
              {k.label}
            </button>
          ))}
        </div>

        <p className="ph-sec">Sejak kapan?</p>
        <div className="ph-seg" role="radiogroup" aria-label="Sejak kapan">
          {SEJAK.map((s) => (
            <button key={s} role="radio" aria-checked={sejak === s} className={sejak === s ? 'is-on' : ''} onClick={() => setSejak(s)} tabIndex={tab}>
              {s}
            </button>
          ))}
        </div>

        <button className="ph-btn" disabled={!pilih.length || sibuk} onClick={laporkan} tabIndex={tab}>
          {sibuk ? 'Mengirim…' : 'Kirim laporan'}
        </button>
        <p className="ph-dose__note ph-center">Laporan langsung masuk ke petugas TB puskesmas.</p>
    </Layar>
  )
}
