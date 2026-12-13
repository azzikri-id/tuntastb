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
  fmtWithDay,
  initials,
} from '../data/patients'

const TODAY_LABEL = {
  o: 'Terverifikasi',
  p: 'Dikonfirmasi PMO',
  v: 'Video menunggu dicek',
  t: 'Belum diminum',
  m: 'Terlewat',
}

const GROUPS = [
  ['merah', 'skor 70 ke atas'],
  ['kuning', 'skor 40–69'],
  ['hijau', 'skor di bawah 40'],
]

function Row({ p, active, done, onSelect }) {
  return (
    <button
      id={`row-${p.id}`}
      className={`st-row tier-${p.tier} ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
      onClick={() => onSelect(p.id)}
      aria-current={active ? 'true' : undefined}
    >
      <span className="st-row__score">{p.score}</span>
      <span className="st-row__main">
        <span className="st-row__name">
          <span className="st-row__nm">{p.name}</span>
          {p.strip[STRIP_DAYS - 1] === 'v' && (
            <span className="st-row__vid" title="Video hari ini menunggu verifikasi">
              <Icon name="video" size={13} />
            </span>
          )}
          <Blister strip={p.strip.slice(-14)} size="xs" cols={14} />
        </span>
        <span className="st-row__why">
          {done ? (
            <>
              <Icon name="check" size={12} stroke={3} /> {done.action} · {done.time}
            </>
          ) : (
            p.reasons[0].text
          )}
        </span>
      </span>
    </button>
  )
}

function Queue({ sum, selected, onSelect, greenOpen, setGreenOpen, handled }) {
  const greenAdh = adherence(sum.by.hijau.flatMap((p) => p.strip))
  return (
    <aside className="st-queue" aria-label="Antrean pasien">
      {GROUPS.map(([tier, hint]) => {
        const list = sum.by[tier]
        const collapsed = tier === 'hijau' && !greenOpen
        return (
          <section key={tier} className={`st-group tier-${tier}`}>
            <header className="st-group__head">
              <span className="tier-dot" />
              <b>{TIER_LABEL[tier]}</b>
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

function activity(p) {
  if (p.log) return p.log.map(([day, text]) => ({ day, text }))
  const out = []
  for (let ago = 0; ago < 6 && out.length < 4; ago++) {
    const code = p.strip[STRIP_DAYS - 1 - ago]
    const day = dayShort(addDays(TODAY, -ago))
    if (code === 'o') out.push({ day, text: 'Video diverifikasi · Ns. Rina' })
    if (code === 'p') out.push({ day, text: `Dikonfirmasi PMO (${p.pmo?.name ?? '-'})` })
    if (code === 'v') out.push({ day, text: 'Video masuk, menunggu verifikasi' })
    if (code === 'm') out.push({ day, text: 'Dosis terlewat, pengingat dikirim ke PMO' })
  }
  if (p.day === 1) out.push({ day: dayShort(TODAY), text: 'Didaftarkan, mulai minum obat hari ini' })
  return out
}

function Detail({ p, handled, onFollowUp, onVideo, onBack }) {
  const today = p.strip[STRIP_DAYS - 1]
  const missed = p.strip.filter((c) => c === 'm').length
  const pmoDays = p.strip.filter((c) => c === 'p').length
  const adh = adherence(p.strip)
  const done = handled[p.id]
  const firstDay = addDays(TODAY, -(STRIP_DAYS - 1))

  return (
    <section className={`st-detail tier-${p.tier}`} aria-label={`Detail ${p.name}`} key={p.id}>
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
        <div className="st-dhead__score">
          <span className="st-dhead__num">{p.score}</span>
          <span className={`pill tier-${p.tier}`}>
            <span className="tier-dot" /> {TIER_LABEL[p.tier]}
          </span>
        </div>
      </header>

      <div className="st-actions">
        <button className="btn btn--sm" onClick={onFollowUp}>
          <Icon name="note" size={16} /> Catat tindak lanjut <kbd className="kbd kbd--dark">A</kbd>
        </button>
        <a className="btn btn--sm btn--ghost" href={`tel:${p.phone}`} onClick={(e) => e.preventDefault()}>
          <Icon name="phone" size={16} /> {p.phone}
        </a>
        {p.pmo ? (
          <span className="st-actions__pmo">
            PMO: <b>{p.pmo.name}</b> ({p.pmo.rel})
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

      {today === 'v' && (
        <button className="st-videobar" onClick={() => onVideo(p.id)}>
          <span className="st-videobar__icon">
            <Icon name="play" size={14} />
          </span>
          <span>
            <b>Video hari ini sudah masuk.</b> Tonton dan verifikasi sekarang.
          </span>
          <kbd className="kbd">V</kbd>
        </button>
      )}

      <div className="st-dgrid">
        <section className="st-card st-why">
          <h3>Mengapa skornya {p.score}?</h3>
          <ScoreBar p={p} />
          <ul className="st-reasons">
            {p.reasons.map((r) => (
              <li key={r.text}>
                <b>+{r.pts}</b>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
          <p className="st-foot">Skor dihitung dari aturan kepatuhan, efek samping, dan jadwal. Bukan diagnosis.</p>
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
            <span className="st-plan__now" style={{ left: `${(p.day / TOTAL_DAYS) * 100}%` }} />
          </div>
          <p className="st-plan__day">
            <b>Hari ke-{p.day}</b> dari {TOTAL_DAYS} · Fase {p.phase}, {p.phaseLeft} hari lagi
          </p>
          <ul className="st-plan__list">
            <li>
              <Icon name="pill" size={16} />
              <span>Ambil obat</span>
              <b className={p.pickupLate ? 't-merah' : ''}>
                {p.pickupLate ? `Terlambat ${p.pickupLate} hari` : fmtWithDay(p.nextPickup)}
              </b>
            </li>
            <li>
              <Icon name="flask" size={16} />
              <span>Cek dahak bulan ke-{p.sputumMonth}</span>
              <b>{fmtWithDay(p.nextSputum)}</b>
            </li>
            <li>
              <Icon name="calendar" size={16} />
              <span>Mulai pengobatan</span>
              <b>{fmtWithDay(p.startDate)}</b>
            </li>
          </ul>
        </section>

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
}

export default function Today({ sumber, sum, selected, onSelect, greenOpen, setGreenOpen, handled, pane, onBack, onFollowUp, onVideo }) {
  const red = sum.by.merah
  const pendingRed = red.filter((p) => !handled[p.id]).length
  return (
    <main className={`st-page st-today is-${pane}`}>
      <div className="st-hello">
        <div>
          <p className="st-date">
            {fmtLong(TODAY)} · pagi
            <span className={`st-sync ${SUMBER[sumber][0]}`} title="Sumber data dasbor">
              {SUMBER[sumber][1]}
            </span>
          </p>
          <p className="st-summary">
            Selamat pagi, Rina.{' '}
            {pendingRed ? (
              <>
                <button className="t-merah" onClick={() => onSelect(red.find((p) => !handled[p.id]).id)}>
                  {pendingRed} pasien
                </button>{' '}
                perlu ditelepon hari ini,{' '}
              </>
            ) : (
              <>Semua pasien merah sudah ditindaklanjuti, </>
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
        <Detail p={selected} handled={handled} onFollowUp={onFollowUp} onVideo={onVideo} onBack={onBack} />
      </div>
    </main>
  )
}
