import Blister from '../components/Blister'
import Icon from '../components/Icon'
import {
  STRIP_DAYS,
  TIER_LABEL,
  TODAY,
  TOTAL_DAYS,
  INTENSIVE_DAYS,
  addDays,
  adherence,
  dayShort,
  fmtLong,
  fmtShort,
  fmtWithDay,
  initials,
  jamLokal,
  kabarUtama,
  parseDate,
  toISODate,
  waktuSingkat,
} from '../data/patients'
import { BULAN_DAHAK, HASIL_AKHIR, kalimatPeristiwa, syaratDahak } from '../data/peristiwa'
import { ORANG, namaDepan, waktuHari } from '../data/orang'
import KabarLapangan from './KabarLapangan'

const TODAY_LABEL = {
  o: 'Terverifikasi',
  p: 'Dikonfirmasi PMO',
  v: 'Video menunggu dicek',
  t: 'Belum diminum',
  m: 'Terlewat',
  '-': 'Tidak dihitung',
}

const GROUPS = [
  ['merah', 'skor 70 ke atas'],
  ['kuning', 'skor 40–69'],
  ['hijau', 'skor di bawah 40'],
  ['selesai', 'pengobatan ditutup'],
]

function Row({ p, active, done, onSelect }) {
  return (
    <button
      id={`row-${p.id}`}
      className={`st-row tier-${p.tier} ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
      onClick={() => onSelect(p.id)}
      aria-current={active ? 'true' : undefined}
    >
      <span className="st-row__score">{p.akhir ? <Icon name={HASIL_AKHIR[p.akhir.hasil].baik ? 'check' : 'flag'} size={16} stroke={2.4} /> : p.score}</span>
      <span className="st-row__main">
        <span className="st-row__name">
          <span className="st-row__nm">{p.name}</span>
          {(p.videos?.length || p.strip[STRIP_DAYS - 1] === 'v') && (
            <span className="st-row__vid" title="Ada video menunggu verifikasi">
              <Icon name="video" size={13} />
            </span>
          )}
          <Blister strip={p.strip.slice(-14)} size="xs" cols={14} />
        </span>
        <span className="st-row__why">
          {done ? (
            <>
              <Icon name="check" size={12} stroke={3} />
              <span>
                {done.action} · {done.time}
              </span>
            </>
          ) : (
            <span>{p.reasons[0].text}</span>
          )}
        </span>
      </span>
    </button>
  )
}

const ICON_KABAR = { keluhan: 'note', pesan: 'chat', kunjungan: 'house', skrining: 'people' }

/** Yang baru masuk dari HP pasien dan kader dan belum ditanggapi, ditambah pasien yang siap ditutup. */
function KabarMasuk({ sum, onSelect }) {
  if (!sum.masuk.length && !sum.siapTutup.length) return null
  return (
    <section className="st-masuk">
      <header>
        <b>Kabar masuk</b>
        {sum.masuk.length > 0 && <span className="st-group__n">{sum.masuk.length}</span>}
      </header>
      <ul>
        {sum.masuk.slice(0, 5).map((p) => {
          const e = kabarUtama(p)
          return (
            <li key={p.id}>
              <button onClick={() => onSelect(p.id)} className={e.tingkat === 'berat' ? 'is-berat' : ''}>
                <Icon name={ICON_KABAR[e.jenis]} size={16} />
                <span>
                  <b>{p.name}</b> {kalimatPeristiwa(e)}
                </span>
                <time>{waktuSingkat(e)}</time>
              </button>
            </li>
          )
        })}
        {sum.siapTutup.map((p) => (
          <li key={p.id}>
            <button onClick={() => onSelect(p.id)}>
              <Icon name="flag" size={16} />
              <span>
                <b>{p.name}</b> Sampai di hari ke-{p.day}. Catat dahak akhir lalu tutup pengobatannya.
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Queue({ sum, selected, onSelect, greenOpen, setGreenOpen, handled }) {
  const greenAdh = adherence(sum.by.hijau.flatMap((p) => p.strip))
  return (
    <aside className="st-queue" aria-label="Antrean pasien">
      <KabarMasuk sum={sum} onSelect={onSelect} />
      {GROUPS.map(([tier, hint]) => {
        const list = sum.by[tier]
        if (tier === 'selesai' && !list.length) return null
        const collapsed = tier === 'hijau' && !greenOpen
        return (
          <section key={tier} className={`st-group tier-${tier}`}>
            <header className="st-group__head">
              <span className="tier-dot" />
              <b>{TIER_LABEL[tier] ?? 'Selesai'}</b>
              <span className="st-group__n">{list.length}</span>
              <span className="st-group__hint">{hint}</span>
              {tier === 'hijau' && (
                <button className="st-group__toggle" onClick={() => setGreenOpen(!greenOpen)}>
                  {greenOpen ? 'Lipat' : 'Tampilkan'}
                </button>
              )}
            </header>
            {collapsed ? (
              <button className="st-fold" onClick={() => setGreenOpen(true)}>
                <span className="st-fold__wall" aria-hidden="true">
                  {list.slice(0, 24).map((p) => (
                    <i key={p.id} className={p.strip[STRIP_DAYS - 2] === 'm' ? 'is-miss' : ''} />
                  ))}
                </span>
                <span>
                  Kepatuhan 28 hari rata-rata <b>{greenAdh}%</b>. Tidak ada yang perlu dikerjakan.
                </span>
              </button>
            ) : (
              list.map((p) => (
                <Row key={p.id} p={p} active={p.id === selected.id} done={handled[p.id]} onSelect={onSelect} />
              ))
            )}
          </section>
        )
      })}
    </aside>
  )
}

function ScoreBar({ p }) {
  return (
    <div className="st-scorebar">
      <div className="st-scorebar__track">
        {p.reasons.map((r, i) => (
          <span key={r.text} style={{ width: `${r.pts}%`, '--o': 1 - i * 0.2 }} />
        ))}
      </div>
      <div className="st-scorebar__ticks" aria-hidden="true">
        <span style={{ left: '40%' }}>40</span>
        <span style={{ left: '70%' }}>70</span>
      </div>
    </div>
  )
}

const KALIMAT_DOSIS = { o: 'Video diterima', p: 'Dikonfirmasi PMO', v: 'Video masuk, menunggu dicek', m: 'Dosis terlewat', h: 'Obat ditahan atas arahan puskesmas' }
/** Sistem asli: semua catatan digabung dengan dosis 14 hari terakhir, dari yang terbaru. */
function aktivitasAsli(p) {
  const catatan = p.events
    .filter((e) => e.jenis !== 'dosis')
    .map((e) => ({ at: e.at, day: waktuSingkat(e), text: `${kalimatPeristiwa(e)}${e.oleh && e.jenis !== 'dokter' ? ` · ${e.oleh}` : ''}` }))
  const dosis = p.strip.slice(-14).flatMap((c, i) => {
    const tgl = addDays(TODAY, i - 13)
    return KALIMAT_DOSIS[c] ? [{ at: `${toISODate(tgl)}T00:00`, day: i === 13 ? 'hari ini' : fmtShort(tgl), text: KALIMAT_DOSIS[c] }] : []
  })
  return [...catatan, ...dosis].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 14)
}

/** Catatan hari ini (jam di kiri), lalu riwayat hari-hari sebelumnya (nama hari di kiri). */
function activity(p) {
  if (ORANG.nyata) return aktivitasAsli(p)
  const hariIni = p.events
    .filter((e) => !e.dasar && e.jenis !== 'pengingat')
    .map((e) => ({ day: jamLokal(e.at), text: kalimatPeristiwa(e) }))
    .reverse()
  if (p.log) return [...hariIni, ...p.log.map(([day, text]) => ({ day, text }))]
  const out = []
  const dosisHariIni = p.events.some((e) => !e.dasar && (e.jenis === 'dosis' || e.jenis === 'verifikasi'))
  for (let ago = dosisHariIni ? 1 : 0; ago < 6 && out.length < 4; ago++) {
    const code = p.strip[STRIP_DAYS - 1 - ago]
    const day = dayShort(addDays(TODAY, -ago))
    if (ago === 1 && p.keluhan?.dasar) out.push({ day, text: kalimatPeristiwa(p.keluhan) })
    if (code === 'o') out.push({ day, text: 'Video diverifikasi · Ns. Rina' })
    if (code === 'p') out.push({ day, text: `Dikonfirmasi PMO (${p.pmo?.name ?? '-'})` })
    if (code === 'v') out.push({ day, text: 'Video masuk, menunggu verifikasi' })
    if (code === 'm') out.push({ day, text: 'Dosis terlewat, pengingat dikirim ke PMO' })
  }
  if (p.day === 1) out.push({ day: dayShort(TODAY), text: 'Didaftarkan, mulai minum obat hari ini' })
  return [...hariIni, ...out]
}

function Detail({ p, handled, onDialog, onBalas, onVideo, onBack, Panel }) {
  const today = p.strip[STRIP_DAYS - 1]
  const missed = p.strip.filter((c) => c === 'm').length
  const pmoDays = p.strip.filter((c) => c === 'p').length
  const adh = adherence(p.strip)
  const done = handled[p.id]
  const firstDay = addDays(TODAY, -(STRIP_DAYS - 1))
  const akhir = p.akhir && HASIL_AKHIR[p.akhir.hasil]
  const total = p.reasons.reduce((s, r) => s + r.pts, 0)
  const asli = ORANG.nyata
  const tertua = p.videos?.[0] // sistem asli: video yang paling lama menunggu

  return (
    <section className={`st-detail tier-${p.akhir ? 'selesai' : p.tier}`} aria-label={`Detail ${p.name}`} key={p.id}>
      <button className="st-back" onClick={onBack}>
        <Icon name="back" size={16} /> Daftar pasien
      </button>

      <header className="st-dhead">
        <span className="st-avatar">{initials(p.name)}</span>
        <div className="st-dhead__who">
          <h2>{p.name}</h2>
          <p>
            {p.age} th · {p.sex === 'L' ? 'Laki-laki' : 'Perempuan'} · {p.id} · {p.desa} RT {p.rt}
          </p>
        </div>
        {akhir ? (
          <div className="st-dhead__score">
            <span className="st-dhead__akhir">{akhir.label}</span>
            <span className="pill">ditutup {waktuSingkat(p.akhir)}</span>
          </div>
        ) : (
          <div className="st-dhead__score">
            <span className="st-dhead__num">{p.score}</span>
            <span className={`pill tier-${p.tier}`}>
              <span className="tier-dot" /> {TIER_LABEL[p.tier]}
            </span>
          </div>
        )}
      </header>

      <div className="st-actions">
        {!akhir && (
          <button className="btn btn--sm" onClick={() => onDialog('tindak')}>
            <Icon name="note" size={16} /> Catat tindak lanjut <kbd className="kbd kbd--dark">A</kbd>
          </button>
        )}
        {(!asli || p.phone) && (
          <a className="btn btn--sm btn--ghost" href={`tel:${p.phone}`} onClick={(e) => !asli && e.preventDefault()}>
            <Icon name="phone" size={16} /> {p.phone}
          </a>
        )}
        {p.pmo ? (
          <span className="st-actions__pmo">
            PMO: <b>{p.pmo.name}</b> ({p.pmo.rel})
            {p.pmo.phone && (
              <>
                {' '}
                <a href={`tel:${p.pmo.phone}`}>{p.pmo.phone}</a>
              </>
            )}
          </span>
        ) : (
          <span className="st-actions__pmo st-actions__pmo--none">Belum ada PMO</span>
        )}
        {done && (
          <span className="st-done">
            <Icon name="check" size={14} stroke={3} /> {done.action} · {done.time}
          </span>
        )}
      </div>

      {(asli ? tertua : today === 'v') && !akhir && (
        <button className="st-videobar" onClick={() => onVideo(p.id)}>
          <span className="st-videobar__icon">
            <Icon name="play" size={14} />
          </span>
          <span>
            <b>{!tertua || tertua.tanggal === toISODate(TODAY) ? 'Video hari ini sudah masuk.' : `Video ${fmtWithDay(parseDate(tertua.tanggal))} belum dicek.`}</b> Tonton dan verifikasi sekarang.
          </span>
          <kbd className="kbd">V</kbd>
        </button>
      )}

      <div className="st-dgrid">
        <KabarLapangan p={p} onBalas={(teks) => onBalas(p.id, teks)} />
        <section className="st-card st-why">
          <h3>Mengapa skornya {p.score}?</h3>
          <ScoreBar p={p} />
          <ul className="st-reasons">
            {p.reasons.map((r) => (
              <li key={r.text}>
                <b>{r.pts ? `+${r.pts}` : '0'}</b>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
          <p className="st-foot">
            Skor dihitung dari aturan kepatuhan, efek samping, dan jadwal{total > 100 ? `. Jumlahnya ${total}, dibatasi 100` : ''}. Bukan diagnosis.
          </p>
        </section>

        <section className="st-card st-strip">
          <h3>28 hari terakhir</h3>
          <div className="st-strip__body">
            <div>
              <div className="st-strip__days" aria-hidden="true">
                {Array.from({ length: 7 }).map((_, i) => (
                  <span key={i}>{dayShort(addDays(firstDay, i))}</span>
                ))}
              </div>
              <Blister strip={p.strip} size="md" cols={7} showDates animate step={16} />
              <p className="st-strip__range">
                {fmtWithDay(firstDay)} – {fmtWithDay(TODAY)}
              </p>
            </div>
            <dl className="st-stats">
              <div>
                <dt>Kepatuhan</dt>
                <dd>{p.day > 1 ? `${adh}%` : '—'}</dd>
              </div>
              <div>
                <dt>Terlewat</dt>
                <dd className={missed ? 't-merah' : ''}>{missed} dosis</dd>
              </div>
              <div>
                <dt>Tanpa video (PMO)</dt>
                <dd>{pmoDays} hari</dd>
              </div>
              <div>
                <dt>Hari ini</dt>
                <dd className="st-stats__small">{TODAY_LABEL[today]}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="st-card st-plan">
          <h3>Pengobatan</h3>
          <div className="st-plan__track" aria-label={`Hari ke-${p.day} dari ${TOTAL_DAYS}`}>
            <span className="st-plan__int" style={{ width: `${(INTENSIVE_DAYS / TOTAL_DAYS) * 100}%` }} />
            <span className="st-plan__now" style={{ left: `${Math.min(100, (p.day / TOTAL_DAYS) * 100)}%` }} />
          </div>
          <p className="st-plan__day">
            <b>Hari ke-{p.day}</b> dari {TOTAL_DAYS} · Fase {p.phase}
            {p.phaseLeft > 0 ? `, ${p.phaseLeft} hari lagi` : ', hari terakhir'}
          </p>
          <ul className="st-plan__list">
            {(p.day < TOTAL_DAYS || p.pickupLate > 0) && !akhir && (
              <li>
                <Icon name="pill" size={16} />
                <span>Ambil obat</span>
                <b className={p.pickupLate ? 't-merah' : ''}>
                  {p.pickupLate ? `Terlambat ${p.pickupLate} hari` : fmtWithDay(p.nextPickup)}
                </b>
              </li>
            )}
            {!akhir && !p.dahak.some((d) => d.bulan === p.sputumMonth) && (
              <li>
                <Icon name="flask" size={16} />
                <span>Cek dahak bulan ke-{p.sputumMonth}</span>
                <b>{fmtWithDay(p.nextSputum)}</b>
              </li>
            )}
            <li>
              <Icon name="calendar" size={16} />
              <span>Mulai pengobatan</span>
              <b>{fmtWithDay(p.startDate)}</b>
            </li>
          </ul>
          {p.dahak.length > 0 && (
            <ul className="st-dahak" aria-label="Hasil cek dahak">
              {p.dahak.map((d) => (
                <li key={d.bulan} className={`is-${d.hasil}`}>
                  Dahak {BULAN_DAHAK[d.bulan]} <b>{d.hasil}</b>
                </li>
              ))}
            </ul>
          )}
          {!akhir && (
            <div className="st-plan__aksi">
              {asli && (
                <button className="btn btn--sm btn--ghost" onClick={() => onDialog('ambil')}>
                  <Icon name="pill" size={15} /> Catat ambil obat
                </button>
              )}
              {!syaratDahak(p.day)[2] && (
                <button className="btn btn--sm btn--ghost" onClick={() => onDialog('dahak')}>
                  <Icon name="flask" size={15} /> Catat hasil dahak
                </button>
              )}
              <button className={`btn btn--sm ${p.day >= TOTAL_DAYS ? '' : 'btn--ghost'}`} onClick={() => onDialog('tutup')}>
                <Icon name="flag" size={15} /> Tutup pengobatan
              </button>
            </div>
          )}
          {akhir && asli && (
            <div className="st-plan__aksi">
              <button className="btn btn--sm btn--ghost" onClick={() => onDialog('buka')}>
                Salah menutup? Buka lagi
              </button>
            </div>
          )}
        </section>

        {Panel && <Panel p={p} onDialog={onDialog} />}

        <section className="st-card st-log">
          <h3>Aktivitas terakhir</h3>
          <ol>
            {activity(p).map((a, i) => (
              <li key={i}>
                <span>{a.day}</span>
                {a.text}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </section>
  )
}

const SUMBER = {
  memuat: ['is-wait', 'Menghubungkan database…'],
  d1: ['is-ok', 'Tersimpan di Cloudflare D1'],
  lokal: ['is-off', 'Data lokal (tanpa database)'],
  asli: ['is-ok', 'Diperbarui otomatis'],
}

export default function Today({ sumber, sum, selected, onSelect, greenOpen, setGreenOpen, handled, pane, onBack, onDialog, onBalas, onVideo, Panel }) {
  const red = sum.by.merah
  const pendingRed = red.filter((p) => !handled[p.id]).length
  return (
    <main className={`st-page st-today is-${pane}`}>
      <div className="st-hello">
        <div>
          <p className="st-date">
            {fmtLong(TODAY)} · {waktuHari()}
            <span className={`st-sync ${SUMBER[sumber][0]}`} title="Sumber data dasbor">
              {SUMBER[sumber][1]}
            </span>
          </p>
          <p className="st-summary">
            Selamat {waktuHari()}, {ORANG.nyata ? namaDepan(ORANG.saya.nama) : 'Rina'}.{' '}
            {pendingRed ? (
              <>
                <button className="t-merah" onClick={() => onSelect(red.find((p) => !handled[p.id]).id)}>
                  {pendingRed} pasien
                </button>{' '}
                perlu ditelepon hari ini,{' '}
              </>
            ) : (
              <>{red.length ? 'Semua pasien merah sudah ditindaklanjuti, ' : ORANG.nyata ? 'Tidak ada pasien merah hari ini, ' : 'Semua pasien merah sudah ditindaklanjuti, '}</>
            )}
            <button className="t-kuning" onClick={() => onVideo()}>
              {sum.videos.length} video
            </button>{' '}
            menunggu verifikasi, dan{' '}
            <button className="t-hijau" onClick={() => setGreenOpen(true)}>
              {sum.by.hijau.length} pasien
            </button>{' '}
            berjalan sesuai jalur.
          </p>
        </div>
        <ul className="st-keys" aria-label="Pintasan papan ketik">
          <li>
            <kbd className="kbd">J</kbd>
            <kbd className="kbd">K</kbd> pindah pasien
          </li>
          <li>
            <kbd className="kbd">A</kbd> tindak lanjut
          </li>
          <li>
            <kbd className="kbd">V</kbd> verifikasi video
          </li>
          <li>
            <kbd className="kbd">Ctrl</kbd>
            <kbd className="kbd">K</kbd> cari
          </li>
        </ul>
      </div>

      <div className="st-main">
        <Queue
          sum={sum}
          selected={selected}
          onSelect={onSelect}
          greenOpen={greenOpen}
          setGreenOpen={setGreenOpen}
          handled={handled}
        />
        <Detail p={selected} handled={handled} onDialog={onDialog} onBalas={onBalas} onVideo={onVideo} onBack={onBack} Panel={Panel} />
      </div>
    </main>
  )
}
