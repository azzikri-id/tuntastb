import PatientHome from '../screens/PatientHome'
import PatientReminder from '../screens/PatientReminder'
import RecordScreen from '../screens/RecordScreen'
import Milestone, { Tuntas } from '../screens/Milestone'
import PatientHistory from '../screens/PatientHistory'
import SideEffectReport from '../screens/SideEffectReport'
import { Kabar, Pesan } from '../screens/PatientInbox'
import { Jadwal, Panduan } from '../screens/PatientPlan'
import { AkunKader, AkunPasien, AkunPmo } from '../screens/AccountScreens'
import { PmoConfirm, PmoHome } from '../screens/PmoScreens'
import { KaderContacts, KaderRiwayat, KaderTasks, KaderVisit, KontakKosong, laporanKader } from '../screens/KaderScreens'

/** Kabar yang membuat titik di lonceng menyala, menurut aplikasinya. */
export const KABAR_BARU = {
  pasien: (e) =>
    ['dokter', 'tindakan', 'dahak'].includes(e.jenis) || (e.jenis === 'dosis' && e.keputusan) || (e.jenis === 'pesan' && e.dari === 'petugas'),
  pmo: (e) => ['keluhan', 'dokter'].includes(e.jenis),
}

/**
 * Satu layar aplikasi HP (pasien, PMO, atau kader). Dipakai bersama oleh demo (di dalam bingkai HP)
 * dan sistem asli (satu layar penuh), jadi yang dicoba di demo sama dengan yang dipakai sungguhan.
 *
 * p: pasien pemilik HP atau yang didampingi. list: semua pasien (kader). tugas: hasil susunTugas (kader).
 * simpan(pasienId, jenis, data) mengembalikan false kalau gagal.
 * asli: { Rekam, onIngatkan, tambahan, onKeluar }, hanya di sistem asli.
 */
export default function LayarHp({ screen, p, list = [], tugas, pilih, setPilih, adaKabar, draf, setDraf, luring, besar, onBesar, siap, open, simpan, asli }) {
  const umum = { interactive: true, onNav: open }
  const kirim = (jenis) => (data) => simpan(p.id, jenis, data)
  const ke = (id) => () => open(id)
  // tujuan kader: pasien yang dipilih, atau yang paling atas di daftar
  const tujuan = (daftar) => (daftar.find((t) => t.p.id === pilih) ?? daftar[0])?.p
  const buka = (layar) => (id) => {
    setPilih(id)
    open(layar)
  }
  const akun = { tambahan: asli?.tambahan, onKeluar: asli?.onKeluar, ...umum }

  switch (screen) {
    /* ---------- pasien ---------- */
    case 'ingat':
      return <PatientReminder p={p} onRecord={ke('rec')} {...umum} />
    case 'rec': {
      const Rekam = asli?.Rekam ?? RecordScreen
      return (
        <Rekam
          p={p}
          interactive
          luring={luring}
          onClose={ke('home')}
          onKirim={(video) => simpan(p.id, 'dosis', { cara: 'video', ...video })}
          onSent={ke('home')}
        />
      )
    }
    case 'riwayat':
      return <PatientHistory p={p} {...umum} />
    case 'keluhan':
      return <SideEffectReport p={p} luring={luring} onKirim={kirim('keluhan')} {...umum} />
    case 'kabar':
      return <Kabar p={p} {...umum} />
    case 'pesan':
      return <Pesan p={p} draf={draf} luring={luring} onKirim={kirim('pesan')} {...umum} />
    case 'jadwal':
      return (
        <Jadwal
          p={p}
          onTanya={(teks) => {
            open('pesan')
            setDraf(teks)
          }}
          {...umum}
        />
      )
    case 'panduan':
      return <Panduan p={p} {...umum} />
    case 'akun':
      return <AkunPasien p={p} besar={besar} onBesar={onBesar} onPengingat={kirim('pengingat')} {...akun} />
    case 'ms':
      return <Milestone p={p} interactive onSelesai={ke('home')} />
    case 'tuntas':
      return <Tuntas p={p} interactive onSelesai={ke('home')} />

    /* ---------- PMO ---------- */
    case 'pmo-home':
      return <PmoHome p={p} adaKabar={adaKabar} onConfirm={ke('pmo-confirm')} onIngatkan={asli?.onIngatkan} {...umum} />
    case 'pmo-confirm':
      return (
        <PmoConfirm
          p={p}
          interactive
          onCancel={ke('pmo-home')}
          onDone={async (data) => {
            if (await simpan(p.id, 'dosis', data)) open('pmo-home')
          }}
        />
      )
    case 'pmo-kabar':
      return <Kabar p={p} pmo {...umum} />
    case 'pmo-riwayat':
      return <PatientHistory p={p} pmo {...umum} />
    case 'pmo-panduan':
      return <Panduan p={p} pmo {...umum} />
    case 'pmo-akun':
      return <AkunPmo p={p} {...akun} />

    /* ---------- kader ---------- */
    case 'kd-tasks':
      return <KaderTasks tugas={tugas} onOpen={buka('kd-visit')} onContacts={buka('kd-contacts')} {...umum} />
    case 'kd-visit': {
      const t = tujuan(tugas.kunjungan)
      if (!t) return <KaderTasks tugas={tugas} onOpen={buka('kd-visit')} onContacts={buka('kd-contacts')} {...umum} />
      return (
        <KaderVisit
          key={`${siap}${t.id}`}
          p={t}
          interactive
          onBack={ke('kd-tasks')}
          onKirim={async (data) => {
            if (await simpan(t.id, 'kunjungan', data)) open('kd-tasks')
          }}
        />
      )
    }
    case 'kd-contacts': {
      const t = tujuan(tugas.keluarga)
      if (!t) return <KontakKosong {...umum} />
      return (
        <KaderContacts
          key={`${siap}${t.id}`}
          p={t}
          onBack={ke('kd-tasks')}
          onKirim={async (data) => {
            if (await simpan(t.id, 'skrining', data)) open('kd-tasks')
          }}
          {...umum}
        />
      )
    }
    case 'kd-riwayat':
      return <KaderRiwayat laporan={laporanKader(list)} {...umum} />
    case 'kd-akun':
      return <AkunKader jumlah={laporanKader(list).length} {...akun} />

    default:
      return <PatientHome p={p} adaKabar={adaKabar} onRecord={ke('rec')} {...umum} />
  }
}
