import { useState } from 'react'
import Icon from '../components/Icon'
import { STRIP_DAYS, TODAY, fmtLong } from '../data/patients'
import { SARI, arahan } from './PatientHome'

const tambahMenit = (jam, menit) => {
  const [h, m] = jam.split('.').map(Number)
  const t = h * 60 + m + menit
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`
}

/**
 * Pengingat minum obat di layar kunci. Ditunda dua kali pun tidak apa-apa; sesudah itu PMO ikut diberi tahu
 * (kalau pasien mengizinkannya di Akun).
 */
export default function PatientReminder({ p = SARI, onRecord, onNav, interactive = false }) {
  const [tunda, setTunda] = useState(0)
  const tab = interactive ? 0 : -1
  const { jam = '07.00', kePmo = true } = p.reminder ?? {}
  const beres = p.strip[STRIP_DAYS - 1] !== 't'
  const tahan = arahan(p)?.tahan
  const langkah = [
    { menit: 0, judul: 'Waktunya minum obat, Bu Sari', isi: '4 tablet, sesudah sarapan. Rekamannya cuma 15 detik.' },
    { menit: 15, judul: 'Obatnya masih menunggu', isi: 'Kalau sedang repot, boleh ditunda sekali lagi.' },
    {
      menit: 30,
      judul: 'Jangan sampai terlewat ya, Bu',
      isi: kePmo ? 'Kalau belum juga, Mas Dimas akan ikut diberi tahu.' : 'Minum kapan saja hari ini masih dihitung.',
    },
    {
      menit: 120,
      judul: kePmo ? 'Mas Dimas sudah diberi tahu' : 'Masih ada waktu hari ini',
      isi: kePmo ? 'Ia bisa mengonfirmasi dosis kalau Ibu tidak bisa merekam.' : 'Ibu memilih PMO tidak ikut diberi tahu.',
    },
  ]
  const kini = langkah[tunda]

  return (
    <div className="ph-screen ph-kunci">
      <p className="ph-kunci__tgl">{fmtLong(TODAY)}</p>
      <p className="ph-kunci__jam">{tambahMenit(jam, kini.menit)}</p>

      <div className="ph-kunci__tumpuk">
        {tahan ? (
          <section className="ph-notif">
            <p className="ph-notif__app">
              <span className="bub bub--wait" /> TuntasTB
            </p>
            <p className="ph-notif__t">Pengingat dijeda</p>
            <p>{p.akhir ? 'Pengobatan di puskesmas ini sudah ditutup.' : 'Obat ditahan dulu sesuai arahan puskesmas. Pengingat menyala lagi setelah dokter mengizinkan.'}</p>
            <div className="ph-notif__aksi">
              <button onClick={() => onNav?.('kabar')} tabIndex={tab}>
                Lihat arahan
              </button>
            </div>
          </section>
        ) : beres ? (
          <section className="ph-notif">
            <p className="ph-notif__app">
              <span className="bub bub--ok" /> TuntasTB
            </p>
            <p className="ph-notif__t">Dosis hari ini sudah tercatat</p>
            <p>Tidak ada pengingat lagi sampai besok jam {jam}.</p>
          </section>
        ) : (
          <section className="ph-notif" key={tunda}>
            <p className="ph-notif__app">
              <span className="bub bub--today" /> TuntasTB <span>{tunda ? `pengingat ke-${tunda + 1}` : 'sekarang'}</span>
            </p>
            <p className="ph-notif__t">{kini.judul}</p>
            <p>{kini.isi}</p>
            <div className="ph-notif__aksi">
              <button className="is-utama" onClick={onRecord} tabIndex={tab}>
                <Icon name="video" size={16} /> Rekam sekarang
              </button>
              {tunda < langkah.length - 1 && (
                <button onClick={() => setTunda((x) => x + 1)} tabIndex={tab}>
                  {tunda < 2 ? '15 menit lagi' : 'Nanti'}
                </button>
              )}
            </div>
          </section>
        )}
      </div>

      <button className="ph-kunci__atur" onClick={() => onNav?.('akun')} tabIndex={tab}>
        Ubah jam pengingat
      </button>
    </div>
  )
}
