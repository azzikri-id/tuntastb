import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '../components/Icon'
import LayarHp, { KABAR_BARU } from '../pages/LayarHp'
import { susunTugas } from '../screens/KaderScreens'
import { arahan } from '../screens/PatientHome'
import { INTENSIVE_DAYS, STRIP_DAYS } from '../data/patients'
import { HASIL_AKHIR } from '../data/peristiwa'
import { sebutPasien } from '../data/orang'
import { isiAntrean, kirimAntrean } from './antrean'
import { catatHp, dataTersimpan, denganAntrean, klien, muatHp } from './klien'
import { panggil } from './panggil'
import { PengaturanHp } from './Pengaturan'
import RekamKamera from './RekamKamera'

const AWAL = { pasien: 'home', pmo: 'pmo-home', kader: 'kd-tasks' }
const LAYAR = {
  pasien: ['home', 'rec', 'riwayat', 'keluhan', 'kabar', 'pesan', 'jadwal', 'panduan', 'akun', 'ms', 'tuntas'],
  pmo: ['pmo-home', 'pmo-confirm', 'pmo-kabar', 'pmo-riwayat', 'pmo-panduan', 'pmo-akun'],
  kader: ['kd-tasks', 'kd-visit', 'kd-contacts', 'kd-riwayat', 'kd-akun'],
}
// layar sekali jalan: sesudah selesai, tombol Kembali di HP tidak membukanya lagi
const SEKALI = ['rec', 'pmo-confirm', 'kd-visit', 'ms', 'tuntas']
const TEKS_NOTIF = {
  pasien: 'Pengingat dan kabar dari puskesmas',
  pmo: 'Kabari saya kalau ada yang perlu dibantu',
  kader: 'Kabari saya kalau ada tugas baru',
}

const ingatan = (kunci, awal) => {
  try {
    return JSON.parse(localStorage.getItem(kunci)) ?? awal
  } catch {
    return awal
  }
}
const ingat = (kunci, isi) => {
  try {
    localStorage.setItem(kunci, JSON.stringify(isi))
  } catch {
    /* berlaku sampai halaman ditutup */
  }
}
const tanda = (e) => `${e.jenis}|${e.at}|${e.keputusan ?? ''}`

/** Boleh merekam sekarang? Hanya kalau dosis hari ini memang belum masuk dan obatnya tidak sedang ditahan. */
const bolehRekam = (p) => p.consent !== false && p.strip[STRIP_DAYS - 1] === 't' && !arahan(p)?.tahan

/** Aplikasi HP sungguhan: satu layar penuh, bisa dipasang di layar utama, dan tetap bisa dipakai tanpa sinyal. */
export default function HpNyata({ saya, kunciPush, query, onKeluar }) {
  const { peran } = saya
  const awal = AWAL[peran]
  const [list, setList] = useState(dataTersimpan)
  const [antre, setAntre] = useState([])
  const [luring, setLuring] = useState(navigator.onLine === false)
  const [pesan, setPesan] = useState(null) // { teks, galat }
  const [pilih, setPilih] = useState(null)
  const [draf, setDraf] = useState('')
  const [besar, setBesar] = useState(() => localStorage.getItem('tuntastb-huruf') === 'besar')
  const [dilihat, setDilihat] = useState(() => ingatan('ttb-dilihat', []))

  let layar = LAYAR[peran].includes(query.layar) ? query.layar : awal
  if (layar === 'kd-visit' && !pilih) layar = awal // dibuka ulang tanpa pilihan: jangan menebak pasiennya

  const open = useCallback(
    (id) => {
      const alamat = id === awal ? `#/${peran}` : `#/${peran}?layar=${id}`
      setDraf('')
      if (SEKALI.includes(layar)) window.location.replace(alamat)
      else window.location.hash = alamat
    },
    [awal, peran, layar],
  )

  const muat = useCallback(async () => {
    try {
      setList(await muatHp())
      setLuring(false)
    } catch (e) {
      if (e.status === 0) setLuring(true)
      else if (e.status !== 401) setPesan({ teks: e.message, galat: true })
    }
    setAntre((await isiAntrean()).filter((x) => x.akunId === saya.id))
  }, [saya.id])

  const kirimSisa = useCallback(async () => {
    const { terkirim, ditolak } = await kirimAntrean(saya.id)
    if (ditolak.size) setPesan({ teks: [...ditolak.values()][0], galat: true })
    else if (terkirim) setPesan({ teks: `${terkirim} catatan yang tertunda sudah terkirim.` })
    await muat()
  }, [saya.id, muat])

  useEffect(() => {
    kirimSisa()
    const berhenti = klien.dengarkan(kirimSisa)
    const putus = () => setLuring(true)
    const dariSw = (e) => e.data?.antrean && muat()
    window.addEventListener('offline', putus)
    window.addEventListener('online', kirimSisa)
    navigator.serviceWorker?.addEventListener('message', dariSw)
    return () => {
      berhenti()
      window.removeEventListener('offline', putus)
      window.removeEventListener('online', kirimSisa)
      navigator.serviceWorker?.removeEventListener('message', dariSw)
    }
  }, [kirimSisa, muat])

  // server sempat bermasalah padahal sinyal ada: coba lagi tiap menit
  const perluKirim = antre.length > 0 && !luring
  useEffect(() => {
    if (!perluKirim) return
    const id = setInterval(kirimSisa, 60000)
    return () => clearInterval(id)
  }, [perluKirim, kirimSisa])

  useEffect(() => {
    if (!pesan) return
    const id = setTimeout(() => setPesan(null), 5000)
    return () => clearTimeout(id)
  }, [pesan])

  const kini = useMemo(() => denganAntrean(list ?? [], antre), [list, antre])
  const p = kini[0]
  const tugas = useMemo(() => (peran === 'kader' ? susunTugas(kini) : null), [peran, kini])

  /* ---------- kabar yang belum dibaca ---------- */
  const kabar = p && KABAR_BARU[peran] ? p.events.filter(KABAR_BARU[peran]).map(tanda) : []
  const adaKabar = kabar.some((t) => !dilihat.includes(t))
  const bacaKabar = layar === 'kabar' || layar === 'pmo-kabar'
  useEffect(() => {
    if (!bacaKabar || !adaKabar) return
    setDilihat(kabar)
    ingat('ttb-dilihat', kabar)
  })

  /* ---------- momen yang muncul sekali: fase intensif selesai, pengobatan tuntas ---------- */
  const momen =
    peran !== 'pasien' || !p ? null : p.akhir ? (HASIL_AKHIR[p.akhir.hasil].baik ? 'tuntas' : null) : p.day > INTENSIVE_DAYS && p.day <= INTENSIVE_DAYS + 14 ? 'ms' : null
  useEffect(() => {
    if (!momen || layar !== awal) return
    const sudah = ingatan('ttb-momen', [])
    if (sudah.includes(momen)) return
    ingat('ttb-momen', [...sudah, momen])
    open(momen)
  }, [momen, layar, awal, open])

  // dibuka dari pemberitahuan lama, padahal dosisnya sudah tercatat
  const siap = Boolean(list)
  useEffect(() => {
    if (siap && layar === 'rec' && p && !bolehRekam(p)) open(awal)
    // hanya diperiksa saat layarnya dibuka, bukan sesudah videonya terkirim
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layar, siap])

  const simpan = async (pasienId, jenis, data) => {
    setPesan(null)
    try {
      const hasil = await catatHp(saya.id, pasienId, jenis, data)
      await muat()
      return hasil
    } catch (e) {
      setPesan({ teks: e.message, galat: true })
      await muat()
      return false
    }
  }
  const ubahHuruf = (v) => {
    setBesar(v)
    try {
      localStorage.setItem('tuntastb-huruf', v ? 'besar' : 'biasa')
    } catch {
      /* berlaku sampai halaman ditutup */
    }
  }
  const onIngatkan = async () => {
    try {
      const { terkirim } = await panggil('ingatkan', {})
      if (!terkirim) setPesan({ teks: `${sebutPasien(p)} belum menyalakan pemberitahuan. Telepon atau temui langsung, ya.` })
      return terkirim
    } catch (e) {
      setPesan({ teks: e.message, galat: true })
      return false
    }
  }
  const keluar = () => {
    const n = antre.length
    if (n && !window.confirm(`Masih ada ${n} catatan yang belum terkirim dan akan hilang. Tetap keluar?`)) return
    onKeluar()
  }

  return (
    <div className="hp-nyata">
      {(luring || antre.length > 0) && (
        <p className="hp-pita" role="status">
          <Icon name="wifi" size={14} /> {luring ? 'Tanpa sinyal' : 'Mengirim'}
          {antre.length > 0 && `, ${antre.length} catatan menunggu dikirim`}
        </p>
      )}
      <div className={`hp-layar ${besar && peran === 'pasien' ? 'is-besar' : ''}`} key={layar}>
        {!siap || (peran !== 'kader' && !p) ? (
          <div className="hp-kosong">
            <p>{luring ? 'Belum ada data tersimpan di HP ini. Sambungkan internet sebentar.' : siap ? 'Data pengobatanmu tidak ditemukan. Hubungi petugas puskesmas.' : 'Memuat…'}</p>
            {luring && (
              <button className="ph-btn" onClick={muat}>
                Coba lagi
              </button>
            )}
            {siap && !luring && (
              <button className="ph-link" onClick={keluar}>
                Keluar
              </button>
            )}
          </div>
        ) : (
          <LayarHp
            {...{ screen: layar, p, list: kini, tugas, pilih, setPilih, adaKabar, draf, setDraf, luring, besar, siap, open, simpan }}
            onBesar={ubahHuruf}
            asli={{
              Rekam: RekamKamera,
              onIngatkan,
              onKeluar: keluar,
              tambahan: <PengaturanHp kunciPush={kunciPush} teksNotif={TEKS_NOTIF[peran]} onPesan={(teks) => setPesan({ teks })} />,
            }}
          />
        )}
      </div>
      {pesan && (
        <p className={`hp-pesan ${pesan.galat ? 'is-galat' : ''}`} role={pesan.galat ? 'alert' : 'status'}>
          {pesan.teks}
        </p>
      )}
    </div>
  )
}
