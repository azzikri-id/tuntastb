import { useState } from 'react'
import Icon from '../components/Icon'
import PhoneNav, { NAV_KADER } from './PhoneNav'
import { TODAY, fmtWithDay, initials } from '../data/patients'

const TABLET_PER_DOSIS = 4

/** Daftar tugas kader hari ini: kunjungan rumah dari tindak lanjut petugas + pemeriksaan kontak serumah. */
export function KaderTasks({ tasks, selesai, onOpen, onContacts, kontakSelesai, onNav, interactive = false }) {
  const tab = interactive ? 0 : -1
  const sisa = tasks.filter((t) => !selesai[t.id]).length + (kontakSelesai ? 0 : 1)

  return (
    <div className="ph-screen-wrap">
      <div className="ph-screen ph-kd">
        <header className="ph-top">
          <div>
            <p className="ph-hello">{fmtWithDay(TODAY)}</p>
            <p className="ph-name">Pak Udin · Kader Sukamaju</p>
          </div>
          <span className="ph-iconbtn" aria-hidden="true">
            <Icon name="bell" size={20} />
          </span>
        </header>

        <p className="ph-kd__big">
          {sisa ? (
            <>
              <span>{sisa} tugas</span> hari ini
            </>
          ) : (
            'Semua tugas selesai'
          )}
        </p>

        <p className="ph-sec">Kunjungan rumah</p>
        <ul className="ph-tasks">
          {tasks.map((t) => (
            <li key={t.id}>
              <button className={`ph-card ph-task ${selesai[t.id] ? 'is-done' : ''}`} onClick={() => onOpen(t.id)} tabIndex={tab}>
                <span className={`ph-task__av tier-${t.tier}`}>{initials(t.name)}</span>
                <span className="ph-task__body">
                  <b>
                    {t.name}
                    {t.baru && <em>Baru</em>}
                  </b>
                  <small>
                    {t.desa} RT {t.rt}
                  </small>
                  <span className="ph-task__why">{selesai[t.id] ? 'Laporan terkirim ke Ns. Rina' : t.reason}</span>
                  <span className="ph-task__from">{t.from}</span>
                </span>
                {selesai[t.id] ? <Icon name="check" size={18} stroke={2.6} /> : <Icon name="arrow" size={16} />}
              </button>
            </li>
          ))}
        </ul>

        <p className="ph-sec">Pemeriksaan kontak serumah</p>
        <button className={`ph-card ph-task ${kontakSelesai ? 'is-done' : ''}`} onClick={onContacts} tabIndex={tab}>
          <span className="ph-task__av">
            <Icon name="people" size={18} />
          </span>
          <span className="ph-task__body">
            <b>Keluarga Rudi Hartono</b>
            <small>Sukamaju RT 03 · 4 orang</small>
            <span className="ph-task__why">{kontakSelesai ? 'Hasil terkirim ke Ns. Rina' : 'Skrining gejala TBC untuk semua yang serumah'}</span>
          </span>
          {kontakSelesai ? <Icon name="check" size={18} stroke={2.6} /> : <Icon name="arrow" size={16} />}
        </button>
      </div>
      <PhoneNav items={NAV_KADER} active="kd-tasks" onNav={onNav} interactive={interactive} />
    </div>
  )
}

const ALASAN = ['Merasa sudah sembuh', 'Efek samping', 'Lupa', 'Sedang bepergian', 'Tidak ada yang mengingatkan', 'Lainnya']
const TINDAKAN = ['Minum obat di depan kader', 'Ingatkan atau tunjuk PMO', 'Sarankan ke puskesmas']

/** Formulir kunjungan rumah, termasuk hitung sisa tablet untuk memeriksa kepatuhan. */
export function KaderVisit({ task, onDone, onBack, interactive = false }) {
  const [ketemu, setKetemu] = useState(true)
  const [sisa, setSisa] = useState(task.seharusnya + task.terlewat * TABLET_PER_DOSIS)
  const [alasan, setAlasan] = useState([])
  const [tindakan, setTindakan] = useState([])
  const tab = interactive ? 0 : -1
  const lebih = sisa - task.seharusnya
  const toggle = (set) => (v) => set((a) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]))

  return (
    <div className="ph-screen ph-se ph-visit">
      <button className="ph-back" onClick={onBack} tabIndex={tab}>
        <Icon name="back" size={18} /> Tugas
      </button>
      <p className="ph-title">{task.name}</p>
      <p className="ph-hello">
        {task.desa} RT {task.rt} · {task.reason}
      </p>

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
          <p className={`ph-count__note ${lebih >= TABLET_PER_DOSIS ? 'is-warn' : ''}`}>
            Seharusnya tersisa {task.seharusnya} tablet.{' '}
            {lebih >= TABLET_PER_DOSIS
              ? `Lebih ${lebih} tablet: kira-kira ${Math.floor(lebih / TABLET_PER_DOSIS)} dosis tidak diminum.`
              : 'Sesuai catatan.'}
          </p>

          <p className="ph-sec">Alasan tidak minum obat</p>
          <div className="ph-chips">
            {ALASAN.map((a) => (
              <button key={a} aria-pressed={alasan.includes(a)} className={alasan.includes(a) ? 'is-on' : ''} onClick={() => toggle(setAlasan)(a)} tabIndex={tab}>
                {a}
              </button>
            ))}
          </div>

          <p className="ph-sec">Yang dilakukan</p>
          <div className="ph-chips">
            {TINDAKAN.map((a) => (
              <button key={a} aria-pressed={tindakan.includes(a)} className={tindakan.includes(a) ? 'is-on' : ''} onClick={() => toggle(setTindakan)(a)} tabIndex={tab}>
                {a}
              </button>
            ))}
          </div>
        </>
      )}

      <label className="ph-field">
        <span>Catatan untuk petugas</span>
        <textarea rows={2} placeholder="Mis. pasien kerja di luar kota sampai Jumat" tabIndex={tab} />
      </label>

      <button className="ph-btn" onClick={onDone} disabled={ketemu && !tindakan.length} tabIndex={tab}>
        Kirim laporan kunjungan
      </button>
    </div>
  )
}

const GEJALA = ['Batuk 2 minggu atau lebih', 'Demam tanpa sebab', 'Berkeringat malam', 'Berat badan turun']
const KELUARGA = [
  { nama: 'Wati', hub: 'istri', umur: 38, awal: [] },
  { nama: 'Bagas', hub: 'anak', umur: 12, awal: [] },
  { nama: 'Nisa', hub: 'anak', umur: 4, awal: [] },
  { nama: 'Mbah Sumi', hub: 'ibu', umur: 67, awal: [0] },
]

function nilai(umur, gejala) {
  if (gejala.length) return ['rujuk', 'Perlu tes TBC di puskesmas']
  if (umur < 5) return ['tpt', 'Prioritas pencegahan']
  return ['aman', 'Tanpa gejala']
}

/** Skrining gejala TBC untuk anggota keluarga serumah pasien. */
export function KaderContacts({ onDone, onBack, onNav, interactive = false }) {
  const [gejala, setGejala] = useState(() => KELUARGA.map((k) => k.awal))
  const [buka, setBuka] = useState(3)
  const tab = interactive ? 0 : -1
  const hasil = KELUARGA.map((k, i) => nilai(k.umur, gejala[i]))
  const rujuk = hasil.filter(([h]) => h === 'rujuk').length
  const toggle = (i, g) =>
    setGejala((s) => s.map((arr, j) => (j !== i ? arr : arr.includes(g) ? arr.filter((x) => x !== g) : [...arr, g])))

  return (
    <div className="ph-screen-wrap">
      <div className="ph-screen ph-se ph-contacts">
        <button className="ph-back" onClick={onBack} tabIndex={tab}>
          <Icon name="back" size={18} /> Tugas
        </button>
        <p className="ph-title">Kontak serumah</p>
        <p className="ph-hello">Keluarga Rudi Hartono · tanyakan gejala satu per satu.</p>

        <ul className="ph-family">
          {KELUARGA.map((k, i) => {
            const [h, label] = hasil[i]
            return (
              <li key={k.nama} className={`ph-card ${buka === i ? 'is-open' : ''}`}>
                <button className="ph-family__head" onClick={() => setBuka(buka === i ? -1 : i)} aria-expanded={buka === i} tabIndex={tab}>
                  <span className="ph-task__av">{initials(k.nama)}</span>
                  <span>
                    <b>{k.nama}</b>
                    <small>
                      {k.hub}, {k.umur} th
                    </small>
                  </span>
                  <em className={`ph-tag ph-tag--${h}`}>{label}</em>
                </button>
                {buka === i && (
                  <div className="ph-family__body">
                    {GEJALA.map((g, gi) => (
                      <label key={g} className="ph-check">
                        <input type="checkbox" checked={gejala[i].includes(gi)} onChange={() => toggle(i, gi)} tabIndex={tab} />
                        <span className="ph-pick__box">
                          <Icon name="check" size={14} stroke={3} />
                        </span>
                        {g}
                      </label>
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        <div className="ph-info">
          <Icon name="note" size={16} />
          <p>
            {rujuk
              ? `${rujuk} orang perlu tes TBC. Puskesmas akan menghubungi untuk jadwal pemeriksaan.`
              : 'Semua tanpa gejala. Petugas akan menindaklanjuti terapi pencegahan.'}
          </p>
        </div>

        <button className="ph-btn" onClick={onDone} tabIndex={tab}>
          Kirim hasil pemeriksaan
        </button>
      </div>
      <PhoneNav items={NAV_KADER} active="kd-contacts" onNav={onNav} interactive={interactive} />
    </div>
  )
}
