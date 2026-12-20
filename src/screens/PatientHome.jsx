import Blister from '../components/Blister'
import Icon from '../components/Icon'
import { Kolom, Layar, Lonceng, NAV_PASIEN } from './PhoneNav'
import {
  INTENSIVE_DAYS,
  PATIENTS,
  STRIP_DAYS,
  TODAY,
  TOTAL_DAYS,
  addDays,
  dayShort,
  fmtShort,
  fmtWithDay,
  jamLokal,
  waktuSingkat,
} from '../data/patients'
import { tabletKdt } from '../data/aturan'
import { HASIL_AKHIR, KEPUTUSAN_DOKTER } from '../data/peristiwa'
import { ORANG, anda, inisialNama, namaPmo, panggilPasien, pencatat, waktuHari } from '../data/orang'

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

/**
 * Arahan yang mengubah apa yang harus dilakukan pasien hari ini:
 * keluhan berat yang belum diputuskan dokter, atau keputusan dokter yang terakhir.
 */
export function arahan(p) {
  const { beratTerbuka, dokter } = p
  if (p.akhir) return { jenis: 'akhir', tahan: true }
  if (beratTerbuka) return { jenis: 'tunggu', tahan: true, keluhan: beratTerbuka }
  if (!dokter) return null
  const tahan = dokter.keputusan === 'henti_sementara'
  // di sistem asli arahan lain cukup tampil seminggu; penghentian obat tampil sampai dokter mencabutnya
  if (ORANG.nyata && !tahan && Date.now() - Date.parse(dokter.at) > 7 * 864e5) return null
  return { jenis: 'dokter', tahan, dokter }
}

function Arahan({ p, a, onNav, tab }) {
  if (a.jenis === 'akhir')
    return (
      <section className="ph-arah is-dokter">
        <p className="ph-arah__t">Pengobatanmu di {ORANG.puskesmas.nama} sudah ditutup</p>
        <p>
          Hasil: {HASIL_AKHIR[p.akhir.hasil].label.toLowerCase()}. Kalau ada yang tidak sesuai, hubungi petugas
          {ORANG.puskesmas.telepon && <> di {ORANG.puskesmas.telepon}</>}.
        </p>
      </section>
    )
  if (a.jenis === 'tunggu')
    return (
      <section className="ph-arah is-tunggu">
        <p className="ph-arah__t">Tunggu dulu sebelum minum obat</p>
        <p>Keluhanmu sedang dilihat petugas dan dokter. Datang ke puskesmas hari ini, bawa obatmu.</p>
      </section>
    )
  const d = a.dokter
  return (
    <section className={`ph-arah ${a.tahan ? 'is-tunggu' : 'is-dokter'}`}>
      <p className="ph-arah__dari">
        {pencatat(d, 'dokter')} · {waktuSingkat(d)}
      </p>
      <p className="ph-arah__t">{KEPUTUSAN_DOKTER[d.keputusan].pasien}</p>
      {d.catatan && <p>“{d.catatan}”</p>}
      <button onClick={() => onNav?.('pesan')} tabIndex={tab}>
        Tanya petugas
      </button>
    </section>
  )
}

export function DoseCard({ p, today, onRecord, interactive }) {
  const hp = p.dosisHp
  const jam = hp ? jamLokal(hp.at) : '07.04'
  if (hp?.tertunda && today === 'v')
    return (
      <div className="ph-card ph-dose ph-dose--sent">
        <div className="ph-dose__status">
          <span className="ph-dot ph-dot--wait" /> Tersimpan di HP · {jam}
        </div>
        <p className="ph-dose__title">Menunggu sinyal</p>
        <p className="ph-dose__note">Video terkirim sendiri begitu ada sinyal. {anda(p, true)} tidak perlu merekam lagi.</p>
      </div>
    )
  if (today === 'v')
    return (
      <div className="ph-card ph-dose ph-dose--sent">
        <div className="ph-dose__status">
          <span className="ph-dot ph-dot--wait" /> Video terkirim · {jam}
        </div>
        <p className="ph-dose__title">Menunggu dicek petugas</p>
        <p className="ph-dose__note">
          {ORANG.nyata ? 'Petugas mengecek di jam kerja.' : 'Kabar verifikasi biasanya datang sebelum jam 10.00.'} Terima kasih sudah minum obat hari ini.
        </p>
      </div>
    )
  if (today === 'o' || today === 'p')
    return (
      <div className="ph-card ph-dose ph-dose--ok">
        <div className="ph-dose__status">
          <Icon name="check" size={16} stroke={2.6} />{' '}
          {today === 'o' ? `Video diterima ${pencatat(hp, 'petugas')}` : `Dikonfirmasi ${p.pmo?.name ?? 'PMO'} (PMO)`}
        </div>
        <p className="ph-dose__title">Dosis hari ini beres</p>
        <p className="ph-dose__note">{(p.reminder?.jam ?? '07.00') < '10' ? 'Sampai jumpa besok pagi.' : 'Sampai jumpa besok.'}</p>
      </div>
    )
  const ulang = hp?.keputusan === 'rekam_ulang'
  const tablet = `${tabletKdt(p.weight) ?? 4} tablet KDT`
  if (p.consent === false)
    return (
      <div className="ph-card ph-dose">
        <div className="ph-dose__status">
          <span className="ph-dot" /> Belum tercatat · jadwal {p.reminder?.jam ?? '07.00'}
        </div>
        <p className="ph-dose__title">{tablet}, ditemani {namaPmo(p)}</p>
        <p className="ph-dose__note">
          {anda(p, true)} memilih tanpa video. {namaPmo(p)} yang mengonfirmasi dari HP-nya sesudah melihat obatnya diminum.
        </p>
      </div>
    )
  return (
    <div className="ph-card ph-dose">
      <div className="ph-dose__status">
        <span className="ph-dot" /> {ulang ? `${pencatat(hp, 'petugas')} minta rekam ulang` : `Belum diminum · jadwal ${p.reminder?.jam ?? '07.00'}`}
      </div>
      <p className="ph-dose__title">
        {ulang ? 'Tablet kurang terlihat di video tadi' : (p.reminder?.jam ?? '07.00') < '10' ? `${tablet} · sesudah sarapan` : tablet}
      </p>
      <button className="ph-btn" onClick={onRecord} tabIndex={interactive ? 0 : -1}>
        <Icon name="video" size={20} /> {ulang ? 'Rekam ulang' : 'Rekam saat minum obat'}
      </button>
      <p className="ph-dose__note">
        {ulang
          ? 'Kalau obatnya sudah diminum, jangan minum lagi. Cukup tunjukkan bungkus yang kosong.'
          : 'Video 15 detik · tetap tersimpan walau tanpa sinyal'}
      </p>
    </div>
  )
}

/** today: paksa status hari ini (dipakai halaman depan). Kosong = ikut data pasien. */
export default function PatientHome({ p = SARI, today = p.strip[STRIP_DAYS - 1], adaKabar, onRecord, onNav, interactive = false }) {
  const week = p.strip.slice(-7).map((c, i) => (i === 6 ? today : c))
  const wajib = week.slice(0, 6).filter((c) => c !== '-' && c !== 'h').length
  const sisaHari = (p.phase === 'intensif' ? INTENSIVE_DAYS : TOTAL_DAYS) - p.day
  const done = week.slice(0, 6).filter((c) => c === 'o' || c === 'p').length
  const labels = week.map((_, i) => dayShort(addDays(TODAY, i - 6)))
  const tab = interactive ? 0 : -1
  const a = arahan(p)
  const dampingan = p.strip.findLastIndex((c, i) => c === 'p' && i < STRIP_DAYS - 1)

  return (
    <Layar kelas="ph-home" nav={NAV_PASIEN} active="home" onNav={onNav} interactive={interactive}>
      <Sun />
      <header className="ph-top">
        <div>
          <p className="ph-hello">Selamat {waktuHari()},</p>
          <p className="ph-name">{panggilPasien(p)}</p>
        </div>
        <Lonceng ada={adaKabar} onClick={() => onNav?.('kabar')} interactive={interactive} />
      </header>

      <Kolom>
        <section className="ph-hero">
          <p className="ph-day">
            Hari ke-<span>{p.day}</span>
          </p>
          <p className="ph-sub">dari {TOTAL_DAYS} hari pengobatan</p>
          <div className="ph-track" aria-hidden="true">
            <span className="ph-track__phase" style={{ width: `${(INTENSIVE_DAYS / TOTAL_DAYS) * 100}%` }} />
            <span className="ph-track__fill" style={{ width: `${Math.min(100, (p.day / TOTAL_DAYS) * 100)}%` }} />
          </div>
          <span className="ph-chip">
            Fase {p.phase} · {sisaHari > 0 ? `${sisaHari} hari lagi` : 'hari terakhir'}
          </span>
        </section>

        <section className="ph-strip">
          <div className="ph-strip__head">
            <span>7 hari terakhir</span>
            <span className="ph-strip__count">{wajib ? `${done} dari ${wajib} dosis diminum` : 'mulai hari ini'}</span>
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

        {a && <Arahan p={p} a={a} onNav={onNav} tab={tab} />}
        {(!a?.tahan || today !== 't') && <DoseCard p={p} today={today} onRecord={onRecord} interactive={interactive} />}
      </Kolom>

      {!p.akhir && (
        <Kolom>
          <div className="ph-pair">
            <button className="ph-card ph-mini" onClick={() => onNav?.('jadwal')} tabIndex={tab}>
              <Icon name="pill" size={18} />
              <span className="ph-mini__k">Ambil obat</span>
              <span className="ph-mini__v">{fmtWithDay(p.nextPickup)}</span>
              <span className="ph-mini__s">{p.pickupLate ? `Terlambat ${p.pickupLate} hari` : ORANG.puskesmas.nama}</span>
            </button>
            <button className="ph-card ph-mini" onClick={() => onNav?.('jadwal')} tabIndex={tab}>
              <Icon name="flask" size={18} />
              <span className="ph-mini__k">Cek dahak</span>
              <span className="ph-mini__v">Bulan ke-{p.sputumMonth}</span>
              <span className="ph-mini__s">
                ± {fmtShort(p.nextSputum)} {p.nextSputum.getFullYear()}
              </span>
            </button>
          </div>

          <button className="ph-card ph-report" onClick={() => onNav?.('keluhan')} tabIndex={tab}>
            <span className="ph-report__icon">
              <Icon name="note" size={18} />
            </span>
            <span>
              <b>Ada keluhan setelah minum obat?</b>
              <small>Langsung dipilah: aman atau perlu diperiksa</small>
            </span>
            <Icon name="arrow" size={16} />
          </button>
          <div className="ph-links">
            <button onClick={() => onNav?.('pesan')} tabIndex={tab}>
              <Icon name="chat" size={18} /> Pesan ke petugas
            </button>
            <button onClick={() => onNav?.('panduan')} tabIndex={tab}>
              <Icon name="book" size={18} /> Panduan
            </button>
          </div>

          <div className="ph-pmo">
            <span className="ph-avatar">{p.pmo ? inisialNama(p.pmo.name)[0] : '?'}</span>
            <div>
              <p className="ph-pmo__t">{p.pmo ? `Didampingi ${namaPmo(p)} (PMO)` : 'Belum ada pendamping (PMO)'}</p>
              <p className="ph-pmo__s">
                {!p.pmo
                  ? 'Ajak satu orang serumah, lalu beri tahu petugas'
                  : dampingan >= 0
                    ? `Terakhir mengonfirmasi: ${fmtWithDay(addDays(TODAY, dampingan - (STRIP_DAYS - 1)))}`
                    : `Siap membantu kalau ${anda(p)} tidak bisa merekam`}
              </p>
            </div>
          </div>
        </Kolom>
      )}
    </Layar>
  )
}
