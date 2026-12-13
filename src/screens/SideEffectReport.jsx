import { useState } from 'react'
import Icon from '../components/Icon'
import PhoneNav, { NAV_PASIEN } from './PhoneNav'

/*
 * Lapor efek samping dengan pemilahan tingkat bahaya (berbasis aturan).
 * berat: keluhan yang perlu diperiksa langsung hari itu juga.
 * Isi panduan adalah contoh untuk prototipe dan perlu ditinjau tenaga kesehatan.
 */
const KELUHAN = [
  { id: 'mual', label: 'Mual', saran: 'Minum obat sesudah makan ringan, atau menjelang tidur.' },
  { id: 'nafsu', label: 'Tidak nafsu makan', saran: 'Makan sedikit-sedikit tapi sering.' },
  { id: 'sendi', label: 'Nyeri sendi', saran: 'Petugas bisa memberi obat pereda nyeri. Jangan membeli obat sendiri tanpa bertanya.' },
  { id: 'kesemutan', label: 'Kesemutan di kaki atau tangan', saran: 'Petugas mungkin memberi vitamin B6.' },
  { id: 'gatal', label: 'Gatal tanpa ruam', saran: 'Biasanya ringan. Kalau muncul ruam, laporkan lagi.' },
  {
    id: 'kencing',
    label: 'Air kencing merah atau oranye',
    saran: 'Ini normal. Obat rifampisin membuat air kencing, keringat, dan air mata berwarna kemerahan.',
    normal: true,
  },
  { id: 'kuning', label: 'Kulit atau mata menguning', berat: true },
  { id: 'ruam', label: 'Ruam atau kulit melepuh', berat: true },
  { id: 'mata', label: 'Penglihatan kabur atau sulit membedakan warna', berat: true },
  { id: 'muntah', label: 'Muntah terus-menerus', berat: true },
]
const SEJAK = ['Hari ini', '2–3 hari', 'Lebih dari seminggu']

function hasil(pilih) {
  const dipilih = KELUHAN.filter((k) => pilih.includes(k.id))
  if (dipilih.some((k) => k.berat)) return { tingkat: 'berat', dipilih }
  if (dipilih.every((k) => k.normal)) return { tingkat: 'normal', dipilih }
  return { tingkat: 'ringan', dipilih }
}

export default function SideEffectReport({ onNav, interactive = false }) {
  const [pilih, setPilih] = useState([])
  const [sejak, setSejak] = useState(SEJAK[0])
  const [kirim, setKirim] = useState(false)
  const tab = interactive ? 0 : -1
  const toggle = (id) => setPilih((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  if (kirim) {
    const { tingkat, dipilih } = hasil(pilih)
    return (
      <div className="ph-screen-wrap">
        <div className="ph-screen ph-se">
          <button className="ph-back" onClick={() => setKirim(false)} tabIndex={tab}>
            <Icon name="back" size={18} /> Ubah keluhan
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
              <p className="ph-verdict__t">Tetap minum obat ya, Bu</p>
              <p>Keluhan ini sering muncul dan biasanya bisa diatasi. Berhenti minum obat justru membuat pengobatan gagal.</p>
            </section>
          )}
          {tingkat === 'normal' && (
            <section className="ph-verdict is-normal">
              <Icon name="check" size={26} />
              <p className="ph-verdict__t">Ini normal, Bu</p>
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
            <span className="ph-avatar">R</span>
            <div>
              <p className="ph-pmo__t">Laporan terkirim ke Ns. Rina</p>
              <p className="ph-pmo__s">
                {tingkat === 'berat' ? 'Petugas akan menelepon dalam 1 jam.' : 'Petugas akan membalas bila perlu.'} Keluhan
                sejak: {sejak.toLowerCase()}.
              </p>
            </div>
          </div>

          {tingkat === 'berat' ? (
            <button className="ph-btn ph-btn--merah" tabIndex={tab}>
              <Icon name="phone" size={20} /> Telepon puskesmas
            </button>
          ) : (
            <button className="ph-btn ph-btn--ghost" onClick={() => onNav?.('home')} tabIndex={tab}>
              Kembali ke beranda
            </button>
          )}
        </div>
        <PhoneNav items={NAV_PASIEN} active="keluhan" onNav={onNav} interactive={interactive} />
      </div>
    )
  }

  return (
    <div className="ph-screen-wrap">
      <div className="ph-screen ph-se">
        <p className="ph-title">Apa yang Bu Sari rasakan?</p>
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

        <button className="ph-btn" disabled={!pilih.length} onClick={() => setKirim(true)} tabIndex={tab}>
          Kirim laporan
        </button>
        <p className="ph-dose__note ph-center">Laporan langsung masuk ke petugas TB puskesmas.</p>
      </div>
      <PhoneNav items={NAV_PASIEN} active="keluhan" onNav={onNav} interactive={interactive} />
    </div>
  )
}
