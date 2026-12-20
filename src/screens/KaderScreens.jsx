import { useState } from 'react'
import Icon from '../components/Icon'
import { Kolom, Layar, Lonceng, NAV_KADER } from './PhoneNav'
import { TODAY, fmtWithDay, iniHari, initials, waktuPeristiwa } from '../data/patients'
import { ORANG, pencatat } from '../data/orang'
import { tabletKdt } from '../data/aturan'
import { ALASAN_TIDAK_MINUM, GEJALA_TB, TINDAKAN_KADER, kalimatPeristiwa, nilaiKontak } from '../data/peristiwa'

const tabletPerDosis = (p) => (p.weight ? tabletKdt(p.weight) : null) ?? 4
const hariMenuju = (date) => Math.round((date - TODAY) / 864e5)

/**
 * Tugas kader diturunkan dari data pasien: kunjungan rumah dari tindak lanjut petugas,
 * pasien merah yang sudah dijadwalkan pagi tadi (hanya di demo), dan keluarga yang kontaknya belum diperiksa.
 * Di sistem asli server sudah menyaring pasiennya (server/app/pasien.js), tugas yang beres hilang esok harinya.
 */
export function susunTugas(list) {
  const jadwal = (p) => p.events.findLast((e) => e.jenis === 'tindakan' && e.kode === 'kunjungan_rumah')
  const pagi = ORANG.nyata ? [] : list.filter((p) => p.base.reasons.reduce((s, r) => s + r.pts, 0) >= 70)
  const kunjungan = list
    .filter((p) => !p.akhir && (pagi.includes(p) || jadwal(p)))
    .map((p) => {
      const j = jadwal(p)
      return {
        p,
        baru: Boolean(j),
        alasan: p.reasons[0]?.text ?? 'Kunjungan dari petugas',
        dari: j ? `Dijadwalkan ${pencatat(j, 'petugas')} · ${waktuPeristiwa(j)}` : `Dari Ns. Rina · 08.${String(10 + pagi.indexOf(p) * 7).padStart(2, '0')}`,
        catatan: j?.catatan,
        selesai: Boolean(p.kunjungan && (!j || p.kunjungan.at >= j.at)),
      }
    })
    .filter((t) => !ORANG.nyata || !t.selesai || iniHari(t.p.kunjungan))
    .sort((a, b) => Number(a.selesai) - Number(b.selesai) || Number(b.baru) - Number(a.baru) || b.p.score - a.p.score)
  // pasien yang baru didaftarkan juga perlu diperiksa kontak serumahnya
  const keluarga = list
    .filter((p) => !p.akhir && (ORANG.nyata ? !p.skrining || iniHari(p.skrining) : p.contacts.length || p.day === 1 || p.skrining))
    .map((p) => ({ p, selesai: Boolean(p.skrining) }))
  return { kunjungan, keluarga, sisa: [...kunjungan, ...keluarga].filter((t) => !t.selesai).length }
}

function Tugas({ selesai, onClick, tab, avatar, kelasAvatar = '', children }) {
  return (
    <li>
      <button className={`ph-card ph-task ${selesai ? 'is-done' : ''}`} onClick={onClick} tabIndex={tab}>
        <span className={`ph-task__av ${kelasAvatar}`}>{avatar}</span>
        <span className="ph-task__body">{children}</span>
        {selesai ? <Icon name="check" size={18} stroke={2.6} /> : <Icon name="arrow" size={16} />}
      </button>
    </li>
  )
}

/** Belum ada pasien atau kunjungan untuk kader ini. Rumah di atas bukit, bukitnya sama dengan layar pencapaian pasien. */
function BelumAdaTugas() {
  return (
    <div className="ph-kosong">
      <svg viewBox="0 0 320 170" aria-hidden="true">
        <circle cx="76" cy="62" r="30" fill="#F6DDB0" />
        <path d="M0 128 Q90 62 190 108 T320 92 V170 H0z" fill="#CFE0D6" />
        <path d="M0 152 Q110 104 210 132 T320 124 V170 H0z" fill="#B9CFC4" />
        <path d="M40 170 C96 160 92 146 138 144 S196 138 206 122" fill="none" stroke="#FFFDF8" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 13" />
        <path d="M188 78 h44 v46 h-44z" fill="#FFFDF8" />
        <path d="M180 82 L210 54 L240 82z" fill="#2F5D50" />
        <path d="M204 100 h13 v24 h-13z" fill="#E8A33D" />
        <path d="M194 90 h8 v8 h-8z M219 90 h8 v8 h-8z" fill="#CFE0D6" />
      </svg>
      <p className="ph-kosong__t">Belum ada tugas hari ini</p>
      <p>Tugasmu muncul di sini kalau petugas mendaftarkan pasien baru di desamu, atau meminta kunjungan rumah.</p>
    </div>
  )
}

/** Daftar tugas kader hari ini. */
export function KaderTasks({ tugas, onOpen, onContacts, onNav, interactive = false }) {
  const tab = interactive ? 0 : -1
  const { kunjungan, keluarga, sisa } = tugas
  return (
    <Layar kelas="ph-kd" nav={NAV_KADER} active="kd-tasks" onNav={onNav} interactive={interactive}>
      <header className="ph-top">
        <div>
          <p className="ph-hello">{fmtWithDay(TODAY)}</p>
          <p className="ph-name">{ORANG.nyata ? `${ORANG.saya.panggil} · Kader` : 'Pak Udin · Kader Sukamaju'}</p>
        </div>
        <Lonceng ada={kunjungan.some((t) => t.baru && !t.selesai)} onClick={() => onNav?.('kd-riwayat')} interactive={interactive} />
      </header>

      {!kunjungan.length && !keluarga.length ? (
        <BelumAdaTugas />
      ) : (
        <>
          <p className="ph-kd__big">
            {sisa ? (
              <>
                <span>{sisa} tugas</span> hari ini
              </>
            ) : (
              'Semua tugas selesai'
            )}
          </p>

          <Kolom>
            <p className="ph-sec">Kunjungan rumah</p>
            {!kunjungan.length && <p className="ph-syarat">Belum ada kunjungan yang ditugaskan.</p>}
            <ul className="ph-tasks">
              {kunjungan.map(({ p, baru, alasan, dari, catatan, selesai }) => (
                <Tugas key={p.id} selesai={selesai} onClick={() => onOpen(p.id)} tab={tab} avatar={initials(p.name)} kelasAvatar={`tier-${p.tier}`}>
                  <b>
                    {p.name}
                    {baru && !selesai && <em>Baru</em>}
                  </b>
                  <small>
                    {p.desa} RT {p.rt}
                  </small>
                  <span className="ph-task__why">{selesai ? `Laporan terkirim ke ${ORANG.petugas.panggil}` : catatan || alasan}</span>
                  <span className="ph-task__from">{dari}</span>
                </Tugas>
              ))}
            </ul>
          </Kolom>

          <Kolom>
            <p className="ph-sec">Pemeriksaan kontak serumah</p>
            {!keluarga.length && <p className="ph-syarat">Tidak ada keluarga yang perlu diperiksa.</p>}
            <ul className="ph-tasks">
              {keluarga.map(({ p, selesai }) => (
                <Tugas key={p.id} selesai={selesai} onClick={() => onContacts(p.id)} tab={tab} avatar={<Icon name="people" size={18} />}>
                  <b>Keluarga {p.name}</b>
                  <small>
                    {p.desa} RT {p.rt} · {p.contacts.length ? `${p.contacts.length} orang` : 'belum didata'}
                  </small>
                  <span className="ph-task__why">{selesai ? `Hasil terkirim ke ${ORANG.petugas.panggil}` : 'Skrining gejala TBC untuk semua yang serumah'}</span>
                </Tugas>
              ))}
            </ul>
          </Kolom>
        </>
      )}
    </Layar>
  )
}

/** Formulir kunjungan rumah, termasuk hitung sisa tablet untuk memeriksa kepatuhan. */
export function KaderVisit({ p, onKirim, onBack, interactive = false }) {
  const perDosis = tabletPerDosis(p)
  const seharusnya = Math.max(0, hariMenuju(p.nextPickup)) * perDosis
  const terlewat = p.strip.slice(-7).filter((c) => c === 'm').length
  const [ketemu, setKetemu] = useState(true)
  const [sisa, setSisa] = useState(seharusnya + terlewat * perDosis)
  const [alasan, setAlasan] = useState([])
  const [tindakan, setTindakan] = useState([])
  const [catatan, setCatatan] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const tab = interactive ? 0 : -1
  const lebih = sisa - seharusnya
  const toggle = (set) => (v) => set((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]))
  const kirim = async () => {
    setSibuk(true)
    await onKirim?.(ketemu ? { bertemu: true, sisa, seharusnya, alasan, tindakan, catatan } : { bertemu: false, catatan })
    setSibuk(false)
  }

  return (
    <div className="ph-screen ph-se ph-visit">
      <button className="ph-back" onClick={onBack} tabIndex={tab}>
        <Icon name="back" size={18} /> Tugas
      </button>
      <p className="ph-title">{p.name}</p>
      <p className="ph-hello">
        {p.desa} RT {p.rt} · {p.reasons[0]?.text}
      </p>
      {ORANG.nyata && p.phone && (
        <a className="ph-link" href={`tel:${p.phone}`}>
          Telepon pasien dulu: {p.phone}
        </a>
      )}

      <p className="ph-sec">Bertemu pasien?</p>
      <div className="ph-seg" role="radiogroup" aria-label="Bertemu pasien">
        {[
          [true, 'Ya, bertemu'],
          [false, 'Tidak ada di rumah'],
        ].map(([v, l]) => (
          <button key={l} role="radio" aria-checked={ketemu === v} className={ketemu === v ? 'is-on' : ''} onClick={() => setKetemu(v)} tabIndex={tab}>
            {l}
          </button>
        ))}
      </div>

      {ketemu && (
        <>
          <p className="ph-sec">Hitung sisa tablet di rumah</p>
          <div className="ph-card ph-count">
            <button onClick={() => setSisa((x) => Math.max(0, x - 1))} aria-label="Kurangi" tabIndex={tab}>
              −
            </button>
            <p>
              <b>{sisa}</b> tablet
            </p>
            <button onClick={() => setSisa((x) => x + 1)} aria-label="Tambah" tabIndex={tab}>
              +
            </button>
          </div>
          <p className={`ph-count__note ${lebih >= perDosis ? 'is-warn' : ''}`}>
            Seharusnya tersisa {seharusnya} tablet.{' '}
            {lebih >= perDosis ? `Lebih ${lebih} tablet: kira-kira ${Math.floor(lebih / perDosis)} dosis tidak diminum.` : 'Sesuai catatan.'}
          </p>

          <p className="ph-sec">Alasan tidak minum obat</p>
          <div className="ph-chips">
            {ALASAN_TIDAK_MINUM.map((a) => (
              <button key={a} aria-pressed={alasan.includes(a)} className={alasan.includes(a) ? 'is-on' : ''} onClick={() => toggle(setAlasan)(a)} tabIndex={tab}>
                {a}
              </button>
            ))}
          </div>

          <p className="ph-sec">Yang dilakukan</p>
          <div className="ph-chips">
            {TINDAKAN_KADER.map((a) => (
              <button key={a} aria-pressed={tindakan.includes(a)} className={tindakan.includes(a) ? 'is-on' : ''} onClick={() => toggle(setTindakan)(a)} tabIndex={tab}>
                {a}
              </button>
            ))}
          </div>
        </>
      )}

      <label className="ph-field">
        <span>Catatan untuk petugas</span>
        <textarea
          rows={2}
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          maxLength={500}
          placeholder="Mis. pasien kerja di luar kota sampai Jumat"
          tabIndex={tab}
        />
      </label>

      <button className="ph-btn" onClick={kirim} disabled={sibuk || (ketemu && !tindakan.length)} tabIndex={tab}>
        {sibuk ? 'Mengirim…' : 'Kirim laporan kunjungan'}
      </button>
      {ketemu && !tindakan.length && <p className="ph-syarat">Pilih minimal satu yang dilakukan.</p>}
    </div>
  )
}

const LABEL_KONTAK = { rujuk: 'Perlu tes TBC di puskesmas', tpt: 'Prioritas pencegahan', aman: 'Tanpa gejala' }
const HUBUNGAN = ['suami', 'istri', 'anak', 'ayah', 'ibu', 'kakak', 'adik', 'lainnya']

function TambahAnggota({ onTambah, tab }) {
  const [nama, setNama] = useState('')
  const [umur, setUmur] = useState('')
  const [hubungan, setHubungan] = useState('anak')
  const n = Number(umur)
  const sah = nama.trim().length >= 2 && umur !== '' && Number.isInteger(n) && n >= 0 && n <= 110
  return (
    <form
      className="ph-card ph-anggota"
      onSubmit={(e) => {
        e.preventDefault()
        if (sah) onTambah({ nama: nama.trim(), umur: n, hubungan })
      }}
    >
      <input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={60} placeholder="Nama" aria-label="Nama" tabIndex={tab} />
      <input value={umur} onChange={(e) => setUmur(e.target.value)} inputMode="numeric" maxLength={3} placeholder="Umur" aria-label="Umur" tabIndex={tab} />
      <select value={hubungan} onChange={(e) => setHubungan(e.target.value)} aria-label="Hubungan" tabIndex={tab}>
        {HUBUNGAN.map((h) => (
          <option key={h}>{h}</option>
        ))}
      </select>
      <button disabled={!sah} tabIndex={tab}>
        Tambah
      </button>
    </form>
  )
}

/** Skrining gejala TBC untuk anggota keluarga serumah pasien. */
export function KaderContacts({ p, onKirim, onBack, onNav, interactive = false }) {
  const [orang, setOrang] = useState(() => {
    const lama = p.skrining?.hasil ?? []
    return p.contacts.map((c) => ({
      kontakId: c.id,
      nama: c.nama,
      hubungan: c.hubungan,
      umur: c.umur,
      gejala: lama.find((h) => h.kontakId === c.id)?.gejala ?? [],
    }))
  })
  const [buka, setBuka] = useState(0)
  const [tambah, setTambah] = useState(!p.contacts.length)
  const [sibuk, setSibuk] = useState(false)
  const tab = interactive ? 0 : -1
  const hasil = orang.map((o) => nilaiKontak(o.umur, o.gejala))
  const rujuk = hasil.filter((h) => h === 'rujuk').length
  const tpt = hasil.filter((h) => h === 'tpt').length
  const toggle = (i, g) =>
    setOrang((s) => s.map((o, j) => (j !== i ? o : { ...o, gejala: o.gejala.includes(g) ? o.gejala.filter((x) => x !== g) : [...o.gejala, g] })))
  const kirim = async () => {
    setSibuk(true)
    await onKirim?.({ hasil: orang })
    setSibuk(false)
  }

  return (
    <Layar kelas="ph-se ph-contacts" nav={NAV_KADER} active="kd-contacts" onNav={onNav} interactive={interactive}>
      <button className="ph-back" onClick={onBack} tabIndex={tab}>
        <Icon name="back" size={18} /> Tugas
      </button>
      <p className="ph-title">Kontak serumah</p>
      <p className="ph-hello">Keluarga {p.name} · tanyakan gejala satu per satu.</p>

      <ul className="ph-family">
        {orang.map((o, i) => (
          <li key={`${o.kontakId ?? 'baru'}-${i}`} className={`ph-card ${buka === i ? 'is-open' : ''}`}>
            <button className="ph-family__head" onClick={() => setBuka(buka === i ? -1 : i)} aria-expanded={buka === i} tabIndex={tab}>
              <span className="ph-task__av">{initials(o.nama)}</span>
              <span>
                <b>{o.nama}</b>
                <small>
                  {o.hubungan}, {o.umur} th
                </small>
              </span>
              <em className={`ph-tag ph-tag--${hasil[i]}`}>{LABEL_KONTAK[hasil[i]]}</em>
            </button>
            {buka === i && (
              <div className="ph-family__body">
                {GEJALA_TB.map((g) => (
                  <label key={g} className="ph-check">
                    <input type="checkbox" checked={o.gejala.includes(g)} onChange={() => toggle(i, g)} tabIndex={tab} />
                    <span className="ph-pick__box">
                      <Icon name="check" size={14} stroke={3} />
                    </span>
                    {g}
                  </label>
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
      {tambah ? (
        <TambahAnggota
          tab={tab}
          onTambah={(o) => {
            setBuka(orang.length)
            setOrang((s) => [...s, { kontakId: null, ...o, gejala: [] }])
            setTambah(false)
          }}
        />
      ) : (
        orang.length < 10 && (
          <button className="ph-link" onClick={() => setTambah(true)} tabIndex={tab}>
            Tambah anggota keluarga
          </button>
        )
      )}

      {orang.length > 0 && (
        <>
          <div className="ph-info">
            <Icon name="note" size={16} />
            <p>
              {rujuk ? `${rujuk} orang perlu tes TBC. Puskesmas akan menghubungi untuk jadwal pemeriksaan.` : 'Tidak ada yang bergejala.'}
              {tpt ? ` ${tpt} anak balita didahulukan untuk obat pencegahan.` : ''}
            </p>
          </div>
          <button className="ph-btn" onClick={kirim} disabled={sibuk} tabIndex={tab}>
            {sibuk ? 'Mengirim…' : 'Kirim hasil pemeriksaan'}
          </button>
        </>
      )}
    </Layar>
  )
}

/** Menu Kontak saat tidak ada keluarga yang perlu diperiksa (hanya mungkin di sistem asli). */
export function KontakKosong({ onNav, interactive = false }) {
  return (
    <Layar kelas="ph-se" nav={NAV_KADER} active="kd-contacts" onNav={onNav} interactive={interactive}>
      <p className="ph-title">Kontak serumah</p>
      <p className="ph-syarat">Tidak ada keluarga yang perlu diperiksa sekarang. Kalau ada pasien baru di desamu, keluarganya muncul di sini.</p>
    </Layar>
  )
}

const masihBaru = (e) => !ORANG.nyata || Date.now() - Date.parse(e.at) < 14 * 864e5
export const laporanKader = (list) =>
  list
    .flatMap((p) => p.events.filter((e) => !e.dasar && masihBaru(e) && (e.jenis === 'kunjungan' || e.jenis === 'skrining')).map((e) => ({ p, e })))
    .sort((a, b) => b.e.at.localeCompare(a.e.at))

/** Laporan yang sudah dikirim kader, ditambah kunjungan minggu lalu dari catatan puskesmas. */
export function KaderRiwayat({ laporan, onNav, interactive = false }) {
  return (
    <Layar kelas="ph-se" nav={NAV_KADER} active="kd-riwayat" onNav={onNav} interactive={interactive}>
      <p className="ph-title">Laporan saya</p>
      <p className="ph-sec">{ORANG.nyata ? '14 hari terakhir' : 'Hari ini'}</p>
      {laporan.length ? (
        <ul className="ph-lapor">
          {laporan.map(({ p, e }) => (
            <li key={`${p.id}${e.at}${e.jenis}`} className="ph-card">
              <b>{p.name}</b>
              <p>{kalimatPeristiwa(e)}</p>
              <small>{e.tertunda ? 'Tersimpan di HP, menunggu sinyal' : `${waktuPeristiwa(e)} · diterima ${ORANG.petugas.panggil}`}</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ph-syarat">Belum ada laporan. Selesaikan satu tugas, nanti muncul di sini.</p>
      )}
      {!ORANG.nyata && (
        <>
          <p className="ph-sec">Minggu lalu</p>
          <ul className="ph-lapor">
            <li className="ph-card">
              <b>Yohanes Bria</b>
              <p>Kader berkunjung, pasien tidak di rumah.</p>
              <small>Kam, 10 Des · diterima Ns. Rina</small>
            </li>
          </ul>
        </>
      )}
    </Layar>
  )
}
