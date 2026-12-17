import { useState } from 'react'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import { INTENSIVE_DAYS, TOTAL_DAYS, addDays, fmtLong, fmtShort } from '../data/patients'
import { HASIL_AKHIR } from '../data/peristiwa'
import { ORANG, namaPmo, panggilPasien } from '../data/orang'
import { SARI } from './PatientHome'

const PATH = [
  [40, 228],
  [72, 214],
  [104, 206],
  [134, 192],
  [162, 176],
  [192, 166],
  [220, 150],
  [246, 132],
]

const hitung = (hari) => ({ diminum: hari.filter((c) => c === 'o' || c === 'p').length, wajib: hari.filter((c) => 'opm'.includes(c)).length })

function KirimKabar({ teks, onNanti, tab }) {
  const [terkirim, setTerkirim] = useState(false)
  // di HP asli: pasien memilih sendiri kabarnya dikirim ke siapa, lewat menu bagikan milik HP
  if (ORANG.nyata)
    return (
      <>
        {navigator.share && (
          <button className="ph-btn" onClick={() => navigator.share({ text: teks }).catch(() => {})} tabIndex={tab}>
            Bagikan ke keluarga
          </button>
        )}
        <button className="ph-link" onClick={onNanti} tabIndex={tab}>
          Ke beranda
        </button>
      </>
    )
  return (
    <>
      <button className="ph-btn" onClick={() => setTerkirim(true)} disabled={terkirim} tabIndex={tab}>
        {terkirim ? (
          <>
            <Icon name="check" size={18} stroke={2.6} /> Kabar terkirim ke {namaPmo(SARI)}
          </>
        ) : (
          'Kirim kabar ke keluarga'
        )}
      </button>
      <button className="ph-link" onClick={onNanti} tabIndex={tab}>
        {terkirim ? 'Kembali ke beranda' : 'Nanti saja'}
      </button>
    </>
  )
}

/** Layar perayaan selesai fase intensif. play: jalankan animasi ilustrasi. */
export default function Milestone({ p = SARI, play = true, onSelesai, interactive = false }) {
  const tab = interactive ? 0 : -1
  const h = hitung(p.semua?.slice(0, INTENSIVE_DAYS) ?? [])
  const angka = ORANG.nyata
    ? [
        [h.wajib ? `${Math.round((h.diminum / h.wajib) * 100)}%` : '–', 'kepatuhan'],
        [`${h.diminum}/${h.wajib}`, 'dosis tercatat'],
        [TOTAL_DAYS - INTENSIVE_DAYS, 'hari lagi'],
      ]
    : [
        ['96%', 'kepatuhan'],
        ['54/56', 'dosis diminum'],
        ['+2,5 kg', 'berat badan'],
      ]
  return (
    <div className={`ph-screen ph-ms ${play ? 'is-play' : ''}`}>
      <svg className="ph-ms__art" viewBox="0 0 320 270" aria-hidden="true">
        <circle className="ms-sun" cx="84" cy="92" r="38" fill="#E8A33D" />
        <path className="ms-hill ms-hill--3" d="M-10 210 Q80 130 180 180 T340 150 V280 H-10z" fill="#B9CFC4" />
        <path className="ms-hill ms-hill--2" d="M-10 236 Q100 170 210 214 T340 196 V280 H-10z" fill="#5E8E7C" />
        <path className="ms-hill ms-hill--1" d="M-10 256 Q120 214 240 246 T340 236 V280 H-10z" fill="#2F5D50" />
        {PATH.map(([x, y], i) => (
          <circle key={i} className="ms-dot" cx={x} cy={y} r={i % 2 ? 5 : 6} fill="#F5EFE4" style={{ '--i': i }} />
        ))}
        <g transform="translate(262 82)">
          <g className="ms-flag">
            <rect x="0" y="0" width="3" height="56" rx="1.5" fill="#1E2B26" />
            <path className="ms-flag__cloth" d="M3 2h32l-7 9 7 9H3z" fill="#C2412D" />
          </g>
        </g>
      </svg>

      <div className="ph-ms__body">
        <p className="ph-ms__kicker">Hari ke-{INTENSIVE_DAYS} · {ORANG.nyata ? fmtShort(addDays(p.startDate, INTENSIVE_DAYS - 1)) : '16 Jan 2027'}</p>
        <h3 className="ph-ms__title">Fase intensif selesai!</h3>
        <p className="ph-ms__text">
          Dua bulan paling berat sudah {panggilPasien(p)} lewati.{' '}
          {ORANG.nyata ? 'Obatnya berganti ke fase lanjutan sesuai arahan petugas, rutinitasnya tetap sama.' : 'Mulai besok obat berganti ke fase lanjutan, tetap rekam setiap pagi ya.'}
        </p>
        <div className="ph-ms__stats">
          {angka.map(([n, l]) => (
            <div key={l}>
              <b>{n}</b>
              <span>{l}</span>
            </div>
          ))}
        </div>
        <KirimKabar teks="Dua bulan pertama selesai. Terima kasih sudah menemani, ya." onNanti={onSelesai} tab={tab} />
      </div>
    </div>
  )
}

// 180 hari pengobatan Bu Sari dalam satu lembar: 176 diminum (6 lewat PMO), 4 terlewat
const TERLEWAT = new Set([16, 58, 101, 133])
const LEWAT_PMO = new Set([10, 41, 72, 73, 118, 150])
const SEMUA_HARI = Array.from({ length: TOTAL_DAYS }, (_, i) => (TERLEWAT.has(i) ? 'm' : LEWAT_PMO.has(i) ? 'p' : 'o'))

/** Hari ke-180: seluruh perjalanan dalam satu lembar blister yang sudah penuh. */
export function Tuntas({ p = SARI, onSelesai, interactive = false }) {
  const tab = interactive ? 0 : -1
  const semua = ORANG.nyata ? (p.semua ?? []).slice(0, TOTAL_DAYS) : SEMUA_HARI
  const h = hitung(semua)
  return (
    <div className="ph-screen ph-tuntas">
      <p className="ph-tuntas__kicker">{fmtLong(ORANG.nyata && p.akhir ? new Date(p.akhir.at) : addDays(p.startDate, TOTAL_DAYS - 1))}</p>
      <p className="ph-tuntas__h">
        Tuntas,
        <br />
        {panggilPasien(p)}.
      </p>
      <Blister strip={semua} size="xs" cols={15} tone="dark" animate step={9} delay={250} />
      <p className="ph-tuntas__t">
        {ORANG.nyata ? (
          <>
            <b>
              {h.diminum} dari {h.wajib} dosis
            </b>{' '}
            tercatat. Hasil pengobatan: {p.akhir ? HASIL_AKHIR[p.akhir.hasil].label.toLowerCase() : 'menunggu petugas'}.
          </>
        ) : (
          <>
            <b>176 dari {TOTAL_DAYS} dosis</b> diminum. Dahak terakhir negatif, dan dokter menyatakan Bu Sari sembuh.
          </>
        )}
      </p>
      <KirimKabar teks="Pengobatanku tuntas! Terima kasih sudah menemani sampai selesai." onNanti={onSelesai} tab={tab} />
      <p className="ph-tuntas__kaki">Kalau batuk 2 minggu atau lebih datang lagi, periksa ke puskesmas.</p>
    </div>
  )
}
