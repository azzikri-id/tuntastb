import Logo from '../components/Logo'
import Icon from '../components/Icon'
import { ORANG, inisialNama } from '../data/orang'

/** Di demo inisialnya menuju halaman pilih peran, di sistem asli menuju halaman akun. */
function Saya({ inisial, judul }) {
  const { nyata, saya } = ORANG
  return (
    <a href={nyata ? '#/akun' : '#/masuk'} className="st-island__me" title={nyata ? `${saya.nama}. Buka akun.` : judul}>
      {nyata ? inisialNama(saya.nama) : inisial}
    </a>
  )
}
const TandaDemo = () => <span className="st-island__demo">Demo</span>
const awal = () => (ORANG.nyata ? { href: '#/', title: 'Ke awal' } : { href: '#/', title: 'Ke halaman depan' })

function IslandDokter({ jumlah, akun }) {
  return (
    <header className="st-island-wrap">
      <nav className="st-island" aria-label="Navigasi dokter">
        <a {...awal()} className="st-island__logo">
          <Logo size={24} light />
        </a>
        {!ORANG.nyata && <TandaDemo />}
        <span className="st-island__place">Poli TB</span>
        <div className="st-island__tabs">
          <a href="#/dokter" className={akun ? '' : 'is-on'} aria-current={akun ? undefined : 'page'}>
            Rujukan {jumlah > 0 && <span className="st-island__count">{jumlah}</span>}
          </a>
          {!ORANG.nyata && <a href="#/petugas">Dasbor petugas</a>}
        </div>
        <Saya inisial="DH" judul="dr. Hana · Dokter. Klik untuk ganti peran." />
      </nav>
    </header>
  )
}

export default function IslandNav({ view, videoCount, jumlahRujukan, dokter = view === 'dokter', onSearch, onVideo }) {
  if (dokter) return <IslandDokter jumlah={jumlahRujukan} akun={view === 'akun'} />
  return (
    <header className="st-island-wrap">
      <nav className="st-island" aria-label="Navigasi petugas">
        <a {...awal()} className="st-island__logo">
          <Logo size={24} light />
        </a>
        {!ORANG.nyata && <TandaDemo />}
        <span className="st-island__place">{ORANG.puskesmas.nama}</span>
        <div className="st-island__tabs">
          <a href="#/petugas" className={view === 'today' ? 'is-on' : ''} aria-current={view === 'today' ? 'page' : undefined}>
            Hari ini
          </a>
          <a href="#/kohort" className={view === 'kohort' ? 'is-on' : ''} aria-current={view === 'kohort' ? 'page' : undefined}>
            Kohort
          </a>
          <button onClick={onVideo}>
            Video <span className="st-island__count">{videoCount}</span>
          </button>
          {ORANG.nyata && (
            <a href="#/tim" className={view === 'tim' ? 'is-on' : ''} aria-current={view === 'tim' ? 'page' : undefined}>
              Tim
            </a>
          )}
        </div>
        <button className="st-island__search" onClick={onSearch}>
          <Icon name="search" size={15} />
          <span>Cari pasien atau perintah</span>
          <kbd>Ctrl K</kbd>
        </button>
        <a href="#/daftar" className="st-island__add" title="Daftarkan pasien baru" aria-label="Daftarkan pasien baru">
          <Icon name="plus" size={18} stroke={2.2} />
        </a>
        <Saya inisial="RK" judul="Ns. Rina Kartika · Petugas TB. Klik untuk ganti peran." />
      </nav>
    </header>
  )
}
