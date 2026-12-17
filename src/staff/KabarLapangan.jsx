import { useState } from 'react'
import Icon from '../components/Icon'
import { waktuSingkat } from '../data/patients'
import { ORANG, pencatat } from '../data/orang'
import { KEPUTUSAN_DOKTER, kalimatPeristiwa, namaKeluhan } from '../data/peristiwa'

const LABEL_KONTAK = { rujuk: 'perlu tes TBC', tpt: 'obat pencegahan', aman: 'tanpa gejala' }

function Percakapan({ pesan, onBalas }) {
  const [teks, setTeks] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const kirim = async (e) => {
    e.preventDefault()
    if (!teks.trim() || sibuk) return
    setSibuk(true)
    const ok = await onBalas(teks)
    setSibuk(false)
    if (ok) setTeks('')
  }
  return (
    <div className="st-obrolan">
      {pesan.map((m, i) => (
        <p key={i} className={m.dari === 'petugas' ? 'is-kita' : ''}>
          {m.teks}
          <time>{waktuSingkat(m)}</time>
        </p>
      ))}
      <form onSubmit={kirim}>
        <input value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={500} placeholder="Balas, terbaca di HP pasien" aria-label="Balas pesan" />
        <button className="btn btn--sm" disabled={!teks.trim() || sibuk}>
          <Icon name="send" size={15} /> Kirim
        </button>
      </form>
    </div>
  )
}

/** Semua yang dikirim hari ini (sistem asli: seminggu terakhir) dari HP pasien, kader, dan dokter untuk satu pasien. */
export default function KabarLapangan({ p, onBalas }) {
  const baru = (e) => e && !e.dasar && (!ORANG.nyata || Date.now() - Date.parse(e.at) < 7 * 864e5)
  const { keluhan, kunjungan, skrining, dokter, rujukan, pesan } = p
  const obrolan = ORANG.nyata ? pesan.slice(-20) : pesan
  const menunggu = rujukan && !rujukan.selesai
  const ada = baru(keluhan) || baru(kunjungan) || baru(skrining) || baru(dokter) || pesan.length || menunggu
  if (!ada) return null
  return (
    <section className="st-card st-lapangan" aria-label="Kabar dari lapangan">
      <h3>Kabar dari lapangan</h3>
      {menunggu && (
        <p className="st-tunggu">
          <Icon name="stetoskop" size={17} />
          <span>
            Menunggu keputusan {ORANG.dokter.panggil}. {!ORANG.nyata && <a href={`#/dokter?p=${p.id}`}>Buka surat rujukannya</a>}
          </span>
        </p>
      )}
      {baru(dokter) && (
        <div className="st-kejadian is-dokter">
          <time>{waktuSingkat(dokter)}</time>
          <div>
            <b>
              {pencatat(dokter, 'dokter')}: {KEPUTUSAN_DOKTER[dokter.keputusan].label}
            </b>
            {dokter.catatan && <p>{dokter.catatan}</p>}
          </div>
        </div>
      )}
      {baru(keluhan) && (
        <div className={`st-kejadian is-${keluhan.tingkat}`}>
          <time>{waktuSingkat(keluhan)}</time>
          <div>
            <b>{namaKeluhan(keluhan.gejala)}</b>
            <p>
              Sejak {keluhan.sejak.toLowerCase()}.{' '}
              {keluhan.tingkat === 'berat'
                ? 'Pasien sudah diminta datang hari ini dan menahan obat sampai ada arahan.'
                : keluhan.tingkat === 'ringan'
                  ? 'Pasien sudah diberi saran dan diminta tetap minum obat.'
                  : 'Efek normal, pasien sudah ditenangkan.'}
            </p>
          </div>
        </div>
      )}
      {baru(kunjungan) && (
        <div className={`st-kejadian ${kunjungan.bertemu ? '' : 'is-ringan'}`}>
          <time>{waktuSingkat(kunjungan)}</time>
          <div>
            <b>{kunjungan.bertemu ? `Kader ${pencatat(kunjungan, 'kader')} sudah berkunjung` : 'Kader berkunjung, pasien tidak di rumah'}</b>
            {kunjungan.bertemu ? (
              <dl className="st-kunjungan">
                <div>
                  <dt>Sisa tablet</dt>
                  <dd className={kunjungan.sisa > kunjungan.seharusnya ? 't-merah' : ''}>
                    {kunjungan.sisa}
                    <small>seharusnya {kunjungan.seharusnya}</small>
                  </dd>
                </div>
                <div>
                  <dt>Alasan</dt>
                  <dd>{kunjungan.alasan.join(', ') || 'Tidak disebut'}</dd>
                </div>
                <div>
                  <dt>Yang dilakukan</dt>
                  <dd>{kunjungan.tindakan.join(', ')}</dd>
                </div>
              </dl>
            ) : null}
            {kunjungan.catatan && <p>“{kunjungan.catatan}”</p>}
          </div>
        </div>
      )}
      {baru(skrining) && (
        <div className="st-kejadian">
          <time>{waktuSingkat(skrining)}</time>
          <div>
            <b>{kalimatPeristiwa(skrining)}</b>
            <ul className="st-kontak">
              {skrining.hasil.map((k, i) => (
                <li key={i}>
                  <span>
                    {k.nama} <small>{k.hubungan}, {k.umur} th</small>
                  </span>
                  <span>{k.gejala.join(', ')}</span>
                  <em className={`ph-tag ph-tag--${k.hasil}`}>{LABEL_KONTAK[k.hasil]}</em>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {pesan.length > 0 && <Percakapan pesan={obrolan} onBalas={onBalas} />}
    </section>
  )
}
