import Logo from '../components/Logo'
import Icon from '../components/Icon'

function IslandDokter({ jumlah }) {
  return (
    <header className="st-island-wrap">
      <nav className="st-island" aria-label="Navigasi dokter">
        <a href="#/" className="st-island__logo" title="Ke halaman depan">
          <Logo size={24} light />
        </a>
        <span className="st-island__place">Poli TB</span>
        <div className="st-island__tabs">
          <a href="#/dokter" className="is-on" aria-current="page">
            Rujukan {jumlah > 0 && <span className="st-island__count">{jumlah}</span>}
          </a>
          <a href="#/petugas">Dasbor petugas</a>
        </div>
        <a href="#/masuk" className="st-island__me" title="dr. Hana · Dokter. Klik untuk keluar.">
          DH
        </a>
      </nav>
    </header>
  )
}

export default function IslandNav({ view, videoCount, jumlahRujukan, onSearch, onVideo }) {
  if (view === 'dokter') return <IslandDokter jumlah={jumlahRujukan} />
  return (
    <header className="st-island-wrap">
      <nav className="st-island" aria-label="Navigasi petugas">
        <a href="#/" className="st-island__logo" title="Ke halaman depan">
          <Logo size={24} light />
        </a>
        <span className="st-island__place">Puskesmas Sukamaju</span>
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
        </div>
        <button className="st-island__search" onClick={onSearch}>
          <Icon name="search" size={15} />
          <span>Cari pasien atau perintah</span>
          <kbd>Ctrl K</kbd>
        </button>
        <a href="#/daftar" className="st-island__add" title="Daftarkan pasien baru" aria-label="Daftarkan pasien baru">
          <Icon name="plus" size={18} stroke={2.2} />
        </a>
        <a href="#/masuk" className="st-island__me" title="Ns. Rina Kartika · Petugas TB. Klik untuk keluar.">
          RK
        </a>
      </nav>
    </header>
  )
}
