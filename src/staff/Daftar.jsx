import { useState } from 'react'
import Icon from '../components/Icon'
import { TODAY, TOTAL_DAYS, INTENSIVE_DAYS, TIER_LABEL, addDays, fmtWithDay, parseDate, tierOf, toISODate } from '../data/patients'
import { jadwalAmbilAwal, jarakHari } from '../data/harian'
import { ORANG } from '../data/orang'
import { HASIL_TES, HUBUNGAN_PMO, JADWAL_AWAL, cekPendaftaran, faktorAwal, tabletKdt } from '../data/aturan'

const KOSONG = {
  nama: '',
  nik: '',
  umur: '',
  jenisKelamin: '',
  desa: '',
  rt: '',
  telepon: '',
  hasilTes: '',
  beratBadan: '',
  adaPmo: true,
  pmoNama: '',
  pmoHubungan: '',
  pmoTelepon: '',
  setujuVideo: false,
  mulai: '', // sistem asli: kosong = hari ini
}
const CONTOH = {
  nama: 'Ratih Puspitasari',
  nik: '3204010101900001',
  umur: '36',
  jenisKelamin: 'P',
  desa: 'Cipadung',
  rt: '04',
  telepon: '0812 3456 7890',
  hasilTes: 'tcm',
  beratBadan: '52',
  adaPmo: true,
  pmoNama: 'Hendra',
  pmoHubungan: 'suami',
  pmoTelepon: '0812 9876 5432',
  setujuVideo: true,
}

const angka = (s) => (String(s).trim() === '' ? NaN : Number(s))
function muatan(f) {
  return {
    nama: f.nama,
    umur: angka(f.umur),
    jenisKelamin: f.jenisKelamin,
    desa: f.desa,
    rt: f.rt.trim(),
    telepon: f.telepon,
    hasilTes: f.hasilTes,
    beratBadan: angka(f.beratBadan),
    pmo: f.adaPmo ? { nama: f.pmoNama, hubungan: f.pmoHubungan, telepon: f.pmoTelepon || undefined } : null,
    setujuVideo: f.setujuVideo,
    ...(ORANG.nyata && { mulai: f.mulai || toISODate(TODAY) }),
  }
}

function Kolom({ label, galat, hint, children, wide }) {
  return (
    <label className={`fm-field ${wide ? 'fm-field--wide' : ''} ${galat ? 'is-bad' : ''}`}>
      <span>{label}</span>
      {children}
      {galat ? <small className="fm-error">{galat}</small> : hint ? <small>{hint}</small> : null}
    </label>
  )
}

/** Pendaftaran pasien baru oleh petugas TB: identitas, diagnosis, PMO, dan persetujuan video. */
export default function Daftar({ sumber, onSubmit }) {
  const [f, setF] = useState(KOSONG)
  const [coba, setCoba] = useState(false)
  const [kirim, setKirim] = useState(false)
  const [galatServer, setGalatServer] = useState(null)
  const ubah = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setF((x) => ({ ...x, [k]: v }))
    setGalatServer(null)
  }

  const data = muatan(f)
  const asli = ORANG.nyata
  const desa = ORANG.puskesmas.desa
  const galat = { ...cekPendaftaran(data, asli ? { desa, hariIni: toISODate(TODAY) } : null) }
  // NIK tidak diminta di sistem asli: belum tersambung ke SITB, jadi belum ada gunanya disimpan
  if (!asli && f.nik && !/^\d{16}$/.test(f.nik.replace(/\s/g, ''))) galat.nik = 'NIK 16 angka.'
  if (!asli && !f.nik) galat.nik = 'Isi NIK.'
  const tampil = { ...(coba && galat), ...galatServer?.galat }

  const tablet = tabletKdt(data.beratBadan)
  const faktor = faktorAwal({ adaPmo: f.adaPmo, setujuVideo: f.setujuVideo })
  const skor = faktor.reduce((s, x) => s + x.pts, 0)
  const tier = tierOf(skor)
  const hariIni = toISODate(TODAY)
  const mulaiIso = data.mulai && !galat.mulai ? data.mulai : hariIni
  const mulai = parseDate(mulaiIso)
  const ambil = asli ? parseDate(jadwalAmbilAwal(mulaiIso, hariIni)) : addDays(TODAY, JADWAL_AWAL.ambilObat)
  const hariKe = jarakHari(mulaiIso, hariIni) + 1
  const jadwal = [
    ['Mulai minum obat', mulai, hariKe === 1 ? 'hari ini' : `hari ini hari ke-${hariKe}`],
    ['Ambil obat berikutnya', ambil, `hari ke-${jarakHari(mulaiIso, toISODate(ambil)) + 1}`],
    ['Cek dahak, masuk fase lanjutan', addDays(mulai, INTENSIVE_DAYS - 1), `hari ke-${INTENSIVE_DAYS}`],
    ['Cek dahak bulan ke-5', addDays(mulai, 149), 'hari ke-150'],
    ['Selesai pengobatan', addDays(mulai, TOTAL_DAYS - 1), `hari ke-${TOTAL_DAYS}`],
  ].filter(([, d], i) => i === 0 || d >= TODAY)

  const simpan = async (e) => {
    e.preventDefault()
    setCoba(true)
    setGalatServer(null)
    if (Object.keys(galat).length) {
      document.querySelector('.fm-field.is-bad input, .fm-field.is-bad select')?.focus()
      return
    }
    setKirim(true)
    try {
      await onSubmit(data)
    } catch (err) {
      setGalatServer(err)
      setKirim(false)
    }
  }

  return (
    <main className="st-page df">
      <header className="df-head">
        <div>
          <p className="st-date">Pasien baru · {fmtWithDay(TODAY)}</p>
          <h1>Daftarkan pasien</h1>
        </div>
        {!asli && (
          <button type="button" className="btn btn--sm btn--ghost" onClick={() => setF(CONTOH)}>
            Isi data contoh
          </button>
        )}
      </header>
      <p className="df-warn">
        <Icon name="lock" size={16} />{' '}
        {asli
          ? 'Masih tahap uji coba: pakai data orang yang tahu dan setuju ikut mencoba, bukan pasien sungguhan. Sesudah disimpan, muncul kode masuk untuk pasien dan PMO.'
          : 'Demo publik: gunakan data fiktif. NIK hanya diperiksa formatnya dan tidak disimpan, nomor HP disimpan dalam bentuk tersamar.'}
      </p>

      <div className="df-grid">
        <form className="df-form" onSubmit={simpan} noValidate>
          <fieldset className="df-card">
            <legend>
              <span>1</span> Identitas
            </legend>
            <div className="df-row">
              <Kolom label="Nama lengkap" galat={tampil.nama} wide>
                <input value={f.nama} onChange={ubah('nama')} autoComplete="off" />
              </Kolom>
              {!asli && (
                <Kolom label="NIK" galat={tampil.nik}>
                  <input value={f.nik} onChange={ubah('nik')} inputMode="numeric" maxLength={19} autoComplete="off" />
                </Kolom>
              )}
              <Kolom label="Umur" galat={tampil.umur}>
                <input value={f.umur} onChange={ubah('umur')} inputMode="numeric" maxLength={3} />
              </Kolom>
              <div className={`fm-field ${tampil.jenisKelamin ? 'is-bad' : ''}`} role="radiogroup" aria-label="Jenis kelamin">
                <span>Jenis kelamin</span>
                <div className="fm-seg">
                  {[
                    ['L', 'Laki-laki'],
                    ['P', 'Perempuan'],
                  ].map(([v, l]) => (
                    <button key={v} type="button" role="radio" aria-checked={f.jenisKelamin === v} className={f.jenisKelamin === v ? 'is-on' : ''} onClick={() => setF((x) => ({ ...x, jenisKelamin: v }))}>
                      {l}
                    </button>
                  ))}
                </div>
                {tampil.jenisKelamin && <small className="fm-error">{tampil.jenisKelamin}</small>}
              </div>
              <Kolom label="Desa" galat={tampil.desa}>
                <select value={f.desa} onChange={ubah('desa')}>
                  <option value="">Pilih desa</option>
                  {desa.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </Kolom>
              <Kolom label="RT" galat={tampil.rt}>
                <input value={f.rt} onChange={ubah('rt')} inputMode="numeric" maxLength={3} />
              </Kolom>
              <Kolom label="Nomor HP pasien" galat={tampil.telepon} hint={asli ? 'Untuk masuk aplikasi. Kosongkan kalau pasien tidak punya HP' : 'Untuk masuk aplikasi lewat kode SMS'}>
                <input value={f.telepon} onChange={ubah('telepon')} inputMode="tel" autoComplete="off" />
              </Kolom>
            </div>
          </fieldset>

          <fieldset className="df-card">
            <legend>
              <span>2</span> Diagnosis dan obat
            </legend>
            <div className="df-row">
              <Kolom label="Dasar diagnosis" galat={tampil.hasilTes} wide>
                <select value={f.hasilTes} onChange={ubah('hasilTes')}>
                  <option value="">Pilih</option>
                  {Object.entries(HASIL_TES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </Kolom>
              <Kolom label="Berat badan (kg)" galat={tampil.beratBadan} hint={tablet ? `KDT ${tablet} tablet per hari` : 'Menentukan jumlah tablet KDT'}>
                <input value={f.beratBadan} onChange={ubah('beratBadan')} inputMode="numeric" maxLength={3} />
              </Kolom>
              {asli && (
                <Kolom label="Mulai minum obat" galat={galat.mulai} hint="Kosongkan kalau mulai hari ini">
                  <input type="date" value={f.mulai} onChange={ubah('mulai')} max={hariIni} min={toISODate(addDays(TODAY, -179))} />
                </Kolom>
              )}
              <div className="fm-field">
                <span>Tipe TBC</span>
                <p className="fm-static">Sensitif obat (SO)</p>
                <small>TBC resistan obat dirujuk ke RS rujukan TB RO</small>
              </div>
            </div>
          </fieldset>

          <fieldset className="df-card">
            <legend>
              <span>3</span> Pendamping minum obat (PMO)
            </legend>
            <label className="fm-check">
              <input type="checkbox" checked={f.adaPmo} onChange={ubah('adaPmo')} />
              <span className="fm-box">
                <Icon name="check" size={13} stroke={3} />
              </span>
              Pasien sudah punya PMO
            </label>
            {f.adaPmo ? (
              <div className="df-row">
                <Kolom label="Nama PMO" galat={tampil.pmoNama} wide>
                  <input value={f.pmoNama} onChange={ubah('pmoNama')} autoComplete="off" />
                </Kolom>
                <Kolom label="Hubungan" galat={tampil.pmoHubungan}>
                  <select value={f.pmoHubungan} onChange={ubah('pmoHubungan')}>
                    <option value="">Pilih</option>
                    {HUBUNGAN_PMO.map((h) => (
                      <option key={h}>{h}</option>
                    ))}
                  </select>
                </Kolom>
                <Kolom label="Nomor HP PMO" galat={tampil.pmoTelepon} hint={asli ? 'Supaya PMO bisa masuk aplikasi. Boleh sama dengan nomor pasien' : 'Opsional'}>
                  <input value={f.pmoTelepon} onChange={ubah('pmoTelepon')} inputMode="tel" autoComplete="off" />
                </Kolom>
              </div>
            ) : (
              <p className="df-note">Pasien tanpa PMO mendapat tambahan skor risiko dan sebaiknya segera ditunjuk pendamping.</p>
            )}
          </fieldset>

          <fieldset className="df-card">
            <legend>
              <span>4</span> Persetujuan
            </legend>
            <label className={`fm-check ${tampil.setujuVideo ? 'is-bad' : ''}`}>
              <input type="checkbox" checked={f.setujuVideo} onChange={ubah('setujuVideo')} />
              <span className="fm-box">
                <Icon name="check" size={13} stroke={3} />
              </span>
              <span>
                Pasien setuju merekam video minum obat setiap hari.
                <small>
                  Sudah dijelaskan: video hanya dilihat petugas TB, dihapus setelah diverifikasi, dan persetujuan bisa dicabut.
                </small>
              </span>
            </label>
            {tampil.setujuVideo && <small className="fm-error">{tampil.setujuVideo}</small>}
          </fieldset>

          {galatServer && (
            <p className="fm-error df-server" role="alert">
              {galatServer.message}
            </p>
          )}
          <div className="df-actions">
            <a className="btn btn--ghost btn--sm" href="#/kohort">
              Batal
            </a>
            <button className="btn" disabled={kirim}>
              {kirim ? 'Menyimpan…' : 'Daftarkan pasien'}
            </button>
          </div>
        </form>

        <aside className="df-sum" aria-label="Ringkasan">
          <p className="df-sum__k">Nomor register</p>
          <p className="df-sum__v">Dibuat otomatis saat disimpan</p>
          {sumber === 'lokal' && <p className="df-sum__note">Database tidak terhubung: pasien hanya disimpan di browser ini.</p>}

          <p className="df-sum__k">Paduan obat</p>
          <p className="df-sum__v">
            2 bulan HRZE, 4 bulan HR
            <span>{tablet ? `KDT ${tablet} tablet per hari` : 'Isi berat badan untuk menghitung tablet'}</span>
          </p>

          <p className="df-sum__k">Jadwal</p>
          <ol className="df-sched">
            {jadwal.map(([l, d, h]) => (
              <li key={l}>
                <b>{fmtWithDay(d)}</b>
                <span>
                  {l} · {h}
                </span>
              </li>
            ))}
          </ol>

          <p className="df-sum__k">Skor risiko awal</p>
          <p className={`df-score tier-${tier}`}>
            <b>{skor}</b> {TIER_LABEL[tier]}
          </p>
          <ul className="df-factors">
            {faktor.map((x) => (
              <li key={x.text}>
                <b>+{x.pts}</b> {x.text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  )
}
