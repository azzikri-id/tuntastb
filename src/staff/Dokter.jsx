import { useEffect, useState } from 'react'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import { TIER_LABEL, TODAY, TOTAL_DAYS, adherence, fmtLong, initials, waktuPeristiwa, waktuSingkat } from '../data/patients'
import { BULAN_DAHAK, KEPUTUSAN_DOKTER, namaKeluhan } from '../data/peristiwa'
import { tabletKdt } from '../data/aturan'
import { ORANG, pencatat, waktuHari } from '../data/orang'

const ICON = { lanjut: 'pill', henti_sementara: 'x', periksa_lab: 'flask', rujuk_rs: 'house' }
const SUMBER = {
  keluhan: 'Keluhan berat dari pasien',
  dahak: 'Hasil dahak positif',
  petugas: 'Dirujuk petugas TB',
}

function alasan(p) {
  if (p.rujukan.sumber === 'keluhan') {
    const k = p.events.findLast((e) => e.jenis === 'keluhan' && e.tingkat === 'berat')
    return `Pasien melapor ${namaKeluhan(k.gejala).toLowerCase()} sejak ${k.sejak.toLowerCase()}.`
  }
  if (p.rujukan.sumber === 'dahak') return `Dahak ${BULAN_DAHAK[p.dahak.findLast((d) => d.hasil === 'positif').bulan]} masih positif.`
  return p.rujukan.catatan ? `${p.rujukan.catatan.replace(/\.$/, '')}.` : `${p.reasons[0].text}.`
}

function Surat({ p }) {
  const { rujukan, dokter } = p
  const tablet = p.weight ? tabletKdt(p.weight) : null
  return (
    <article className="dr-surat" aria-label={`Surat rujukan ${p.name}`}>
      <header>
        <div>
          <b>{ORANG.puskesmas.nama}</b>
          <span>Program Pengendalian TBC</span>
        </div>
        <span>{waktuPeristiwa(rujukan)}</span>
      </header>
      <p>Kepada {ORANG.dokter.panggil}, Poli TB</p>
      <p>
        Mohon penilaian untuk <b>{p.name}</b>, {p.age} tahun, {p.sex === 'L' ? 'laki-laki' : 'perempuan'}, pengobatan hari ke-{p.day} dari {TOTAL_DAYS} (fase{' '}
        {p.phase}).
      </p>
      <p className="dr-surat__alasan">{alasan(p)}</p>
      <dl>
        <div>
          <dt>Obat</dt>
          <dd>KDT harian{tablet ? `, ${tablet} tablet` : ''}</dd>
        </div>
        <div>
          <dt>Kepatuhan 28 hari</dt>
          <dd>{adherence(p.strip)}%</dd>
        </div>
        <div>
          <dt>Cek dahak</dt>
          <dd>{p.dahak.length ? p.dahak.map((d) => `${BULAN_DAHAK[d.bulan]} ${d.hasil}`).join(', ') : 'belum jadwalnya'}</dd>
        </div>
        <div>
          <dt>Pendamping</dt>
          <dd>{p.pmo ? `${p.pmo.name} (${p.pmo.rel})` : 'belum ada'}</dd>
        </div>
      </dl>
      <div className="dr-surat__strip">
        <Blister strip={p.strip} size="sm" cols={28} gapEvery={7} showDates />
      </div>
      <p className="dr-surat__lain">
        Catatan lain: {p.base.reasons.map((r) => r.text.charAt(0).toLowerCase() + r.text.slice(1)).join('; ')}.
      </p>
      <footer>
        <span>Hormat kami,</span>
        <b>{ORANG.petugas.nama}</b>
      </footer>
      {rujukan.selesai && (
        <div className="dr-cap">
          <b>Diputuskan</b>
          <span>
            {pencatat(dokter, 'dokter')} · {waktuSingkat(dokter)}
          </span>
        </div>
      )}
    </article>
  )
}

function Putusan({ p, onPutus }) {
  const [pilih, setPilih] = useState(null)
  const [catatan, setCatatan] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [ubah, setUbah] = useState(false)
  const { dokter, rujukan } = p

  if (rujukan.selesai && !ubah)
    return (
      <section className="dr-putusan is-selesai">
        <h2>{KEPUTUSAN_DOKTER[dokter.keputusan].label}</h2>
        {dokter.catatan && <p>“{dokter.catatan}”</p>}
        <p className="dr-putusan__hp">
          <Icon name="phone" size={16} /> Yang dibaca pasien: {KEPUTUSAN_DOKTER[dokter.keputusan].pasien}
        </p>
        <button className="btn btn--sm btn--ghost" onClick={() => setUbah(true)}>
          {dokter.keputusan === 'henti_sementara' ? 'Izinkan minum obat lagi, atau ubah keputusan' : 'Ubah keputusan'}
        </button>
      </section>
    )

  const kirim = async () => {
    setSibuk(true)
    if (await onPutus(p.id, { keputusan: pilih, catatan })) setUbah(false)
    setSibuk(false)
  }
  return (
    <section className="dr-putusan">
      <h2>Keputusan dokter</h2>
      <div className="dr-pilihan" role="radiogroup" aria-label="Keputusan dokter">
        {Object.entries(KEPUTUSAN_DOKTER).map(([kode, k]) => (
          <button key={kode} role="radio" aria-checked={pilih === kode} className={pilih === kode ? 'is-on' : ''} onClick={() => setPilih(kode)}>
            <Icon name={ICON[kode]} size={18} />
            <span>
              <b>{k.label}</b>
              <small>{k.sub}</small>
            </span>
          </button>
        ))}
      </div>
      <label className="st-note">
        <span>Pesan tambahan untuk pasien dan petugas (opsional)</span>
        <textarea rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} maxLength={500} placeholder="Mis. datang pagi dalam keadaan puasa untuk cek SGOT/SGPT" />
      </label>
      {pilih && (
        <p className="dr-putusan__hp">
          <Icon name="phone" size={16} /> Pasien akan membaca: {KEPUTUSAN_DOKTER[pilih].pasien}
        </p>
      )}
      <button className="btn" onClick={kirim} disabled={!pilih || sibuk}>
        {sibuk ? 'Mengirim…' : 'Kirim keputusan'}
      </button>
    </section>
  )
}

/** Halaman dokter: tumpukan surat rujukan di kiri, surat yang dibuka dan keputusannya di kanan. */
export default function Dokter({ rujukan, dipilih, onPutus }) {
  const urut = [...rujukan].sort((a, b) => Number(a.rujukan.selesai) - Number(b.rujukan.selesai) || b.rujukan.at.localeCompare(a.rujukan.at))
  const [id, setId] = useState(dipilih ?? null)
  useEffect(() => {
    if (dipilih) setId(dipilih)
  }, [dipilih])
  const p = urut.find((x) => x.id === id) ?? urut[0]
  const menunggu = urut.filter((x) => !x.rujukan.selesai).length

  return (
    <main className="st-page dr-page">
      <p className="st-date">{fmtLong(TODAY)} · Poli TB</p>
      <h1 className="kh-title">
        {menunggu ? `${menunggu} rujukan menunggu keputusan.` : 'Semua rujukan sudah diputuskan.'}
        <span>
          {' '}
          Selamat {waktuHari()}, {ORANG.saya?.panggil ?? 'dr. Hana'}.
        </span>
      </h1>
      {p ? (
        <div className="dr-main">
          <ul className="dr-tumpuk" aria-label="Surat rujukan">
            {urut.map((x) => (
              <li key={x.id}>
                <button className={`${x.id === p.id ? 'is-on' : ''} ${x.rujukan.selesai ? 'is-selesai' : ''}`} onClick={() => setId(x.id)} aria-current={x.id === p.id ? 'true' : undefined}>
                  <span className={`st-row__score tier-${x.tier}`} title={`${TIER_LABEL[x.tier]}, skor ${x.score}`}>
                    {initials(x.name)}
                  </span>
                  <span>
                    <b>{x.name}</b>
                    <small>{SUMBER[x.rujukan.sumber]}</small>
                    <time>{x.rujukan.selesai ? `Diputuskan ${waktuSingkat(x.dokter)}` : waktuPeristiwa(x.rujukan)}</time>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="dr-meja" key={`${p.id}${p.rujukan.selesai}`}>
            <Surat p={p} />
            <Putusan p={p} onPutus={onPutus} />
          </div>
        </div>
      ) : (
        <p className="kh-empty">{ORANG.nyata ? 'Belum ada rujukan. Keluhan berat, dahak positif, dan rujukan petugas muncul di sini.' : 'Belum ada rujukan hari ini.'}</p>
      )}
    </main>
  )
}
