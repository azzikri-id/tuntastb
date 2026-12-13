import { useEffect, useMemo, useState } from 'react'
import Logo from '../components/Logo'
import Icon from '../components/Icon'
import PhoneFrame from '../components/PhoneFrame'
import PatientHome from '../screens/PatientHome'
import RecordScreen from '../screens/RecordScreen'
import Milestone from '../screens/Milestone'
import PatientLogin from '../screens/PatientLogin'
import PatientHistory from '../screens/PatientHistory'
import SideEffectReport from '../screens/SideEffectReport'
import { PmoHome, PmoConfirm } from '../screens/PmoScreens'
import { KaderTasks, KaderVisit, KaderContacts } from '../screens/KaderScreens'
import { PATIENTS, TODAY } from '../data/patients'
import { ambilPasien } from '../data/api'
import { useFitScale } from '../hooks/useFitScale'

const ROLES = {
  pasien: {
    label: 'Pasien',
    kicker: 'Aplikasi pasien · Android',
    title: 'Yang dilihat Bu Sari setiap pagi.',
    lead: 'Dirancang untuk HP Android layar kecil, huruf besar yang mudah dibaca, dan satu tombol utama. Ilustrasi hanya muncul di momen yang penting secara emosional.',
    first: 'home',
    screens: [
      ['masuk', 'Masuk dan persetujuan', 'Masuk dengan nomor HP dan kode SMS, lalu menyetujui perekaman video dengan penjelasan yang jelas: siapa yang melihat dan kapan dihapus.'],
      ['home', 'Beranda', 'Hari ke berapa, strip 7 hari terakhir, dan satu tugas utama hari ini. Tidak ada menu yang perlu dicari.'],
      ['rec', 'Rekam minum obat', 'Panduan oval wajah, pra-cek otomatis, dan antrean luring saat sinyal lemah. Waktu di demo ini dipercepat.'],
      ['riwayat', 'Riwayat 180 hari', 'Lembar blister 28 hari seperti kemasan obat sungguhan, perjalanan 6 bulan dengan jadwal cek dahak, dan catatan dosis yang terlewat.'],
      ['keluhan', 'Lapor efek samping', 'Keluhan dipilah otomatis: yang ringan diberi saran dan pasien diminta tetap minum obat, yang berbahaya diarahkan ke puskesmas hari itu juga.'],
      ['ms', 'Pencapaian fase', 'Hari ke-56 dirayakan. Pasien bisa meneruskan kabar baik ke keluarga dengan satu ketukan.'],
    ],
  },
  pmo: {
    label: 'PMO',
    kicker: 'Aplikasi PMO · pendamping minum obat',
    title: 'Mas Dimas ikut menjaga ibunya.',
    lead: 'PMO biasanya keluarga serumah. Saat Bu Sari tidak bisa merekam video, Mas Dimas yang mengonfirmasi dosis, jadi hari itu tetap tercatat dan petugas tahu bedanya.',
    first: 'pmo-home',
    screens: [
      ['pmo-home', 'Beranda pendamping', 'Status dosis hari ini, tombol untuk mengingatkan, kabar keluhan dari pasien, dan tanda bahaya yang perlu diwaspadai.'],
      ['pmo-confirm', 'Konfirmasi dosis', 'PMO menyatakan melihat langsung pasien menelan obat dan memilih alasan tidak lewat video.'],
    ],
  },
  kader: {
    label: 'Kader',
    kicker: 'Aplikasi kader · kunjungan lapangan',
    title: 'Pak Udin datang saat telepon tidak cukup.',
    lead: 'Tindak lanjut "kunjungan rumah" dari dasbor petugas langsung menjadi tugas kader, lengkap dengan alamat dan alasannya. Hasil kunjungan kembali ke petugas.',
    first: 'kd-tasks',
    screens: [
      ['kd-tasks', 'Tugas hari ini', 'Pasien yang perlu dikunjungi beserta alasannya, diurutkan dari risiko tertinggi.'],
      ['kd-visit', 'Catat kunjungan rumah', 'Hitung sisa tablet untuk memeriksa kepatuhan, catat alasan tidak minum obat, dan apa yang sudah dilakukan.'],
      ['kd-contacts', 'Periksa kontak serumah', 'Skrining empat gejala TBC untuk setiap anggota keluarga. Yang bergejala dirujuk tes, balita tanpa gejala diprioritaskan untuk terapi pencegahan.'],
    ],
  },
}

const hariMenuju = (date) => Math.round((date - TODAY) / 864e5)

/** Tugas kunjungan dasar: pasien merah. Tugas dari dasbor (sesi demo ini) ditambahkan di atasnya. */
function tugasDasar() {
  return PATIENTS.filter((p) => p.tier === 'merah').map((p, i) => ({
    id: p.id,
    name: p.name,
    desa: p.desa,
    rt: p.rt,
    tier: p.tier,
    reason: p.reasons[0].text,
    from: `Dari Ns. Rina · 08.${String(10 + i * 7).padStart(2, '0')}`,
    seharusnya: Math.max(0, hariMenuju(p.nextPickup)) * 4,
    terlewat: p.strip.slice(-7).filter((c) => c === 'm').length,
  }))
}

export default function MobileDemo({ role = 'pasien' }) {
  const cfg = ROLES[role] ?? ROLES.pasien
  const [screen, setScreen] = useState(cfg.first)
  const [runId, setRunId] = useState(0)
  const [today, setToday] = useState('t')
  const [pmoToday, setPmoToday] = useState('t')
  const [tugas, setTugas] = useState(tugasDasar)
  const [visitId, setVisitId] = useState(() => tugasDasar()[0].id)
  const [selesai, setSelesai] = useState({})
  const [kontakSelesai, setKontakSelesai] = useState(false)
  const [dariDasbor, setDariDasbor] = useState(null) // null = belum dicek, false = API tidak ada
  // HP diperkecil kalau layar laptop tidak cukup tinggi
  const scale = useFitScale(1, 100, 0.6)

  // tindak lanjut "kunjungan rumah" yang dicatat di dasbor petugas (sesi demo yang sama) menjadi tugas kader
  useEffect(() => {
    if (role !== 'kader') return
    let batal = false
    ambilPasien()
      .then(({ pasien, handled }) => {
        if (batal) return
        const baru = pasien.filter((p) => handled[p.id]?.action === 'Jadwalkan kunjungan rumah')
        setDariDasbor(baru.length)
        setTugas((lama) => {
          const out = lama.map((t) => {
            const h = baru.find((p) => p.id === t.id)
            return h ? { ...t, baru: true, from: `Dijadwalkan Ns. Rina · ${handled[h.id].time}` } : t
          })
          for (const p of baru) {
            if (out.some((t) => t.id === p.id)) continue
            out.unshift({
              id: p.id,
              name: p.name,
              desa: p.desa,
              rt: p.rt,
              tier: p.tier,
              reason: p.reasons[0]?.text ?? 'Kunjungan dari petugas',
              from: `Dijadwalkan Ns. Rina · ${handled[p.id].time}`,
              seharusnya: Math.max(0, hariMenuju(p.nextPickup)) * 4,
              terlewat: p.strip.slice(-7).filter((c) => c === 'm').length,
              baru: true,
            })
          }
          return out
        })
      })
      .catch(() => !batal && setDariDasbor(false))
    return () => {
      batal = true
    }
  }, [role])

  const open = (id) => {
    setScreen(id)
    setRunId((x) => x + 1)
  }
  const visit = useMemo(() => tugas.find((t) => t.id === visitId) ?? tugas[0], [tugas, visitId])
  const ulang = () => {
    setToday('t')
    setPmoToday('t')
    setSelesai({})
    setKontakSelesai(false)
    open(cfg.first)
  }
  const berubah = today !== 't' || pmoToday !== 't' || Object.keys(selesai).length || kontakSelesai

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
          <ol className="pd-list">
            {cfg.screens.map(([id, title, text], i) => (
              <li key={id}>
                <button className={screen === id ? 'is-on' : ''} onClick={() => open(id)} aria-pressed={screen === id}>
                  <span className="pd-list__n">0{i + 1}</span>
                  <span>
                    <b>{title}</b>
                    <small>{text}</small>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          {role === 'pasien' && screen === 'home' && today === 't' && (
            <p className="pd-tip">
              <Icon name="video" size={16} /> Coba tekan <b>Rekam saat minum obat</b> di layar HP.
            </p>
          )}
          {role === 'pasien' && screen === 'keluhan' && (
            <p className="pd-tip">
              <Icon name="note" size={16} /> Isi panduan keluhan adalah contoh dan perlu ditinjau tenaga kesehatan.
            </p>
          )}
          {role === 'kader' && dariDasbor === 0 && (
            <p className="pd-tip">
              <Icon name="house" size={16} /> Catat tindak lanjut <b>Jadwalkan kunjungan rumah</b> di dasbor petugas: tugasnya muncul di sini.
            </p>
          )}
          {role === 'kader' && dariDasbor > 0 && (
            <p className="pd-tip">
              <Icon name="check" size={16} /> {dariDasbor} tugas datang dari tindak lanjut yang kamu catat di dasbor petugas.
            </p>
          )}
          {berubah ? (
            <button className="pd-reset" onClick={ulang}>
              Ulangi demo dari awal
            </button>
          ) : null}
        </section>

        <div className="pd-phone">
          <PhoneFrame dark={screen === 'rec'} scale={scale}>
            <div className="pd-screen" key={`${role}-${screen}-${runId}`}>
              {screen === 'masuk' && <PatientLogin interactive onDone={() => open('home')} />}
              {screen === 'home' && <PatientHome today={today} onRecord={() => open('rec')} onNav={open} interactive />}
              {screen === 'rec' && (
                <RecordScreen
                  interactive
                  onClose={() => open('home')}
                  onSent={() => {
                    setToday('v')
                    open('home')
                  }}
                />
              )}
              {screen === 'riwayat' && <PatientHistory today={today} onNav={open} interactive />}
              {screen === 'keluhan' && <SideEffectReport onNav={open} interactive />}
              {screen === 'ms' && <Milestone interactive />}

              {screen === 'pmo-home' && <PmoHome today={pmoToday} onConfirm={() => open('pmo-confirm')} onNav={open} interactive />}
              {screen === 'pmo-confirm' && (
                <PmoConfirm
                  interactive
                  onCancel={() => open('pmo-home')}
                  onDone={() => {
                    setPmoToday('p')
                    open('pmo-home')
                  }}
                />
              )}

              {screen === 'kd-tasks' && (
                <KaderTasks
                  interactive
                  tasks={tugas}
                  selesai={selesai}
                  kontakSelesai={kontakSelesai}
                  onOpen={(id) => {
                    setVisitId(id)
                    open('kd-visit')
                  }}
                  onContacts={() => open('kd-contacts')}
                  onNav={open}
                />
              )}
              {screen === 'kd-visit' && visit && (
                <KaderVisit
                  interactive
                  task={visit}
                  onBack={() => open('kd-tasks')}
                  onDone={() => {
                    setSelesai((s) => ({ ...s, [visit.id]: true }))
                    open('kd-tasks')
                  }}
                />
              )}
              {screen === 'kd-contacts' && (
                <KaderContacts
                  interactive
                  onNav={open}
                  onBack={() => open('kd-tasks')}
                  onDone={() => {
                    setKontakSelesai(true)
                    open('kd-tasks')
                  }}
                />
              )}
            </div>
          </PhoneFrame>
        </div>
      </main>
    </div>
  )
}
