import { useState } from 'react'
import Dialog from './Dialog'
import { TINDAKAN_PETUGAS } from '../data/peristiwa'
import { ORANG } from '../data/orang'

/** Catat tindak lanjut petugas. onSave(kode, catatan) boleh async. */
export default function FollowUp({ patient: p, onClose, onSave }) {
  const options = [
    { code: 'telepon', icon: 'phone', sub: p.phone || 'Pasien tidak punya HP' },
    p.pmo
      ? { code: 'hubungi_pmo', icon: 'people', sub: `${p.pmo.name} (${p.pmo.rel})` }
      : { code: 'tunjuk_pmo', icon: 'people', sub: 'Belum ada pendamping' },
    { code: 'kunjungan_rumah', icon: 'house', sub: `Kader ${p.desa}, masuk ke tugasnya hari ini` },
    { code: 'rujuk_dokter', icon: 'stetoskop', sub: `${ORANG.dokter.panggil} · Poli TB` },
  ].map((o) => ({ ...o, label: TINDAKAN_PETUGAS[o.code] }))
  // dahak positif atau keluhan berat yang belum diputuskan dokter: sarankan rujuk
  const [pick, setPick] = useState(p.rujukan && !p.rujukan.selesai && !p.rujukan.dasar ? 3 : 0)
  const [note, setNote] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const simpan = async () => {
    setSibuk(true)
    await onSave(options[pick].code, note)
    setSibuk(false)
  }

  return (
    <Dialog
      kicker="Catat tindak lanjut"
      judul={p.name}
      pengantar={
        <>
          Alasan utama: <b>{p.reasons[0].text}</b>
        </>
      }
      options={options}
      pick={pick}
      onPick={setPick}
      onClose={onClose}
      onSimpan={simpan}
      sibuk={sibuk}
    >
      <label className="st-note">
        <span>Catatan (opsional){options[pick].code === 'kunjungan_rumah' && ', dibaca kader'}</span>
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          placeholder="Mis. pasien sedang ke luar kota, minta PMO ingatkan setiap pagi"
        />
      </label>
    </Dialog>
  )
}
