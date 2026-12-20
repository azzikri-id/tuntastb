import { useState } from 'react'
import Icon from '../components/Icon'
import { Kolom, Layar, NAV_KADER, NAV_PASIEN, NAV_PMO } from './PhoneNav'
import { SARI } from './PatientHome'
import { tabletKdt } from '../data/aturan'
import { JAM_PENGINGAT } from '../data/peristiwa'
import { TOTAL_DAYS, addDays, fmtShort, initials } from '../data/patients'
import { ORANG, inisialNama, namaPmo, sebutPasien } from '../data/orang'

const tgl = (d) => `${fmtShort(d)} ${d.getFullYear()}`

function Kepala({ inisial, nama, sub }) {
  return (
    <header className="ph-akun__kepala">
      <span className="ph-avatar">{inisial}</span>
      <div>
        <p className="ph-title">{nama}</p>
        <p className="ph-hello">{sub}</p>
      </div>
    </header>
  )
}

function Rincian({ judul, baris }) {
  return (
    <>
      <p className="ph-sec">{judul}</p>
      <dl className="ph-card ph-rinci">
        {baris.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

export function Saklar({ nyala, onUbah, children, tab }) {
  return (
    <button className="ph-saklar" role="switch" aria-checked={nyala} onClick={() => onUbah(!nyala)} tabIndex={tab}>
      <span>{children}</span>
      <i aria-hidden="true" />
    </button>
  )
}

function Tautan({ items, onNav, tab }) {
  return (
    <div className="ph-tautan">
      {items.map(([ke, icon, label]) => (
        <button key={label} onClick={() => (typeof ke === 'function' ? ke() : ke.startsWith('#') ? (window.location.hash = ke) : onNav?.(ke))} tabIndex={tab}>
          <Icon name={icon} size={18} /> {label} <Icon name="arrow" size={15} />
        </button>
      ))}
    </div>
  )
}

/** tambahan: pengaturan khusus sistem asli (pemberitahuan HP, ganti PIN). onKeluar kosong = demo. */
export function AkunPasien({ p = SARI, besar, onBesar, onPengingat, onNav, onKeluar, tambahan, interactive = false }) {
  const tab = interactive ? 0 : -1
  const { jam = '07.00', kePmo = true } = p.reminder ?? {}
  const simpan = (ubah) => onPengingat?.({ jam, kePmo, ...ubah })
  return (
    <Layar kelas="ph-se ph-akun" nav={NAV_PASIEN} active="akun" onNav={onNav} interactive={interactive}>
      <Kepala inisial={initials(p.name)} nama={p.name} sub={`${p.id} · ${p.phone}`} />

      <Kolom>
        {!p.akhir && (
          <>
            <p className="ph-sec">Pengingat minum obat</p>
            <div className="ph-chips ph-jam" role="radiogroup" aria-label="Jam pengingat">
              {JAM_PENGINGAT.map((j) => (
                <button key={j} role="radio" aria-checked={j === jam} className={j === jam ? 'is-on' : ''} onClick={() => simpan({ jam: j })} tabIndex={tab}>
                  {j}
                </button>
              ))}
            </div>
            {p.pmo && (
              <Saklar nyala={kePmo} onUbah={(v) => simpan({ kePmo: v })} tab={tab}>
                Beri tahu {namaPmo(p)} kalau saya belum minum 2 jam setelahnya
              </Saklar>
            )}
          </>
        )}
        <Saklar nyala={besar} onUbah={(v) => onBesar?.(v)} tab={tab}>
          Huruf lebih besar
        </Saklar>
        {tambahan}
      </Kolom>

      <Kolom>
        <Rincian
          judul="Pengobatan saya"
          baris={[
            ['Obat', `KDT, ${tabletKdt(p.weight) ?? 4} tablet per hari`],
            ['Mulai', tgl(p.startDate)],
            ['Perkiraan selesai', tgl(addDays(p.startDate, TOTAL_DAYS - 1))],
            ['Pendamping (PMO)', p.pmo ? `${p.pmo.name}, ${p.pmo.rel}` : 'belum ada'],
            ['Petugas TB', ORANG.petugas.nama],
          ]}
        />

        <p className="ph-sec">Lainnya</p>
        <Tautan
          items={[
            ...(p.akhir
              ? []
              : [
                  ['jadwal', 'calendar', 'Jadwal ke puskesmas'],
                  ['pesan', 'chat', 'Pesan ke petugas'],
                ]),
            ['panduan', 'book', 'Panduan'],
            [onKeluar ?? 'masuk', 'logout', 'Keluar'],
          ]}
          onNav={onNav}
          tab={tab}
        />
        <p className="ph-dose__note">
          {p.consent === false
            ? 'Kamu memilih tanpa video. Dosis dikonfirmasi PMO.'
            : 'Video hanya dilihat petugas TB dan dihapus setelah dicek. Izin bisa dicabut kapan saja lewat petugas.'}
        </p>
      </Kolom>
    </Layar>
  )
}

export function AkunPmo({ p = SARI, onNav, onKeluar, tambahan, interactive = false }) {
  const dia = sebutPasien(p)
  const nama = ORANG.saya?.nama ?? 'Dimas'
  const tab = interactive ? 0 : -1
  const [kabar, setKabar] = useState(true)
  return (
    <Layar kelas="ph-se ph-akun" nav={NAV_PMO} active="pmo-akun" onNav={onNav} interactive={interactive}>
      <Kepala inisial={inisialNama(nama)} nama={nama} sub="Pengawas Menelan Obat (PMO)" />
      <Kolom>
        <Rincian
          judul="Yang didampingi"
          baris={[
            ['Pasien', ORANG.nyata ? p.name : `${p.name} (ibu)`],
            ['Pengobatan', `hari ke-${p.day} dari ${TOTAL_DAYS}`],
            ['Jam minum obat', p.reminder?.jam ?? '07.00'],
            ['Puskesmas', ORANG.puskesmas.nama.replace(/^Puskesmas /, '')],
          ]}
        />
      </Kolom>
      <Kolom>
        <p className="ph-sec">Pemberitahuan</p>
        {tambahan ?? (
          <Saklar nyala={kabar} onUbah={setKabar} tab={tab}>
            Kabari saya kalau {dia} melapor keluhan
          </Saklar>
        )}
        <p className="ph-dose__note">Pemberitahuan “belum minum obat” diatur oleh {dia} dari HP-nya.</p>
        <p className="ph-sec">Lainnya</p>
        <Tautan
          items={[
            ['pmo-panduan', 'book', 'Panduan pendamping'],
            [onKeluar ?? '#/masuk', 'logout', 'Keluar'],
          ]}
          onNav={onNav}
          tab={tab}
        />
      </Kolom>
    </Layar>
  )
}

export function AkunKader({ jumlah = 0, onNav, onKeluar, tambahan, interactive = false }) {
  const nama = ORANG.saya?.nama ?? ORANG.kader.nama
  const wilayah = ORANG.saya?.wilayah
  const tab = interactive ? 0 : -1
  const [siap, setSiap] = useState(true)
  return (
    <Layar kelas="ph-se ph-akun" nav={NAV_KADER} active="kd-akun" onNav={onNav} interactive={interactive}>
      <Kepala
        inisial={ORANG.nyata ? inisialNama(nama) : 'PU'}
        nama={nama}
        sub={ORANG.nyata ? `Kader kesehatan ${wilayah?.length ? `Desa ${wilayah.join(', ')}` : 'semua desa'}` : 'Kader kesehatan Desa Sukamaju'}
      />
      <Kolom>
        <Rincian
          judul="Wilayah"
          baris={[
            ['Puskesmas', ORANG.puskesmas.nama.replace(/^Puskesmas /, '')],
            ['Petugas TB', ORANG.petugas.nama],
            [ORANG.nyata ? 'Laporan 14 hari terakhir' : 'Laporan terkirim hari ini', String(jumlah)],
          ]}
        />
      </Kolom>
      <Kolom>
        <p className="ph-sec">{tambahan ? 'Pemberitahuan' : 'Kesediaan'}</p>
        {tambahan ?? (
          <Saklar nyala={siap} onUbah={setSiap} tab={tab}>
            Bisa menerima tugas kunjungan minggu ini
          </Saklar>
        )}
        <div className="ph-info">
          <Icon name="lock" size={16} />
          <p>Jangan menyebut penyakit pasien ke tetangga atau orang lain. Cukup bilang kunjungan dari puskesmas.</p>
        </div>
        <Tautan items={[[onKeluar ?? '#/masuk', 'logout', 'Keluar']]} onNav={onNav} tab={tab} />
      </Kolom>
    </Layar>
  )
}
