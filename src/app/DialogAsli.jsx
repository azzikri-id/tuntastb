import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import Dialog from '../staff/Dialog'
import { HUBUNGAN_PMO, tabletKdt } from '../data/aturan'
import { LAMA_OBAT } from '../data/peristiwa'
import { TODAY, fmtWithDay, parseDate, toISODate } from '../data/patients'
import { jadwalAmbilBerikut } from '../data/harian'
import { catat } from '../data/api'
import { ORANG, namaDepan } from '../data/orang'
import { Kolom } from './Isian'
import { panggil } from './panggil'

/** Dialog berisi formulir. kirim() boleh melempar galat per kolom; selain itu pesannya tampil di bawah. */
function DialogIsian({ kicker, judul, pengantar, tombol, bahaya, boleh = true, kirim, onClose, children }) {
  const [galat, setGalat] = useState({})
  const [sibuk, setSibuk] = useState(false)
  const kotak = useRef(null)
  useEffect(() => {
    ;(kotak.current?.querySelector('input:not([type=checkbox]), textarea, select') ?? kotak.current)?.focus()
    const on = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const simpan = async (e) => {
    e.preventDefault()
    setSibuk(true)
    setGalat({})
    try {
      await kirim()
    } catch (err) {
      setGalat(err.galat ?? { umum: err.message })
      setSibuk(false)
    }
  }
  return (
    <div className="st-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="st-dialog" role="dialog" aria-modal="true" aria-labelledby="isian-judul" onSubmit={simpan} ref={kotak} tabIndex={-1} noValidate>
        <header className="st-dialog__head">
          <div>
            <p className="st-dialog__kicker">{kicker}</p>
            <h2 id="isian-judul">{judul}</h2>
          </div>
          <button type="button" className="st-x" onClick={onClose} aria-label="Tutup">
            <Icon name="x" size={18} />
          </button>
        </header>
        {pengantar && <p className="st-dialog__why">{pengantar}</p>}
        {children && <div className="na-isian">{children(galat)}</div>}
        {galat.umum && (
          <p className="fm-error" role="alert">
            {galat.umum}
          </p>
        )}
        <footer className="st-dialog__foot">
          <button type="button" className="btn btn--sm btn--ghost" onClick={onClose}>
            Batal
          </button>
          <button className={`btn btn--sm ${bahaya ? 'na-bahaya' : ''}`} disabled={sibuk || !boleh}>
            {sibuk ? 'Menyimpan…' : tombol}
          </button>
        </footer>
      </form>
    </div>
  )
}

function AmbilObat({ p, onClose, onSimpan }) {
  const hariIni = toISODate(TODAY)
  const options = LAMA_OBAT.map((hari) => ({
    code: hari,
    icon: 'pill',
    label: `Obat untuk ${hari} hari`,
    sub: `Ambil lagi ${fmtWithDay(parseDate(jadwalAmbilBerikut({ jadwalLama: toISODate(p.nextPickup), tanggal: hariIni, hari })))}`,
  }))
  const [pick, setPick] = useState(p.phase === 'intensif' ? 1 : 2)
  const [sibuk, setSibuk] = useState(false)
  return (
    <Dialog
      kicker="Catat ambil obat"
      judul={p.name}
      pengantar={
        <>
          Jadwalnya <b>{fmtWithDay(p.nextPickup)}</b>
          {p.pickupLate ? `, terlambat ${p.pickupLate} hari` : ''}. {tabletKdt(p.weight) ?? 4} tablet per hari.
        </>
      }
      options={options}
      pick={pick}
      onPick={setPick}
      onClose={onClose}
      sibuk={sibuk}
      onSimpan={async () => {
        setSibuk(true)
        await onSimpan(() => catat(p.id, 'ambil', { hari: options[pick].code }), `${p.name} mengambil obat untuk ${options[pick].code} hari.`)
        setSibuk(false)
      }}
    />
  )
}

function UbahData({ p, kirim, onClose }) {
  const [f, setF] = useState({ beratBadan: String(p.weight ?? ''), desa: p.desa, rt: p.rt, setujuVideo: p.consent !== false })
  const ubah = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const tablet = tabletKdt(Number(f.beratBadan))
  return (
    <DialogIsian
      kicker="Ubah data"
      judul={p.name}
      tombol="Simpan"
      onClose={onClose}
      kirim={() => kirim(() => panggil('pasien/ubah', { pasienId: p.id, ...f, beratBadan: Number(f.beratBadan) }), `Data ${p.name} disimpan.`)}
    >
      {(galat) => (
        <>
          <Kolom label="Berat badan (kg)" galat={galat.beratBadan} hint={tablet ? `KDT ${tablet} tablet per hari` : undefined}>
            <input value={f.beratBadan} onChange={ubah('beratBadan')} inputMode="numeric" maxLength={3} />
          </Kolom>
          <Kolom label="Desa" galat={galat.desa}>
            <select value={f.desa} onChange={ubah('desa')}>
              {[...new Set([p.desa, ...ORANG.puskesmas.desa])].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Kolom>
          <Kolom label="RT" galat={galat.rt}>
            <input value={f.rt} onChange={ubah('rt')} inputMode="numeric" maxLength={3} />
          </Kolom>
          <label className="fm-check na-penuh">
            <input type="checkbox" checked={f.setujuVideo} onChange={ubah('setujuVideo')} />
            <span className="fm-box">
              <Icon name="check" size={13} stroke={3} />
            </span>
            <span>
              Pasien setuju merekam video
              <small>Kalau dicabut, dosis cukup dikonfirmasi PMO.</small>
            </span>
          </label>
          {galat.setujuVideo && <small className="fm-error na-penuh">{galat.setujuVideo}</small>}
        </>
      )}
    </DialogIsian>
  )
}

function GantiPmo({ p, kirim, onClose, onKode }) {
  const [f, setF] = useState({ nama: '', hubungan: '', telepon: '' })
  const ubah = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  return (
    <DialogIsian
      kicker={p.pmo ? 'Ganti PMO' : 'Tunjuk PMO'}
      judul={p.name}
      pengantar={p.pmo ? `Akses ${p.pmo.name} langsung dicabut begitu disimpan.` : 'Pilih orang yang tinggal serumah atau bertemu pasien setiap hari.'}
      tombol="Simpan"
      onClose={onClose}
      kirim={() =>
        kirim(async () => {
          const { kode } = await panggil('pasien/pmo', { pasienId: p.id, ...f })
          if (kode.length) onKode(kode)
        }, `${f.nama} tercatat sebagai PMO ${p.name}.`)
      }
    >
      {(galat) => (
        <>
          <Kolom label="Nama" galat={galat.nama}>
            <input value={f.nama} onChange={ubah('nama')} autoComplete="off" />
          </Kolom>
          <Kolom label="Hubungan" galat={galat.hubungan}>
            <select value={f.hubungan} onChange={ubah('hubungan')}>
              <option value="">Pilih</option>
              {HUBUNGAN_PMO.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </Kolom>
          <Kolom label="Nomor HP" galat={galat.telepon} hint="Kosongkan kalau tidak memakai aplikasi">
            <input value={f.telepon} onChange={ubah('telepon')} inputMode="tel" autoComplete="off" />
          </Kolom>
        </>
      )}
    </DialogIsian>
  )
}

function BukaLagi({ p, kirim, onClose }) {
  const [catatan, setCatatan] = useState('')
  return (
    <DialogIsian
      kicker="Buka lagi pengobatan"
      judul={p.name}
      pengantar="Pasien kembali ke antrean harian. Alasannya tersimpan di riwayat."
      tombol="Buka lagi"
      boleh={catatan.trim().length >= 3}
      onClose={onClose}
      kirim={() => kirim(() => catat(p.id, 'buka', { catatan }), `Pengobatan ${p.name} dibuka lagi.`)}
    >
      {() => (
        <label className="st-note na-penuh">
          <span>Alasan</span>
          <textarea rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={500} placeholder="Mis. salah pilih pasien" />
        </label>
      )}
    </DialogIsian>
  )
}

function KodeBaru({ akun, kirim, onClose, onKode }) {
  return (
    <DialogIsian
      kicker="Kode masuk baru"
      judul={akun.nama}
      pengantar={
        akun.aktif
          ? `Dipakai kalau lupa PIN atau ganti HP. ${namaDepan(akun.nama)} langsung keluar dari HP yang sekarang dan PIN lamanya tidak berlaku.`
          : 'Kode yang lama tidak berlaku lagi.'
      }
      tombol="Buat kode"
      onClose={onClose}
      kirim={() => kirim(async () => onKode((await panggil('akun/kode', { akunId: akun.id })).kode))}
    />
  )
}

function Hapus({ p, kirim, onClose }) {
  return (
    <DialogIsian
      kicker="Hapus pendaftaran"
      judul={p.name}
      pengantar="Semua catatan, akun, dan video pasien ini dihapus permanen. Hanya untuk pendaftaran yang keliru; pengobatan yang selesai atau berhenti dicatat lewat “Tutup pengobatan”."
      tombol="Hapus permanen"
      bahaya
      onClose={onClose}
      kirim={() =>
        kirim(async () => {
          await panggil('pasien/hapus', { pasienId: p.id })
          window.location.hash = '/petugas'
        }, `Pendaftaran ${p.name} dihapus.`)
      }
    />
  )
}

/** Semua dialog yang hanya ada di sistem asli. isi: { jenis, akun } untuk 'akses', selain itu nama jenisnya. */
export default function DialogAsli({ jenis, isi, patient: p, onClose, onSimpan, onKode }) {
  // galat per kolom harus sampai ke formulir, jadi permintaannya dijalankan dulu sebelum onSimpan memuat ulang data
  const kirim = async (permintaan, pesan) => {
    await permintaan()
    await onSimpan(async () => {}, pesan)
  }
  const Isi = { ambil: AmbilObat, ubah: UbahData, pmo: GantiPmo, buka: BukaLagi, akses: KodeBaru, hapus: Hapus }[jenis]
  return <Isi {...{ p, onClose, onKode, kirim, onSimpan }} akun={isi.akun} />
}
