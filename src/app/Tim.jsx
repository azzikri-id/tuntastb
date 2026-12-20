import { useCallback, useEffect, useState } from 'react'
import Icon from '../components/Icon'
import { ORANG } from '../data/orang'
import { Kolom } from './Isian'
import { GantiSandi, SaklarNotif } from './Pengaturan'
import { panggil } from './panggil'
import { NAMA_PERAN, statusAkun } from './teks'

const ICON_PERAN = { petugas_tb: 'calendar', dokter: 'stetoskop', kader: 'house' }

export function FormPuskesmas({ awal, tombol, onSimpan }) {
  const [f, setF] = useState({
    nama: awal.nama ?? '',
    kode: awal.kode ?? '',
    telepon: awal.telepon ?? '',
    jam: awal.jam || '08.00–12.00',
    desa: (awal.desa ?? []).join(', '),
  })
  const [galat, setGalat] = useState({})
  const [sibuk, setSibuk] = useState(false)
  const ubah = (k) => (e) => {
    setF((x) => ({ ...x, [k]: e.target.value }))
    setGalat({})
  }
  const kirim = async (e) => {
    e.preventDefault()
    setSibuk(true)
    try {
      await panggil('puskesmas', { ...f, desa: f.desa.split(/[,\n]/).map((d) => d.trim()).filter(Boolean) })
      await onSimpan()
    } catch (err) {
      setGalat(err.galat ?? { umum: err.message })
    }
    setSibuk(false)
  }
  return (
    <form className="na-form" onSubmit={kirim} noValidate>
      <Kolom label="Nama puskesmas" galat={galat.nama} lebar>
        <input value={f.nama} onChange={ubah('nama')} placeholder="Puskesmas Sukamaju" />
      </Kolom>
      <Kolom label="Kode singkat" galat={galat.kode} hint="2–5 huruf singkatan nama. Dipakai di nomor pasien, mis. TB-SKM-0001">
        <input value={f.kode} onChange={ubah('kode')} maxLength={5} placeholder="SKM" style={{ textTransform: 'uppercase' }} />
      </Kolom>
      <Kolom label="Jam loket TB" galat={galat.jam}>
        <input value={f.jam} onChange={ubah('jam')} placeholder="08.00–12.00" />
      </Kolom>
      <Kolom label="Telepon" galat={galat.telepon} hint="Boleh dikosongkan" lebar>
        <input value={f.telepon} onChange={ubah('telepon')} inputMode="tel" />
      </Kolom>
      <Kolom label="Desa di wilayah kerja" galat={galat.desa} hint="Pisahkan dengan koma" lebar>
        <input value={f.desa} onChange={ubah('desa')} placeholder="Sukamaju, Cibeureum, Cipadung" />
      </Kolom>
      {galat.umum && <p className="fm-error">{galat.umum}</p>}
      <button className="btn" disabled={sibuk}>
        {sibuk ? 'Menyimpan…' : tombol}
      </button>
    </form>
  )
}

const KOSONG = { nama: '', peran: 'kader', hp: '', wilayah: [] }

function TambahAnggota({ onKode, onSelesai }) {
  const [f, setF] = useState(KOSONG)
  const [galat, setGalat] = useState({})
  const [sibuk, setSibuk] = useState(false)
  const { desa } = ORANG.puskesmas
  const ubah = (k) => (e) => {
    setF((x) => ({ ...x, [k]: e.target.value }))
    setGalat({})
  }
  const pilihDesa = (d) => setF((x) => ({ ...x, wilayah: x.wilayah.includes(d) ? x.wilayah.filter((y) => y !== d) : [...x.wilayah, d] }))
  const kirim = async (e) => {
    e.preventDefault()
    setSibuk(true)
    try {
      onKode((await panggil('tim', f)).kode)
      setF(KOSONG)
      await onSelesai()
    } catch (err) {
      setGalat(err.galat ?? { umum: err.message })
    }
    setSibuk(false)
  }
  return (
    <form className="df-card na-form na-form--satu" onSubmit={kirim} noValidate>
      <h2>Tambah anggota</h2>
      <Kolom label="Peran">
        <select value={f.peran} onChange={ubah('peran')}>
          <option value="kader">Kader</option>
          <option value="dokter">Dokter</option>
          <option value="petugas_tb">Petugas TB</option>
        </select>
      </Kolom>
      <Kolom label="Nama" galat={galat.nama} hint={f.peran === 'dokter' ? 'Boleh dengan gelar, mis. dr. Hana' : undefined}>
        <input value={f.nama} onChange={ubah('nama')} autoComplete="off" />
      </Kolom>
      <Kolom label="Nomor HP" galat={galat.hp} hint="Dipakai untuk masuk">
        <input value={f.hp} onChange={ubah('hp')} inputMode="tel" autoComplete="off" />
      </Kolom>
      {f.peran === 'kader' && desa.length > 1 && (
        <div className="fm-field" role="group" aria-label="Desa yang dipegang">
          <span>Desa yang dipegang</span>
          <div className="na-pil">
            {desa.map((d) => (
              <button key={d} type="button" aria-pressed={f.wilayah.includes(d)} className={f.wilayah.includes(d) ? 'is-on' : ''} onClick={() => pilihDesa(d)}>
                {d}
              </button>
            ))}
          </div>
          <small>Kosongkan kalau memegang semua desa</small>
        </div>
      )}
      {galat.umum && <p className="fm-error">{galat.umum}</p>}
      <button className="btn" disabled={sibuk}>
        {sibuk ? 'Menyimpan…' : 'Tambah dan buat kode'}
      </button>
    </form>
  )
}

const AKSI = {
  kode: { alamat: 'akun/kode', awas: 'Kata sandi lama langsung tidak berlaku.', tombol: 'Buat kode baru' },
  cabut: { alamat: 'akun/nonaktif', awas: 'Akses langsung dicabut.', tombol: 'Cabut akses' },
}

function Anggota({ a, onJalankan }) {
  const [yakin, setYakin] = useState(null) // 'kode' | 'cabut'
  return (
    <li>
      <span className="st-avatar">
        <Icon name={ICON_PERAN[a.peran]} size={20} />
      </span>
      <span className="na-tim__siapa">
        <b>
          {a.nama} {a.saya && <em>kamu</em>}
        </b>
        <small>
          {NAMA_PERAN[a.peran]} · {a.hp}
          {a.peran === 'kader' && ` · ${a.wilayah.length ? a.wilayah.join(', ') : 'semua desa'}`}
        </small>
        <small className={a.aktif ? '' : 'is-tunggu'}>{statusAkun(a)}</small>
      </span>
      {!a.saya && (
        <span className="na-tim__aksi">
          {yakin ? (
            <>
              <small>{AKSI[yakin].awas}</small>
              <button
                className="btn btn--sm"
                onClick={() => {
                  setYakin(null)
                  onJalankan(a.id, AKSI[yakin].alamat)
                }}
              >
                {AKSI[yakin].tombol}
              </button>
              <button className="btn btn--sm btn--ghost" onClick={() => setYakin(null)}>
                Batal
              </button>
            </>
          ) : (
            <>
              <button className="na-tautan" onClick={() => setYakin('kode')}>
                Kode baru
              </button>
              <button className="na-tautan na-hapus" onClick={() => setYakin('cabut')}>
                Cabut akses
              </button>
            </>
          )}
        </span>
      )}
    </li>
  )
}

/** Anggota tim puskesmas dan profil puskesmasnya. */
export default function Tim({ onKode, onToast, onUbah }) {
  const [tim, setTim] = useState(null)
  const muat = useCallback(
    () =>
      panggil('tim')
        .then((r) => setTim(r.tim))
        .catch((e) => onToast(e.message)),
    [onToast],
  )
  useEffect(() => {
    muat()
  }, [muat])
  const jalankan = async (akunId, alamat) => {
    try {
      const { kode } = await panggil(alamat, { akunId })
      if (kode) onKode(kode)
      else onToast('Aksesnya sudah dicabut.')
      await muat()
    } catch (e) {
      onToast(e.message)
    }
  }
  return (
    <main className="st-page na-tim">
      <p className="st-date">{ORANG.puskesmas.nama}</p>
      <h1>Tim</h1>
      <div className="na-tim__grid">
        <section aria-label="Anggota tim">
          <ul className="na-tim__daftar">{tim ? tim.map((a) => <Anggota key={a.id} a={a} onJalankan={jalankan} />) : <li className="st-foot">Memuat…</li>}</ul>
          <details className="na-tim__pkm">
            <summary>Profil puskesmas</summary>
            <FormPuskesmas
              awal={ORANG.puskesmas}
              tombol="Simpan perubahan"
              onSimpan={async () => {
                await onUbah()
                onToast('Profil puskesmas disimpan.')
              }}
            />
          </details>
        </section>
        <TambahAnggota onKode={onKode} onSelesai={muat} />
      </div>
    </main>
  )
}

/** Akun petugas atau dokter yang sedang masuk. */
export function Akun({ kunciPush, onKeluar, onToast }) {
  const { saya, puskesmas } = ORANG
  const [ganti, setGanti] = useState(false)
  return (
    <main className="st-page na-akun">
      <p className="st-date">Akun</p>
      <h1>{saya.nama}</h1>
      <p className="na-akun__sub">
        {NAMA_PERAN[saya.peran]} · {puskesmas.nama} · {saya.hp}
      </p>
      <section className="df-card">
        <h2>Pemberitahuan</h2>
        <SaklarNotif kunciPush={kunciPush} tampilan="dasbor">
          {saya.peran === 'dokter' ? 'Kabari saat ada rujukan baru' : 'Kabari saat ada keluhan, pesan, atau laporan kader'}
        </SaklarNotif>
      </section>
      <section className="df-card">
        <h2>Kata sandi</h2>
        {ganti ? (
          <GantiSandi
            onBatal={() => setGanti(false)}
            onSelesai={(t) => {
              setGanti(false)
              onToast(t)
            }}
          />
        ) : (
          <button className="btn btn--sm btn--ghost" onClick={() => setGanti(true)}>
            Ganti kata sandi
          </button>
        )}
      </section>
      <button className="btn btn--ghost" onClick={onKeluar}>
        <Icon name="logout" size={16} /> Keluar
      </button>
    </main>
  )
}
