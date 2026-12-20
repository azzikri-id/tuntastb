import Blister from '../components/Blister'
import Icon from '../components/Icon'
import { Kolom, Layar, NAV_PASIEN, NAV_PMO } from './PhoneNav'
import { SARI } from './PatientHome'
import { STRIP_DAYS, TOTAL_DAYS, INTENSIVE_DAYS, addDays, dayShort, fmtShort, fmtWithDay } from '../data/patients'
import { namaPmo, sebutPasien } from '../data/orang'

const LEMBAR = 28 // satu lembar blister = 28 hari
const PATOK = [
  { day: INTENSIVE_DAYS, label: 'Cek dahak', sub: 'masuk fase lanjutan' },
  { day: 150, label: 'Cek dahak', sub: 'bulan ke-5' },
  { day: TOTAL_DAYS, label: 'Tuntas', sub: 'cek dahak akhir' },
]

/** Riwayat 180 hari: lembar blister 28 hari yang sedang berjalan, perjalanan 6 bulan, dan catatan penting. */
export default function PatientHistory({ p = SARI, pmo = false, onNav, interactive = false }) {
  // hari ke-1 sampai hari ini. Sistem asli mengirim riwayat penuh; di demo Bu Sari baru hari ke-23, jadi strip 28 hari cukup
  const hari = p.semua ?? p.strip.slice(STRIP_DAYS - p.day)
  const lalu = hari.slice(0, -1)
  const diminum = lalu.filter((c) => c === 'o' || c === 'p').length
  const terlewat = lalu.filter((c) => c === 'm').length
  const ditahan = lalu.includes('h')
  const wajib = diminum + terlewat // tanpa hari yang ditahan dokter, menunggu dicek, atau sebelum terdaftar di aplikasi

  const lembarKe = Math.floor((p.day - 1) / LEMBAR)
  const awalLembar = lembarKe * LEMBAR
  const isiLembar = Array.from({ length: LEMBAR }, (_, i) => hari[awalLembar + i] ?? '-')
  const tglAwal = addDays(p.startDate, awalLembar)
  const tglAkhir = addDays(tglAwal, LEMBAR - 1)
  const jumlahLembar = Math.max(Math.ceil(TOTAL_DAYS / LEMBAR), lembarKe + 1)

  const catatan = lalu
    .map((c, i) => ({ c, date: addDays(p.startDate, i) }))
    .filter((x) => x.c === 'm' || x.c === 'p')
    .reverse()
    .slice(0, 30)

  return (
    <Layar
      kelas="ph-hist"
      nav={pmo ? NAV_PMO : NAV_PASIEN}
      active={pmo ? 'pmo-riwayat' : 'riwayat'}
      onNav={onNav}
      interactive={interactive}
    >
        <header className="ph-hist__top">
          <p className="ph-title">{pmo ? `Riwayat ${sebutPasien(p)}` : 'Riwayat minum obat'}</p>
          <p className="ph-hello">
            Mulai {fmtShort(p.startDate)} · hari ke-{p.day} dari {TOTAL_DAYS}
          </p>
        </header>

        <Kolom>
          <section className="ph-stats" aria-label="Ringkasan">
            <div>
              <b>{diminum}</b>
              <span>dosis diminum</span>
            </div>
            <div>
              <b>{terlewat}</b>
              <span>terlewat</span>
            </div>
            <div>
              <b>{wajib ? `${Math.round((diminum / wajib) * 100)}%` : '–'}</b>
              <span>kepatuhan</span>
            </div>
          </section>

          <section className="ph-card ph-sheet">
            <div className="ph-sheet__head">
              <p>
                Lembar {lembarKe + 1} <span>dari {jumlahLembar}</span>
              </p>
              <small>
                {fmtShort(tglAwal)} – {fmtShort(tglAkhir)}
              </small>
            </div>
            <div className="ph-sheet__days" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <span key={i}>{dayShort(addDays(tglAwal, i))}</span>
              ))}
            </div>
            <Blister strip={isiLembar} size="md" cols={7} endDate={tglAkhir} showDates />
            <ul className="ph-sheet__key">
              <li>
                <span className="bub bub--ok" /> Video
              </li>
              <li>
                <span className="bub bub--pmo" /> Lewat PMO
              </li>
              <li>
                <span className="bub bub--miss" /> Terlewat
              </li>
              <li>
                <span className="bub bub--none" /> Belum
              </li>
              {ditahan && (
                <li>
                  <span className="bub bub--hold" /> Ditahan
                </li>
              )}
            </ul>
          </section>
        </Kolom>

        <Kolom>
          <section className="ph-journey">
            <p className="ph-sec">Perjalanan {TOTAL_DAYS} hari</p>
            <div className="ph-journey__track">
              {Array.from({ length: jumlahLembar }, (_, i) => {
                const panjang = Math.max(1, Math.min(LEMBAR, TOTAL_DAYS - i * LEMBAR))
                const isi = Math.max(0, Math.min(panjang, p.day - i * LEMBAR))
                return (
                  <span key={i} style={{ flexGrow: panjang }} className={i * LEMBAR < INTENSIVE_DAYS ? 'is-int' : ''}>
                    <i style={{ width: `${(isi / panjang) * 100}%` }} />
                  </span>
                )
              })}
            </div>
            <ul className="ph-journey__marks">
              {PATOK.map((m) => (
                <li key={m.day} style={{ left: `${(m.day / TOTAL_DAYS) * 100}%` }}>
                  <Icon name={m.day === TOTAL_DAYS ? 'flag' : 'flask'} size={14} />
                </li>
              ))}
            </ul>
            <ol className="ph-journey__list">
              {PATOK.map((m) => (
                <li key={m.day}>
                  <b>Hari {m.day}</b> {m.label}, {m.sub}
                  <span>{fmtShort(addDays(p.startDate, m.day - 1))}</span>
                </li>
              ))}
            </ol>
          </section>

          <section>
            <p className="ph-sec">Catatan</p>
            {!catatan.length && <p className="ph-syarat">Belum ada dosis yang terlewat.</p>}
            <ul className="ph-notes">
              {catatan.map(({ c, date }) => (
                <li key={date.toISOString()}>
                  <span className={`bub bub--${c === 'm' ? 'miss' : 'pmo'}`} />
                  <div>
                    <b>{c === 'm' ? 'Terlewat' : pmo ? 'Kamu yang mengonfirmasi' : `Diawasi ${namaPmo(p)} (PMO)`}</b>
                    <small>
                      {fmtWithDay(date)} · {c === 'm' ? 'tidak ada video atau konfirmasi PMO' : 'dosis diminum tanpa video'}
                    </small>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </Kolom>
    </Layar>
  )
}
