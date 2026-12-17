import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Logo from '../components/Logo'
import Icon from '../components/Icon'
import PhoneFrame from '../components/PhoneFrame'
import PatientHome, { SARI } from '../screens/PatientHome'
import PatientReminder from '../screens/PatientReminder'
import RecordScreen from '../screens/RecordScreen'
import Milestone, { Tuntas } from '../screens/Milestone'
import PatientLogin from '../screens/PatientLogin'
import PatientHistory from '../screens/PatientHistory'
import SideEffectReport from '../screens/SideEffectReport'
import { Kabar, Pesan } from '../screens/PatientInbox'
import { Jadwal, Panduan } from '../screens/PatientPlan'
import { AkunKader, AkunPasien, AkunPmo } from '../screens/AccountScreens'
import { PmoConfirm, PmoHome } from '../screens/PmoScreens'
import { KaderContacts, KaderRiwayat, KaderTasks, KaderVisit, laporanKader, susunTugas } from '../screens/KaderScreens'
import { PATIENTS, terapkan } from '../data/patients'
import { cekPeristiwa } from '../data/peristiwa'
import { aturUlangDemo, catat, dengarkan, muatPasien } from '../data/api'
import { useFitScale } from '../hooks/useFitScale'

// groups: [judul kelompok, [[id layar, nama, penjelasan], …]]
const ROLES = {
  pasien: {
    label: 'Pasien',
    kicker: 'Aplikasi pasien · Android',
    title: 'Yang dilihat Bu Sari setiap pagi.',
    lead: 'Satu tugas utama per hari, huruf yang mudah dibaca, dan bantuan yang dekat kalau ada apa-apa.',
    first: 'home',
    jam: '07.02',
    groups: [
      [
        'Setiap pagi',
        [
          ['ingat', 'Pengingat', 'Muncul di layar kunci pada jam yang dipilih pasien. Boleh ditunda dua kali, sesudah itu PMO ikut diberi tahu.'],
          ['home', 'Beranda', 'Hari ke berapa, strip 7 hari terakhir, dan satu tugas utama. Arahan dokter juga muncul di sini.'],
          ['rec', 'Rekam minum obat', 'Panduan oval wajah dan pra-cek otomatis. Videonya masuk ke antrean petugas. Waktu di demo ini dipercepat.'],
        ],
      ],
      [
        'Kalau ada apa-apa',
        [
          ['keluhan', 'Lapor keluhan', 'Dipilah otomatis: yang ringan diberi saran, yang berbahaya diarahkan ke puskesmas hari itu juga dan masuk antrean dokter.'],
          ['pesan', 'Pesan ke petugas', 'Untuk hal yang tidak gawat, seperti obat hampir habis atau minta ganti hari. Balasan petugas muncul di sini.'],
          ['kabar', 'Kabar', 'Semua jawaban dari puskesmas di satu tempat: hasil cek video, arahan dokter, rencana kunjungan kader.'],
        ],
      ],
      [
        'Selama 180 hari',
        [
          ['riwayat', 'Riwayat', 'Lembar blister 28 hari seperti kemasan obat sungguhan, perjalanan 6 bulan, dan catatan dosis yang terlewat.'],
          ['jadwal', 'Jadwal', 'Tanggal ambil obat dan cek dahak berikutnya, yang perlu dibawa, dan cara mengambil dahak yang benar.'],
          ['panduan', 'Panduan', 'Jawaban singkat untuk yang paling sering ditanyakan: lupa minum, penularan, obat lain.'],
          ['akun', 'Akun', 'Jam pengingat, siapa yang diberi tahu, ukuran huruf, dan ringkasan pengobatan.'],
        ],
      ],
      [
        'Momen penting',
        [
          ['masuk', 'Pertama masuk', 'Nomor HP dan kode SMS, lalu persetujuan perekaman video: siapa yang melihat dan kapan dihapus.'],
          ['ms', 'Hari ke-56', 'Fase intensif selesai. Pasien bisa meneruskan kabar baik ke keluarga.'],
          ['tuntas', 'Hari ke-180', 'Seluruh pengobatan dalam satu lembar blister yang sudah penuh.'],
        ],
      ],
    ],
  },
  pmo: {
    label: 'PMO',
    kicker: 'Aplikasi PMO · pendamping minum obat',
    title: 'Mas Dimas ikut menjaga ibunya.',
    lead: 'PMO biasanya keluarga serumah. Saat Bu Sari tidak bisa merekam video, Mas Dimas yang mengonfirmasi dosis, jadi hari itu tetap tercatat dan petugas tahu bedanya.',
    first: 'pmo-home',
    jam: '09.05', // dua jam setelah jadwal minum obat
    groups: [
      [
        'Setiap hari',
        [
          ['pmo-home', 'Beranda', 'Status dosis hari ini, tombol untuk mengingatkan, keluhan terakhir, dan tanda bahaya yang perlu diwaspadai.'],
          ['pmo-confirm', 'Konfirmasi dosis', 'PMO menyatakan melihat langsung pasien menelan obat dan memilih alasan tidak lewat video.'],
          ['pmo-kabar', 'Kabar', 'Diberi tahu kalau Ibu belum minum obat, melapor keluhan, atau mendapat arahan dokter.'],
        ],
      ],
      [
        'Bekal pendamping',
        [
          ['pmo-riwayat', 'Riwayat', 'Riwayat yang sama dengan milik pasien, dari sisi pendamping.'],
          ['pmo-panduan', 'Panduan', 'Apa tugas PMO, dan apa yang dilakukan kalau pasien menolak atau muntah.'],
          ['pmo-akun', 'Akun', 'Siapa yang didampingi dan pengaturan pemberitahuan.'],
        ],
      ],
    ],
  },
  kader: {
    label: 'Kader',
    kicker: 'Aplikasi kader · kunjungan lapangan',
    title: 'Pak Udin datang saat telepon tidak cukup.',
    lead: 'Tindak lanjut "kunjungan rumah" dari dasbor petugas langsung menjadi tugas kader, lengkap dengan alamat dan alasannya. Hasilnya kembali ke dasbor.',
    first: 'kd-tasks',
    jam: '09.30',
    groups: [
      [
        'Di lapangan',
        [
          ['kd-tasks', 'Tugas hari ini', 'Pasien yang perlu dikunjungi beserta alasannya, dan keluarga yang belum diperiksa.'],
          ['kd-visit', 'Kunjungan rumah', 'Hitung sisa tablet untuk memeriksa kepatuhan, catat alasan tidak minum obat, dan apa yang sudah dilakukan.'],
          ['kd-contacts', 'Kontak serumah', 'Skrining empat gejala untuk setiap anggota keluarga. Yang bergejala dirujuk tes, balita didahulukan untuk obat pencegahan.'],
        ],
      ],
      [
        'Lainnya',
        [
          ['kd-riwayat', 'Laporan saya', 'Semua laporan yang sudah dikirim ke petugas.'],
          ['kd-akun', 'Akun', 'Wilayah kerja, kesediaan bertugas, dan pengingat menjaga kerahasiaan pasien.'],
        ],
      ],
    ],
  },
}

// kabar yang membuat titik di lonceng menyala
const KABAR_PASIEN = (e) =>
  ['dokter', 'tindakan', 'dahak'].includes(e.jenis) || (e.jenis === 'dosis' && e.keputusan) || (e.jenis === 'pesan' && e.dari === 'petugas')
const KABAR_PMO = (e) => ['keluhan', 'dokter'].includes(e.jenis)

const KUNCI_HURUF = 'tuntastb-huruf'
const hurufTersimpan = () => {
  try {
    return localStorage.getItem(KUNCI_HURUF) === 'besar'
  } catch {
    return false
  }
}

export default function MobileDemo({ role = 'pasien' }) {
  const cfg = ROLES[role] ?? ROLES.pasien
  const [screen, setScreen] = useState(cfg.first)
  const [runId, setRunId] = useState(0)
  const [list, setList] = useState(PATIENTS)
  const [siap, setSiap] = useState(false)
  const [pilih, setPilih] = useState(null) // pasien yang dibuka kader
  const [luring, setLuring] = useState(false)
  const [antre, setAntre] = useState([]) // catatan yang tertahan di HP karena tidak ada sinyal
  const [galat, setGalat] = useState('')
  const [draf, setDraf] = useState('')
  const [besar, setBesar] = useState(hurufTersimpan)
  const [jumlahDilihat, setJumlahDilihat] = useState(0)
  const luringRef = useRef(false)
  const hp = useRef(null)
  luringRef.current = luring
  // HP diperkecil kalau layar laptop tidak cukup tinggi
  const scale = useFitScale(1, 100, 0.6)

  // pasien dan PMO hanya mengambil data Bu Sari; kader mengambil semua untuk menyusun tugas
  const muat = useCallback(async () => {
    try {
      setList((await muatPasien(role === 'kader' ? undefined : SARI.id)).pasien)
      setGalat('')
    } catch {
      setGalat('Data terbaru belum bisa dimuat. Periksa sambungan internet.')
    }
    setSiap(true)
  }, [role])
  useEffect(() => {
    muat()
    return dengarkan(() => !luringRef.current && muat())
  }, [muat])

  // data dari server + catatan yang masih tertahan di HP
  const kini = useMemo(() => {
    if (!antre.length) return list
    return list.map((p) => {
      const milik = antre.filter((a) => a.pasienId === p.id)
      if (!milik.length) return p
      return terapkan({
        ...p,
        reminder: milik.findLast((a) => a.jenis === 'pengingat')?.data ?? p.reminder,
        events: [...p.events, ...milik.map((a) => ({ ...a.data, jenis: a.jenis, at: a.at, tertunda: true }))],
      })
    })
  }, [list, antre])
  const sari = kini.find((p) => p.id === SARI.id) ?? SARI
  const tugas = useMemo(() => (role === 'kader' ? susunTugas(kini) : null), [role, kini])
  const dikunjungi = tugas && (tugas.kunjungan.find((t) => t.p.id === pilih) ?? tugas.kunjungan[0]).p
  const diperiksa = tugas && (tugas.keluarga.find((t) => t.p.id === pilih) ?? tugas.keluarga[0]).p

  const jumlahKabar = sari.events.filter((e) => !e.dasar && (role === 'pmo' ? KABAR_PMO : KABAR_PASIEN)(e)).length
  const adaKabar = jumlahKabar > jumlahDilihat

  const open = (id) => {
    if (id === 'kabar' || id === 'pmo-kabar') setJumlahDilihat(jumlahKabar)
    setDraf('')
    setScreen(id)
    setRunId((x) => x + 1)
  }

  /** Menyimpan satu catatan. Tanpa sinyal, catatan ditahan di HP. Hasil false = gagal. */
  const simpan = async (pasienId, jenis, data) => {
    setGalat('')
    if (luring) {
      setAntre((a) => [...a, { pasienId, jenis, data: cekPeristiwa(jenis, data), at: new Date().toISOString() }])
      return true
    }
    try {
      await catat(pasienId, jenis, data)
      await muat()
      return true
    } catch (e) {
      setGalat(e.message)
      return false
    }
  }
  const sinyalKembali = async () => {
    setLuring(false)
    const sisa = [...antre]
    let pesan = ''
    try {
      while (sisa.length) {
        await catat(sisa[0].pasienId, sisa[0].jenis, sisa[0].data)
        sisa.shift()
      }
    } catch (e) {
      pesan = e.message
    }
    await muat()
    setAntre(sisa)
    if (pesan) setGalat(pesan)
  }
  const ubahHuruf = (v) => {
    setBesar(v)
    try {
      localStorage.setItem(KUNCI_HURUF, v ? 'besar' : 'biasa')
    } catch {
      /* berlaku sampai halaman ditutup */
    }
  }
  const ulang = async () => {
    setAntre([])
    setLuring(false)
    setJumlahDilihat(0)
    try {
      await aturUlangDemo()
      await muat()
    } catch (e) {
      setGalat(e.message)
    }
    open(cfg.first)
  }

  const untukSari = (jenis) => (data) => simpan(SARI.id, jenis, data)
  const berubah = antre.length > 0 || kini.some((p) => p.reminder || p.events.some((e) => !e.dasar))
  const keterangan = cfg.groups.flatMap(([, s]) => s).find(([id]) => id === screen)
  const dijadwalkan = tugas?.kunjungan.filter((t) => t.baru).length ?? 0
  const umum = { interactive: true, onNav: open }

  return (
    <div className="pd">
      <header className="pd-bar">
        <a href="#/" className="pd-bar__back">
          <Icon name="back" size={16} />
          <Logo size={22} />
        </a>
        <a className="btn btn--sm btn--ghost" href="#/petugas">
          Dasbor petugas <Icon name="arrow" size={16} className="arrow" />
        </a>
      </header>

      <main className="pd-main">
        <section className="pd-copy">
          <nav className="pd-roles" aria-label="Pilih aplikasi">
            {Object.entries(ROLES).map(([id, r]) => (
              <a key={id} href={`#/${id}`} className={id === role ? 'is-on' : ''} aria-current={id === role ? 'page' : undefined}>
                {r.label}
              </a>
            ))}
          </nav>
          <p className="lp-kicker">{cfg.kicker}</p>
          <h1>{cfg.title}</h1>
          <p className="pd-lead">{cfg.lead}</p>

          <div className="pd-peta">
            {cfg.groups.map(([label, screens]) => (
              <div key={label} className="pd-peta__grup">
                <p>{label}</p>
                <div>
                  {screens.map(([id, judul]) => (
                    <button
                      key={id}
                      className={screen === id ? 'is-on' : ''}
                      onClick={() => {
                        open(id)
                        // di layar sempit bingkai HP ada di bawah daftar ini
                        if (window.innerWidth <= 900) hp.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
                      }}
                      aria-pressed={screen === id}
                    >
                      {judul}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="pd-ket" key={screen}>
            {keterangan[2]}
          </p>

          <div className="pd-alat">
            <button className="pd-sinyal" role="switch" aria-checked={luring} onClick={() => (luring ? sinyalKembali() : setLuring(true))}>
              <i aria-hidden="true" />
              {luring ? `HP tanpa sinyal${antre.length ? `, ${antre.length} catatan menunggu` : ''}` : 'Coba tanpa sinyal'}
            </button>
            {berubah && (
              <button className="pd-reset" onClick={ulang}>
                Ulangi demo dari awal
              </button>
            )}
          </div>
          {galat ? (
            <p className="pd-tip is-galat" role="alert">
              <Icon name="flag" size={16} /> {galat}
            </p>
          ) : role !== 'kader' ? (
            <p className="pd-tip">
              <Icon name="sync" size={16} /> Buka dasbor petugas di tab lain: yang dikirim dari HP ini langsung muncul di sana.
            </p>
          ) : dijadwalkan ? (
            <p className="pd-tip">
              <Icon name="check" size={16} /> {dijadwalkan} tugas datang dari tindak lanjut yang kamu catat di dasbor petugas.
            </p>
          ) : (
            <p className="pd-tip">
              <Icon name="house" size={16} /> Catat “Jadwalkan kunjungan rumah” di dasbor petugas: tugasnya muncul di sini.
            </p>
          )}
          {['keluhan', 'jadwal', 'panduan', 'pmo-panduan'].includes(screen) && (
            <p className="pd-tip">
              <Icon name="note" size={16} /> Isi panduan kesehatan di prototipe ini contoh, perlu ditinjau tenaga kesehatan.
            </p>
          )}
        </section>

        <div className="pd-phone" ref={hp}>
          <PhoneFrame dark={['rec', 'ingat', 'tuntas'].includes(screen)} luring={luring} jam={cfg.jam} scale={scale}>
            <div className={`pd-screen ${besar && role === 'pasien' ? 'is-besar' : ''}`} key={`${role}-${screen}-${runId}`}>
              {screen === 'masuk' && <PatientLogin interactive onDone={() => open('home')} />}
              {screen === 'ingat' && <PatientReminder p={sari} onRecord={() => open('rec')} {...umum} />}
              {screen === 'home' && <PatientHome p={sari} adaKabar={adaKabar} onRecord={() => open('rec')} {...umum} />}
              {screen === 'rec' && (
                <RecordScreen
                  interactive
                  luring={luring}
                  onClose={() => open('home')}
                  onKirim={() => simpan(SARI.id, 'dosis', { cara: 'video' })}
                  onSent={() => open('home')}
                />
              )}
              {screen === 'riwayat' && <PatientHistory p={sari} {...umum} />}
              {screen === 'keluhan' && <SideEffectReport luring={luring} onKirim={untukSari('keluhan')} {...umum} />}
              {screen === 'kabar' && <Kabar p={sari} {...umum} />}
              {screen === 'pesan' && <Pesan p={sari} draf={draf} luring={luring} onKirim={untukSari('pesan')} {...umum} />}
              {screen === 'jadwal' && (
                <Jadwal
                  p={sari}
                  onTanya={(teks) => {
                    open('pesan')
                    setDraf(teks)
                  }}
                  {...umum}
                />
              )}
              {screen === 'panduan' && <Panduan {...umum} />}
              {screen === 'akun' && <AkunPasien p={sari} besar={besar} onBesar={ubahHuruf} onPengingat={untukSari('pengingat')} {...umum} />}
              {screen === 'ms' && <Milestone interactive onSelesai={() => open('home')} />}
              {screen === 'tuntas' && <Tuntas p={sari} interactive onSelesai={() => open('home')} />}

              {screen === 'pmo-home' && <PmoHome p={sari} adaKabar={adaKabar} onConfirm={() => open('pmo-confirm')} {...umum} />}
              {screen === 'pmo-confirm' && (
                <PmoConfirm
                  p={sari}
                  interactive
                  onCancel={() => open('pmo-home')}
                  onDone={async (data) => {
                    if (await simpan(SARI.id, 'dosis', data)) open('pmo-home')
                  }}
                />
              )}
              {screen === 'pmo-kabar' && <Kabar p={sari} pmo {...umum} />}
              {screen === 'pmo-riwayat' && <PatientHistory p={sari} pmo {...umum} />}
              {screen === 'pmo-panduan' && <Panduan pmo {...umum} />}
              {screen === 'pmo-akun' && <AkunPmo p={sari} {...umum} />}

              {screen === 'kd-tasks' && (
                <KaderTasks
                  tugas={tugas}
                  onOpen={(id) => {
                    setPilih(id)
                    open('kd-visit')
                  }}
                  onContacts={(id) => {
                    setPilih(id)
                    open('kd-contacts')
                  }}
                  {...umum}
                />
              )}
              {screen === 'kd-visit' && (
                <KaderVisit
                  key={`${siap}${dikunjungi.id}`}
                  p={dikunjungi}
                  interactive
                  onBack={() => open('kd-tasks')}
                  onKirim={async (data) => {
                    if (await simpan(dikunjungi.id, 'kunjungan', data)) open('kd-tasks')
                  }}
                />
              )}
              {screen === 'kd-contacts' && (
                <KaderContacts
                  key={`${siap}${diperiksa.id}`}
                  p={diperiksa}
                  onBack={() => open('kd-tasks')}
                  onKirim={async (data) => {
                    if (await simpan(diperiksa.id, 'skrining', data)) open('kd-tasks')
                  }}
                  {...umum}
                />
              )}
              {screen === 'kd-riwayat' && <KaderRiwayat laporan={laporanKader(kini)} {...umum} />}
              {screen === 'kd-akun' && <AkunKader jumlah={laporanKader(kini).length} {...umum} />}
            </div>
          </PhoneFrame>
        </div>
      </main>
    </div>
  )
}
