import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { Layar, NAV_PASIEN, NAV_PMO } from './PhoneNav'
import { SARI } from './PatientHome'
import { STRIP_DAYS, TODAY, addDays, fmtWithDay, jamLokal, waktuPeristiwa } from '../data/patients'
import { KEPUTUSAN_DOKTER, namaKeluhan } from '../data/peristiwa'

/** Peristiwa yang menjadi kabar untuk pasien. Yang dilakukan pasien sendiri tidak ikut. */
export function kabarPasien(p) {
  const out = []
  for (const e of p.events) {
    const k = { at: e.at, waktu: waktuPeristiwa(e), baru: !e.dasar }
    if (e.jenis === 'dosis' && e.keputusan === 'diterima') out.push({ ...k, icon: 'check', judul: 'Video hari ini diterima', isi: 'Dosis tercatat. Terima kasih, Bu.' })
    if (e.jenis === 'dosis' && e.keputusan === 'rekam_ulang')
      out.push({ ...k, icon: 'video', judul: 'Ns. Rina minta rekam ulang', isi: 'Tablet kurang terlihat di video.', ke: 'rec' })
    if (e.jenis === 'dosis' && e.cara === 'pmo') out.push({ ...k, icon: 'people', judul: 'Mas Dimas mengonfirmasi dosis', isi: 'Hari ini tercatat tanpa video.' })
    if (e.jenis === 'dokter')
      out.push({ ...k, icon: 'stetoskop', judul: 'Arahan dr. Hana', isi: [KEPUTUSAN_DOKTER[e.keputusan].pasien, e.catatan].filter(Boolean).join(' '), penting: true })
    if (e.jenis === 'pesan' && e.dari === 'petugas') out.push({ ...k, icon: 'chat', judul: 'Balasan Ns. Rina', isi: e.teks, ke: 'pesan' })
    if (e.jenis === 'tindakan' && e.kode === 'kunjungan_rumah')
      out.push({ ...k, icon: 'house', judul: 'Pak Udin akan berkunjung', isi: 'Kader datang ke rumah untuk membantu. Siapkan sisa obat Ibu.' })
    if (e.jenis === 'tindakan' && e.kode === 'rujuk_dokter')
      out.push({ ...k, icon: 'stetoskop', judul: 'Laporanmu diteruskan ke dokter', isi: 'dr. Hana akan memberi arahan hari ini.' })
    if (e.jenis === 'dahak') out.push({ ...k, icon: 'flask', judul: 'Hasil cek dahak keluar', isi: e.hasil === 'negatif' ? 'Negatif. Pengobatanmu berhasil menekan kuman.' : 'Masih positif. Datang ke puskesmas untuk pemeriksaan lanjutan.' })
  }
  out.reverse()
  const semalam = addDays(TODAY, -1)
  return [
    ...out,
    { icon: 'pill', waktu: 'Hari ini, 06.00', judul: 'Ambil obat besok', isi: `${fmtWithDay(p.nextPickup)}, 08.00–12.00 di loket TB.`, ke: 'jadwal' },
    { icon: 'check', waktu: `${fmtWithDay(semalam)}, 08.40`, judul: 'Video kemarin diterima', isi: 'Diverifikasi Ns. Rina.' },
  ]
}

// catatan internal petugas sengaja tidak ikut ditampilkan
const KABAR_TINDAKAN = {
  hubungi_pmo: { judul: 'Ns. Rina ingin bicara denganmu', isi: 'Petugas akan menelepon hari ini. Pastikan HP-mu aktif.' },
  kunjungan_rumah: { judul: 'Pak Udin akan ke rumah', isi: 'Kader datang untuk membantu. Siapkan sisa obat Ibu.' },
  rujuk_dokter: { judul: 'Ibu dirujuk ke dokter', isi: 'dr. Hana akan memberi arahan hari ini.' },
}

/** Kabar untuk PMO: apa yang terjadi pada pasien yang didampingi. */
function kabarPmo(p) {
  const out = p.events
    .filter((e) => ['keluhan', 'dokter'].includes(e.jenis) || (e.jenis === 'dosis' && e.cara === 'video') || (e.jenis === 'tindakan' && KABAR_TINDAKAN[e.kode]))
    .map((e) => {
      const k = { waktu: waktuPeristiwa(e), baru: !e.dasar, icon: { keluhan: 'note', dokter: 'stetoskop', dosis: 'video', tindakan: 'phone' }[e.jenis] }
      if (e.jenis === 'keluhan')
        return { ...k, judul: e.tingkat === 'berat' ? 'Ibu melapor keluhan berat' : 'Ibu melapor keluhan', isi: e.tingkat === 'berat' ? `${namaKeluhan(e.gejala)}. Antar Ibu ke puskesmas hari ini.` : namaKeluhan(e.gejala), penting: e.tingkat === 'berat' }
      if (e.jenis === 'dokter') return { ...k, judul: 'Arahan dr. Hana untuk Ibu', isi: KEPUTUSAN_DOKTER[e.keputusan].pasien, penting: true }
      if (e.jenis === 'dosis') return { ...k, judul: 'Ibu sudah merekam video', isi: 'Kamu tidak perlu mengonfirmasi hari ini.' }
      return { ...k, ...KABAR_TINDAKAN[e.kode] }
    })
    .reverse()
  if (p.strip[STRIP_DAYS - 1] === 't')
    out.unshift({ icon: 'bell', waktu: 'Hari ini, 09.00', judul: 'Ibu belum minum obat', isi: 'Sudah diingatkan tiga kali. Coba telepon atau temani Ibu.', penting: true, ke: 'pmo-home', baru: true })
  return out
}

export function Kabar({ p = SARI, pmo = false, onNav, interactive = false }) {
  const list = pmo ? kabarPmo(p) : kabarPasien(p)
  const tab = interactive ? 0 : -1
  return (
    <Layar kelas="ph-se" nav={pmo ? NAV_PMO : NAV_PASIEN} active={pmo ? 'pmo-home' : 'home'} onNav={onNav} interactive={interactive}>
      <button className="ph-back" onClick={() => onNav?.(pmo ? 'pmo-home' : 'home')} tabIndex={tab}>
        <Icon name="back" size={18} /> Beranda
      </button>
      <p className="ph-title">Kabar</p>
      <ul className="ph-kabar">
        {list.map((k, i) => {
          const isi = (
            <>
              <span className="ph-kabar__icon">
                <Icon name={k.icon} size={18} />
              </span>
              <span>
                <b>{k.judul}</b>
                <small>{k.isi}</small>
                <time>{k.waktu}</time>
              </span>
            </>
          )
          const kelas = `${k.baru ? 'is-baru' : ''} ${k.penting ? 'is-penting' : ''}`
          return (
            <li key={i} className={kelas}>
              {k.ke ? (
                <button onClick={() => onNav?.(k.ke)} tabIndex={tab}>
                  {isi}
                </button>
              ) : (
                <div>{isi}</div>
              )}
            </li>
          )
        })}
      </ul>
    </Layar>
  )
}

const CEPAT = ['Obat saya hampir habis', 'Boleh ganti hari ambil obat?', 'Saya mau ke luar kota minggu depan']

/** Percakapan pasien dengan petugas TB. Bukan untuk keadaan darurat. */
export function Pesan({ p = SARI, draf = '', onKirim, onNav, luring = false, interactive = false }) {
  const [teks, setTeks] = useState(draf)
  const [sibuk, setSibuk] = useState(false)
  const bawah = useRef(null)
  const tab = interactive ? 0 : -1
  useEffect(() => {
    const el = bawah.current
    if (el) el.scrollTop = el.scrollHeight
  }, [p.pesan.length])

  const kirim = async (isi) => {
    if (!isi.trim() || sibuk) return
    setSibuk(true)
    const ok = await onKirim?.({ dari: 'pasien', teks: isi })
    setSibuk(false)
    if (ok !== false) setTeks('')
  }

  return (
    <div className="ph-screen ph-chat">
      <header className="ph-chat__top">
        <button onClick={() => onNav?.('home')} aria-label="Kembali" tabIndex={tab}>
          <Icon name="back" size={20} />
        </button>
        <span className="ph-avatar">R</span>
        <div>
          <p className="ph-pmo__t">Ns. Rina Kartika</p>
          <p className="ph-pmo__s">Petugas TB · membalas di jam kerja</p>
        </div>
      </header>

      <div className="ph-chat__isi" ref={bawah}>
        <p className="ph-chat__info">Untuk keluhan setelah minum obat, pakai menu Keluhan supaya langsung dipilah.</p>
        {p.pesan.map((m, i) => (
          <div key={i} className={`ph-balon ${m.dari === 'pasien' ? 'is-saya' : ''}`}>
            {m.teks}
            <time>{m.tertunda ? 'menunggu sinyal' : jamLokal(m.at)}</time>
          </div>
        ))}
        {!p.pesan.length && (
          <div className="ph-chat__mulai">
            <p>Mau tanya apa, Bu?</p>
            {CEPAT.map((c) => (
              <button key={c} onClick={() => kirim(c)} disabled={sibuk} tabIndex={tab}>
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      <form
        className="ph-chat__tulis"
        onSubmit={(e) => {
          e.preventDefault()
          kirim(teks)
        }}
      >
        <input value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={500} placeholder={luring ? 'Terkirim saat ada sinyal' : 'Tulis pesan'} aria-label="Tulis pesan" tabIndex={tab} />
        <button disabled={!teks.trim() || sibuk} aria-label="Kirim" tabIndex={tab}>
          <Icon name="send" size={18} />
        </button>
      </form>
    </div>
  )
}
