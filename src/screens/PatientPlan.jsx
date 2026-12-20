import { useState } from 'react'
import Icon from '../components/Icon'
import { Kolom, Layar, NAV_PASIEN, NAV_PMO } from './PhoneNav'
import { SARI } from './PatientHome'
import { HARI_TAMPIL, INTENSIVE_DAYS, TODAY, TOTAL_DAYS, addDays, fmtLong } from '../data/patients'
import { ORANG, sebutPasien } from '../data/orang'

const CARA_DAHAK = [
  'Ambil pagi hari, sebelum makan dan sikat gigi.',
  'Kumur air putih, lalu tarik napas dalam 2–3 kali.',
  'Batukkan kuat dari dada. Yang dibutuhkan dahak, bukan air liur.',
  'Tutup wadah rapat, antar ke puskesmas pagi itu juga.',
]

/** Semua tanggal penting ke depan: ambil obat tiap 2 minggu (fase intensif) atau 4 minggu (lanjutan), dan cek dahak. */
function susunJadwal(p) {
  const out = []
  let tgl = p.nextPickup
  const selesai = addDays(p.startDate, TOTAL_DAYS - 1)
  while (tgl < selesai) {
    const hari = Math.round((tgl - p.startDate) / 864e5) + 1
    out.push({ tgl, hari, jenis: 'obat' })
    tgl = addDays(tgl, hari < INTENSIVE_DAYS ? 14 : 28)
  }
  const sudah = (bulan) => ORANG.nyata && p.dahak.some((d) => d.bulan === bulan)
  for (const [hari, bulan] of [[INTENSIVE_DAYS, 2], [150, 5], [TOTAL_DAYS, 6]])
    if (hari > p.day && !sudah(bulan)) out.push({ tgl: addDays(p.startDate, hari - 1), hari, jenis: 'dahak' })
  return out.sort((a, b) => a.tgl - b.tgl)
}

export function Jadwal({ p = SARI, onNav, onTanya, interactive = false }) {
  const [semua, setSemua] = useState(false)
  const tab = interactive ? 0 : -1
  const jadwal = susunJadwal(p)
  const [dekat, ...nanti] = jadwal
  const sisa = dekat ? Math.round((dekat.tgl - TODAY) / 864e5) : 0

  if (!dekat)
    return (
      <Layar kelas="ph-se" nav={NAV_PASIEN} active="home" onNav={onNav} interactive={interactive}>
        <button className="ph-back" onClick={() => onNav?.('home')} tabIndex={tab}>
          <Icon name="back" size={18} /> Beranda
        </button>
        <p className="ph-title">Jadwal ke puskesmas</p>
        <p className="ph-hello">Tidak ada jadwal lagi. Tunggu kabar dari petugas.</p>
      </Layar>
    )
  return (
    <Layar kelas="ph-se" nav={NAV_PASIEN} active="home" onNav={onNav} interactive={interactive}>
      <button className="ph-back" onClick={() => onNav?.('home')} tabIndex={tab}>
        <Icon name="back" size={18} /> Beranda
      </button>
      <p className="ph-title">Jadwal ke puskesmas</p>

      <Kolom>
        <section className="ph-tiket">
          <div className="ph-tiket__tgl">
            <small>{HARI_TAMPIL.bulan(dekat.tgl)}</small>
            <b>{dekat.tgl.getDate()}</b>
            <small>{HARI_TAMPIL.hari(dekat.tgl)}</small>
          </div>
          <div className="ph-tiket__isi">
            <p className="ph-tiket__t">{dekat.jenis === 'obat' ? 'Ambil obat' : 'Cek dahak'}</p>
            <p>
              {sisa < 0 ? `Terlambat ${-sisa} hari, datang secepatnya` : sisa === 0 ? 'Hari ini' : sisa === 1 ? 'Besok' : `${sisa} hari lagi`}, {ORANG.puskesmas.jam}
            </p>
            <p>Loket TB, {ORANG.puskesmas.nama}</p>
          </div>
        </section>
        <p className="ph-sec">Yang dibawa</p>
        <ul className="ph-bawa">
          <li>Sisa obat di rumah, walaupun tinggal sedikit</li>
          <li>Kartu pengobatan TB</li>
          <li>Masker</li>
        </ul>
        <button
          className="ph-btn ph-btn--ghost"
          onClick={() => onTanya?.(`Saya tidak bisa datang ${fmtLong(dekat.tgl)}. Boleh ganti hari?`)}
          tabIndex={tab}
        >
          Tidak bisa datang? Minta ganti hari
        </button>
      </Kolom>

      <Kolom>
        <p className="ph-sec">Berikutnya</p>
        <ol className="ph-runut">
          {(semua ? nanti : nanti.slice(0, 4)).map((j) => (
            <li key={`${j.jenis}${j.hari}`} className={j.jenis === 'dahak' ? 'is-dahak' : ''}>
              <span className="ph-runut__icon">
                <Icon name={j.hari === TOTAL_DAYS ? 'flag' : j.jenis === 'obat' ? 'pill' : 'flask'} size={15} />
              </span>
              <span>
                {j.hari === TOTAL_DAYS ? 'Cek dahak akhir, selesai' : j.jenis === 'obat' ? 'Ambil obat' : 'Cek dahak'}
                <small>hari ke-{j.hari}</small>
              </span>
              <b>
                {j.tgl.getDate()} {HARI_TAMPIL.bulan(j.tgl)}
              </b>
            </li>
          ))}
        </ol>
        {!semua && nanti.length > 4 && (
          <button className="ph-link" onClick={() => setSemua(true)} tabIndex={tab}>
            Lihat semua sampai hari ke-{TOTAL_DAYS}
          </button>
        )}

        <p className="ph-sec">Cara mengambil dahak</p>
        <ol className="ph-cara">
          {CARA_DAHAK.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
      </Kolom>
    </Layar>
  )
}

const PANDUAN_PASIEN = [
  ['Kenapa obatnya harus sampai 6 bulan?', 'Gejala biasanya hilang di bulan-bulan awal, tapi kuman masih ada. Kalau berhenti sebelum selesai, kuman bisa kebal dan pengobatannya jauh lebih lama.'],
  ['Kalau lupa minum obat?', 'Ingat di hari yang sama: minum begitu ingat. Sudah ganti hari: jangan digandakan. Minum dosis hari ini seperti biasa, lalu beri tahu petugas.'],
  ['Kapan saya tidak menularkan lagi?', 'Risikonya turun banyak setelah beberapa minggu minum obat teratur. Sampai petugas bilang aman, pakai masker, tutup mulut saat batuk, dan buka jendela setiap hari.'],
  ['Boleh minum obat lain?', 'Tanya petugas dulu. Obat TBC bisa membuat obat lain kurang manjur, termasuk pil KB, obat pengencer darah, dan obat diabetes.'],
  ['Makanan apa yang dihindari?', 'Tidak ada pantangan khusus. Makan cukup, perbanyak telur, ikan, tempe, dan sayur. Hindari alkohol karena membebani hati.'],
  ['Bagaimana dengan orang serumah?', 'Semua yang serumah perlu diperiksa gejalanya. Kader akan datang, dan anak di bawah 5 tahun didahulukan untuk obat pencegahan.'],
]
const panduanPmo = (dia) => [
  ['Apa tugas PMO?', `Menemani, bukan mengawasi seperti polisi. Ingatkan jam minum obat, lihat langsung obatnya ditelan, dan konfirmasi di sini kalau ${dia} tidak bisa merekam video.`],
  ['Kapan saya harus mengonfirmasi?', `Hanya kalau kamu benar-benar melihat ${dia} menelan semua tabletnya hari itu. Kalau tidak melihat, lebih baik tidak dikonfirmasi supaya petugas bisa membantu.`],
  [`${dia} menolak minum obat`, 'Tanya dulu alasannya. Kalau karena mual, coba sesudah makan ringan. Kalau karena merasa sudah sembuh, ingatkan bahwa kumannya masih ada. Beri tahu petugas kalau tetap menolak.'],
  [`${dia} muntah setelah minum obat`, 'Catat jamnya dan beri tahu petugas. Jangan memberi dosis pengganti tanpa arahan.'],
  ['Saya sedang di luar kota', `${dia} tetap bisa merekam video sendiri. Kalau tidak bisa, minta petugas menunjuk pendamping sementara.`],
  ['Apakah saya bisa tertular?', 'Bisa, karena serumah. Ikut pemeriksaan kontak serumah, buka jendela setiap hari, dan periksa kalau batuk 2 minggu atau lebih.'],
]

/** Panduan singkat dalam bahasa sehari-hari. Isinya contoh untuk prototipe, perlu ditinjau tenaga kesehatan. */
export function Panduan({ p = SARI, pmo = false, onNav, interactive = false }) {
  const [buka, setBuka] = useState(0)
  const tab = interactive ? 0 : -1
  const isi = pmo ? panduanPmo(sebutPasien(p)) : PANDUAN_PASIEN
  return (
    <Layar kelas="ph-se" nav={pmo ? NAV_PMO : NAV_PASIEN} active={pmo ? 'pmo-panduan' : 'home'} onNav={onNav} interactive={interactive}>
      {!pmo && (
        <button className="ph-back" onClick={() => onNav?.('home')} tabIndex={tab}>
          <Icon name="back" size={18} /> Beranda
        </button>
      )}
      <p className="ph-title">{pmo ? 'Panduan pendamping' : 'Yang sering ditanyakan'}</p>
      <div className="ph-tanya">
        {isi.map(([q, a], i) => (
          <section key={q} className={buka === i ? 'is-buka' : ''}>
            <button onClick={() => setBuka(buka === i ? -1 : i)} aria-expanded={buka === i} tabIndex={tab}>
              {q}
              <Icon name="plus" size={18} />
            </button>
            {buka === i && <p>{a}</p>}
          </section>
        ))}
      </div>
      {!pmo && (
        <button className="ph-btn ph-btn--ghost" onClick={() => onNav?.('pesan')} tabIndex={tab}>
          <Icon name="chat" size={18} /> Tanya langsung ke {ORANG.petugas.panggil}
        </button>
      )}
    </Layar>
  )
}
