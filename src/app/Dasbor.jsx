import { useEffect, useMemo, useState } from 'react'
import { encode } from 'uqr'
import Blister from '../components/Blister'
import Icon from '../components/Icon'
import Logo from '../components/Logo'
import StaffApp from '../staff/StaffApp'
import { fmtWithDay, parseDate } from '../data/patients'
import { ORANG, namaDepan } from '../data/orang'
import DialogAsli from './DialogAsli'
import { panggil } from './panggil'
import { NAMA_PERAN, statusAkun, tanggal } from './teks'
import Tim, { Akun, FormPuskesmas } from './Tim'

/** Dasbor petugas dan dokter di sistem asli. Layarnya sama dengan demo, ditambah bagian yang butuh akun sungguhan. */
export default function Dasbor({ data, view, query, onUbah, onKeluar }) {
  const asli = useMemo(
    () => ({
      Panel,
      Pemutar,
      Kosong,
      Kode: KotakKode,
      Dialog: DialogAsli,
      Tim: (props) => <Tim {...props} onUbah={onUbah} />,
      Akun: (props) => <Akun {...props} kunciPush={data.kunciPush} onKeluar={onKeluar} />,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.kunciPush],
  )
  if (data.saya.peran === 'petugas_tb' && !data.puskesmas.siap) return <Persiapan onSelesai={onUbah} onKeluar={onKeluar} />
  return <StaffApp view={view} query={query} asli={asli} />
}

/** Pertama kali: profil puskesmas. */
function Persiapan({ onSelesai, onKeluar }) {
  const { puskesmas, saya } = ORANG
  return (
    <div className="st na-siap">
      <header>
        <Logo size={26} />
        <button className="na-tautan" onClick={onKeluar}>
          Keluar
        </button>
      </header>
      <main>
        <h1>Selamat datang, {namaDepan(saya.nama)}. Puskesmas mana yang kita siapkan?</h1>
        <p>Cukup sekali. Nama dan jam loket ini yang dibaca pasien di HP mereka, dan desanya dipakai untuk membagi tugas kader.</p>
        <FormPuskesmas
          awal={{ ...puskesmas, nama: puskesmas.nama === 'Puskesmas' ? '' : puskesmas.nama, kode: puskesmas.kode === 'PKM' ? '' : puskesmas.kode }}
          tombol="Simpan dan buka dasbor"
          onSimpan={onSelesai}
        />
      </main>
    </div>
  )
}

/** Dasbor tanpa pasien. */
function Kosong() {
  return (
    <main className="st-page na-kosong">
      <Blister strip={Array(28).fill('-')} size="md" cols={7} />
      <div>
        <h1>Lembar pertama masih kosong.</h1>
        <p>Daftarkan pasien, lalu berikan kode masuknya. Begitu pasien mulai mencatat, antrean hari ini muncul di sini.</p>
        <div>
          <a className="btn" href="#/daftar">
            Daftarkan pasien <Icon name="arrow" size={16} className="arrow" />
          </a>
          <a className="btn btn--ghost" href="#/tim">
            Tambah dokter dan kader
          </a>
        </div>
      </div>
    </main>
  )
}

/* ---------- kode aktivasi ---------- */

function Qr({ teks }) {
  const { data, size } = useMemo(() => encode(teks, { border: 2 }), [teks])
  const jalur = data.flatMap((baris, y) => baris.map((isi, x) => (isi ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <svg className="na-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Kode QR untuk membuka halaman aktivasi" shapeRendering="crispEdges">
      <rect width={size} height={size} fill="#fff" />
      <path d={jalur} fill="#14201b" />
    </svg>
  )
}

/** Kode yang baru dibuat. Hanya ditampilkan sekali: server cuma menyimpan sidiknya. */
function KotakKode({ kode, onClose }) {
  const [i, setI] = useState(0)
  const [salin, setSalin] = useState(false)
  const k = kode[i]
  const tautan = `${window.location.origin}/app#/aktivasi?k=${k.kode}`
  // tidak menyebut penyakit: pesan WhatsApp bisa terbaca orang lain
  const pesan = `Halo ${k.nama}, ini tautan masuk aplikasi ${ORANG.puskesmas.nama}:\n${tautan}\n\nKode: ${k.kode}\nBerlaku sampai ${tanggal(k.kedaluwarsa)}, sekali pakai. Jangan diteruskan ke orang lain, ya.`
  useEffect(() => {
    const on = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [onClose])
  return (
    <div className="st-modal">
      <div className="st-dialog na-kotakkode" role="dialog" aria-modal="true" aria-labelledby="kode-judul">
        <header className="st-dialog__head">
          <div>
            <p className="st-dialog__kicker">Kode masuk · {NAMA_PERAN[k.peran]}</p>
            <h2 id="kode-judul">{k.nama}</h2>
          </div>
          <button className="st-x" onClick={onClose} aria-label="Tutup">
            <Icon name="x" size={18} />
          </button>
        </header>
        {kode.length > 1 && (
          <div className="fm-seg" role="radiogroup" aria-label="Kode untuk">
            {kode.map((x, n) => (
              <button
                key={x.peran}
                role="radio"
                aria-checked={n === i}
                className={n === i ? 'is-on' : ''}
                onClick={() => {
                  setI(n)
                  setSalin(false)
                }}
              >
                {NAMA_PERAN[x.peran]}: {namaDepan(x.nama)}
              </button>
            ))}
          </div>
        )}
        <div className="na-kotakkode__isi">
          <Qr teks={tautan} />
          <div>
            <p>Minta {namaDepan(k.nama)} mengarahkan kamera HP-nya ke sini, atau kirim tautannya.</p>
            <p className="na-kotakkode__kode">{k.kode}</p>
            <p>
              Nomor untuk masuk: {k.hp}. Kode berlaku sampai {tanggal(k.kedaluwarsa)}, sekali pakai.
            </p>
          </div>
        </div>
        <p className="na-kotakkode__awas">Kode ini tidak bisa dilihat lagi sesudah ditutup. Kalau hilang, buat kode baru.</p>
        <footer className="st-dialog__foot">
          <button
            className="btn btn--sm btn--ghost"
            onClick={() =>
              navigator.clipboard
                .writeText(tautan)
                .then(() => setSalin(true))
                .catch(() => {})
            }
          >
            {salin ? 'Tersalin' : 'Salin tautan'}
          </button>
          <a className="btn btn--sm" href={`https://wa.me/62${k.hp.slice(1)}?text=${encodeURIComponent(pesan)}`} target="_blank" rel="noreferrer">
            <Icon name="chat" size={16} /> Kirim lewat WhatsApp
          </a>
        </footer>
      </div>
    </div>
  )
}

/* ---------- panel tambahan di detail pasien ---------- */

function Panel({ p, onDialog }) {
  if (ORANG.saya.peran !== 'petugas_tb') return null
  const punya = (peran) => p.akses.find((a) => a.peran === peran)
  const baris = [
    ['pasien', p.name, punya('pasien'), 'Tidak punya nomor HP'],
    ['pmo', p.pmo?.name, punya('pmo'), p.pmo ? 'Nomor HP belum dicatat' : 'Belum ditunjuk'],
  ]
  const bisaHapus = Math.round((Date.now() - parseDate(p.sejak)) / 864e5) <= 7
  return (
    <section className="st-card na-panel">
      <h3>Aplikasi dan data</h3>
      <ul>
        {baris.map(([peran, nama, a, kosong]) => (
          <li key={peran} className={a?.aktif ? 'is-aktif' : ''}>
            <span>
              <b>
                {NAMA_PERAN[peran]}
                {nama ? `: ${nama}` : ''}
              </b>
              <small>{a ? statusAkun(a) : kosong}</small>
            </span>
            {a && !p.akhir && <button onClick={() => onDialog({ jenis: 'akses', akun: a })}>Kode baru</button>}
          </li>
        ))}
      </ul>
      {p.consent === false && <p className="na-panel__ket">Pasien memilih tanpa video. Dosis dikonfirmasi PMO.</p>}
      {!p.akhir && (
        <div className="st-plan__aksi">
          <button className="btn btn--sm btn--ghost" onClick={() => onDialog('ubah')}>
            Ubah data
          </button>
          <button className="btn btn--sm btn--ghost" onClick={() => onDialog('pmo')}>
            {p.pmo ? 'Ganti PMO' : 'Tunjuk PMO'}
          </button>
          {bisaHapus && (
            <button className="btn btn--sm btn--ghost na-hapus" onClick={() => onDialog('hapus')}>
              Hapus pendaftaran
            </button>
          )}
        </div>
      )}
    </section>
  )
}

/* ---------- pemutar video ---------- */

function Pemutar({ item }) {
  const { video } = item
  const [url, setUrl] = useState(null)
  const [galat, setGalat] = useState(video.ada ? '' : 'Video ini sudah terhapus karena lewat 7 hari. Tanyakan langsung ke pasien atau PMO sebelum memutuskan.')
  useEffect(() => {
    if (!video.ada) return
    let alamat
    let batal = false
    panggil(`video?dosis=${video.id}`, undefined, { mentah: true, batas: 60000 })
      .then((r) => r.blob())
      .then((b) => {
        if (batal) return
        alamat = URL.createObjectURL(b)
        setUrl(alamat)
      })
      .catch((e) => !batal && setGalat(e.message))
    return () => {
      batal = true
      if (alamat) URL.revokeObjectURL(alamat)
    }
  }, [video.id, video.ada])
  return (
    <div className="vr-player na-pemutar">
      {url && !galat && (
        <video
          src={url}
          controls
          autoPlay
          muted
          playsInline
          disablePictureInPicture
          controlsList="nodownload"
          onError={() => setGalat('Browser ini tidak bisa memutar format videonya. Coba buka dasbor lewat Chrome.')}
        />
      )}
      {(galat || !url) && <p>{galat || 'Mengambil video…'}</p>}
      <span className="vr-player__meta">
        {fmtWithDay(parseDate(video.tanggal))}, {video.recordedAt} · {video.duration} detik{video.telat ? ' · terkirim belakangan' : ''}
      </span>
    </div>
  )
}
