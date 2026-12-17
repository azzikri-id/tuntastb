import { useState } from 'react'
import Dialog from './Dialog'
import { BULAN_DAHAK, HASIL_AKHIR, syaratAkhir, syaratDahak } from '../data/peristiwa'
import { TOTAL_DAYS } from '../data/patients'

/** Mencatat hasil cek dahak. onSave({ bulan, hasil }) boleh async. */
export function CatatDahak({ patient: p, onClose, onSave }) {
  const syarat = syaratDahak(p.day)
  const options = [2, 5, 6].map((bulan) => {
    const ada = p.dahak.find((d) => d.bulan === bulan)
    return {
      code: bulan,
      icon: 'flask',
      label: `Dahak ${BULAN_DAHAK[bulan]}`,
      sub: ada ? `Sudah tercatat: ${ada.hasil}. Simpan lagi untuk mengoreksi.` : 'Belum ada hasil',
      kunci: syarat[bulan],
    }
  })
  // default: bulan pertama yang sudah waktunya dan belum ada hasilnya
  const [pick, setPick] = useState(() => {
    const belum = options.findIndex((o) => !o.kunci && !p.dahak.some((d) => d.bulan === o.code))
    return belum >= 0 ? belum : options.findLastIndex((o) => !o.kunci)
  })
  const [hasil, setHasil] = useState(null)
  const [sibuk, setSibuk] = useState(false)
  const simpan = async () => {
    if (!hasil) return
    setSibuk(true)
    await onSave({ bulan: options[pick].code, hasil })
    setSibuk(false)
  }

  return (
    <Dialog
      kicker="Catat hasil dahak"
      judul={p.name}
      pengantar={
        <>
          Hari ke-{p.day}, fase {p.phase}. Hasil positif otomatis masuk antrean dokter.
        </>
      }
      options={options}
      pick={pick}
      onPick={setPick}
      onClose={onClose}
      onSimpan={simpan}
      sibuk={sibuk || !hasil}
      simpanLabel="Simpan hasil"
    >
      <div className="st-hasil" role="radiogroup" aria-label="Hasil">
        {[
          ['negatif', 'Negatif', 'Kuman tidak ditemukan'],
          ['positif', 'Positif', 'Kuman masih ada'],
        ].map(([kode, label, sub]) => (
          <button key={kode} role="radio" aria-checked={hasil === kode} className={`is-${kode} ${hasil === kode ? 'is-on' : ''}`} onClick={() => setHasil(kode)}>
            <b>{label}</b>
            <small>{sub}</small>
          </button>
        ))}
      </div>
    </Dialog>
  )
}

const ICON_AKHIR = { sembuh: 'check', lengkap: 'pill', gagal: 'flag', putus: 'x', pindah: 'arrow', meninggal: 'user' }

/** Menutup pengobatan dengan hasil akhir sesuai definisi program TBC. onSave({ hasil }) boleh async. */
export function TutupPengobatan({ patient: p, onClose, onSave }) {
  const syarat = syaratAkhir({ hari: p.day, dahak: p.dahak, klinis: p.testBasis === 'klinis' })
  const options = Object.entries(HASIL_AKHIR).map(([code, h]) => ({ code, icon: ICON_AKHIR[code], label: h.label, sub: h.sub, kunci: syarat[code] }))
  const [pick, setPick] = useState(() => {
    const i = options.findIndex((o) => !o.kunci)
    return p.day >= TOTAL_DAYS && i < 2 ? i : null
  })
  const [sibuk, setSibuk] = useState(false)
  const simpan = async () => {
    setSibuk(true)
    await onSave({ hasil: options[pick].code })
    setSibuk(false)
  }
  return (
    <Dialog
      kicker="Tutup pengobatan"
      judul={p.name}
      pengantar={
        <>
          Hari ke-{p.day} dari {TOTAL_DAYS}. Dahak:{' '}
          {p.dahak.length ? p.dahak.map((d) => `${BULAN_DAHAK[d.bulan]} ${d.hasil}`).join(', ') : 'belum ada hasil'}. Pasien keluar dari antrean harian.
        </>
      }
      options={options}
      pick={pick}
      onPick={setPick}
      onClose={onClose}
      onSimpan={simpan}
      sibuk={sibuk}
      simpanLabel="Tutup pengobatan"
    />
  )
}
