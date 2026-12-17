import { Fragment, useEffect, useRef, useState } from 'react'
import Logo from '../components/Logo'
import Icon from '../components/Icon'
import Blister from '../components/Blister'
import CountUp from '../components/CountUp'
import PhoneFrame from '../components/PhoneFrame'
import PatientHome from '../screens/PatientHome'
import RecordScreen from '../screens/RecordScreen'
import Milestone from '../screens/Milestone'
import { useInView, useRevealAll } from '../hooks/useInView'
import { useFitScale } from '../hooks/useFitScale'
import { PATIENTS, TIER_LABEL, summarize } from '../data/patients'

const HERO_STRIP = Array.from({ length: 28 }, (_, i) => (i === 9 ? 'm' : i === 16 || i === 22 ? 'p' : i === 27 ? 't' : 'o'))
const HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function scrollToId(e, id) {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/* ---------------- header ---------------- */
function TopBar() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const links = [
    ['masalah', 'Masalahnya'],
    ['cara-kerja', 'Cara kerja'],
    ['petugas', 'Untuk petugas'],
    ['prinsip', 'Prinsip'],
  ]
  return (
    <header className={`lp-bar ${scrolled ? 'is-scrolled' : ''}`}>
      <a href="#/" className="lp-bar__logo" aria-label="TuntasTB, ke atas" onClick={(e) => scrollToId(e, 'top')}>
        <Logo />
      </a>
      <nav className="lp-bar__nav" aria-label="Bagian halaman">
        {links.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={(e) => scrollToId(e, id)}>
            {label}
          </a>
        ))}
      </nav>
      <div className="lp-bar__aksi">
        <a className="btn btn--ghost btn--sm" href="#/masuk">
          Coba demo
        </a>
        <a className="btn btn--sm" href="/app">
          Masuk <Icon name="arrow" size={16} className="arrow" />
        </a>
      </div>
    </header>
  )
}

/* ---------------- hero ---------------- */
function Hero() {
  const words = '180 hari minum obat. Kami temani sampai'.split(' ')
  return (
    <section className="lp-hero" id="top">
      <div className="lp-hero__copy">
        <p className="lp-eyebrow lp-rise" style={{ '--i': 0 }}>
          <span className="lp-eyebrow__dot" /> Pendamping pengobatan TBC untuk pasien &amp; puskesmas
        </p>
        <h1 className="lp-hero__title">
          {words.map((w, i) => (
            <Fragment key={i}>
              <span className="lp-word" style={{ '--i': i + 1 }}>
                {w}
              </span>{' '}
            </Fragment>
          ))}
          <span className="lp-word lp-word--mark" style={{ '--i': words.length + 1 }}>
            tuntas.
            <svg viewBox="0 0 220 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 15c40-9 92-12 140-8 28 2 50 5 72 9" pathLength="1" />
            </svg>
          </span>
        </h1>
        <p className="lp-lead lp-rise" style={{ '--i': 9 }}>
          TuntasTB merekam minum obat lewat video 15 detik, mengeceknya otomatis, lalu memberi tahu petugas puskesmas siapa yang
          mulai tertinggal, sebelum ia benar-benar berhenti berobat.
        </p>
        <div className="lp-hero__cta lp-rise" style={{ '--i': 10 }}>
          <a className="btn" href="#/petugas">
            Lihat dasbor petugas <Icon name="arrow" size={18} className="arrow" />
          </a>
          <a className="btn btn--ghost" href="#/pasien">
            Coba aplikasi pasien
          </a>
        </div>
        <p className="lp-hero__note lp-rise" style={{ '--i': 11 }}>
          Dua tombol ini membuka demo: tanpa akun, semua datanya fiktif.
        </p>
      </div>

      <div className="lp-hero__art" aria-hidden="true">
        <div className="lp-pack">
          <div className="lp-pack__head">
            <span>Strip 28 hari</span>
            <span className="lp-pack__stamp">Fase intensif</span>
          </div>
          <div className="lp-pack__days">
            {HARI.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          <Blister strip={HERO_STRIP} size="lg" cols={7} tone="dark" animate delay={700} step={55} />
          <div className="lp-pack__foot">
            <span>26 dari 27 dosis diminum · hari ke-28 dari 180</span>
          </div>
        </div>
        <div className="lp-hero__phone">
          <PhoneFrame scale={0.66}>
            <PatientHome today="t" />
          </PhoneFrame>
        </div>
        <div className="lp-hero__tag">
          <Icon name="check" size={16} stroke={2.6} />
          <span>
            <b>Video diverifikasi</b>
            <br />
            Ns. Rina · 07.12
          </span>
        </div>
      </div>
    </section>
  )
}

/* ---------------- angka ---------------- */
function Numbers() {
  return (
    <section className="lp-numbers" aria-label="Angka penting">
      <div className="lp-numbers__grid">
        <div className="reveal">
          <p className="lp-num">
            <CountUp to={1.09} decimals={2} />
            <small> juta</small>
          </p>
          <p>perkiraan kasus TBC baru di Indonesia pada 2023. Terbanyak kedua di dunia.</p>
          <cite>WHO Global Tuberculosis Report 2024</cite>
        </div>
        <div className="reveal" style={{ '--d': 1 }}>
          <p className="lp-num">
            <CountUp to={70} suffix="%" />
            <small className="lp-num__vs"> vs </small>
            <span className="lp-num__dim">
              <CountUp to={31} suffix="%" />
            </span>
          </p>
          <p>pasien dengan pengawasan video yang mencapai ≥80% dosis teramati, dibanding pengawasan tatap muka.</p>
          <cite>Story dkk., The Lancet, 2019</cite>
        </div>
        <div className="reveal" style={{ '--d': 2 }}>
          <p className="lp-num">
            <CountUp to={6} />
            <small> bulan</small>
          </p>
          <p>lama standar pengobatan TBC sensitif obat. Berhenti di tengah jalan bisa membuat kuman kebal obat.</p>
          <cite>Pedoman nasional tata laksana TBC</cite>
        </div>
      </div>
    </section>
  )
}

/* ---------------- masalah: garis waktu ---------------- */
const MARKS = [
  { day: 1, title: 'Hari 1', text: 'Diagnosis, mulai minum obat' },
  { day: 21, title: 'Minggu ke-3', text: 'Batuk mereda, badan terasa enak' },
  { day: 56, title: 'Hari 56', text: 'Cek dahak, masuk fase lanjutan' },
  { day: 150, title: 'Bulan ke-5', text: 'Cek dahak' },
  { day: 180, title: 'Hari 180', text: 'Tuntas' },
]

function Timeline() {
  const [ref, inView] = useInView({ threshold: 0.4 })
  return (
    <div ref={ref} className={`lp-tl ${inView ? 'is-in' : ''}`}>
      <div className="lp-tl__zone" style={{ left: `${(28 / 180) * 100}%`, width: `${(72 / 180) * 100}%` }}>
        <span>Masa rawan putus obat</span>
      </div>
      <div className="lp-tl__track">
        <span className="lp-tl__seg lp-tl__seg--int" style={{ width: `${(56 / 180) * 100}%` }} />
        <span className="lp-tl__seg lp-tl__seg--lan" />
      </div>
      {MARKS.map((m, i) => (
        <div
          key={m.day}
          className={`lp-tl__mark ${i % 2 ? 'is-down' : ''} ${m.day === 180 ? 'is-end' : ''} ${m.day === 1 ? 'is-start' : ''}`}
          style={{ left: `${((m.day - 1) / 179) * 100}%`, '--i': i }}
        >
          <span className="lp-tl__pin" />
          <span className="lp-tl__txt">
            <b>{m.title}</b>
            <span>{m.text}</span>
          </span>
        </div>
      ))}
    </div>
  )
}

function Problem() {
  return (
    <section className="lp-sec lp-problem" id="masalah">
      <div className="lp-wrap">
        <p className="lp-kicker reveal">Masalahnya</p>
        <h2 className="lp-h2 reveal">
          Bagian tersulit bukan diagnosis.
          <br />
          Tapi minggu-minggu setelah badan terasa sehat.
        </h2>
        <p className="lp-sub reveal" style={{ '--d': 1 }}>
          Setelah beberapa minggu minum obat, batuk mereda dan pasien merasa sudah sembuh. Di situ dosis mulai terlewat, padahal
          kuman belum habis. Pengawasan menelan obat (PMO) bergantung pada keluarga yang juga sibuk, dan petugas puskesmas baru tahu
          setelah pasien tidak datang mengambil obat.
        </p>
        <div className="lp-tl-scroll">
          <Timeline />
        </div>
        <ul className="lp-tl-legend reveal">
          <li>
            <span className="lp-tl-legend__int" /> Fase intensif · 56 hari, obat 4 macam
          </li>
          <li>
            <span className="lp-tl-legend__lan" /> Fase lanjutan · 124 hari, obat 2 macam
          </li>
          <li>
            <span className="lp-tl-legend__zone" /> Masa rawan putus obat
          </li>
        </ul>
      </div>
    </section>
  )
}

/* ---------------- cara kerja: cerita bergulir ---------------- */
const STEPS = [
  {
    n: '01',
    title: 'Rekam 15 detik saat minum obat',
    text: 'Pasien tidak perlu ke puskesmas setiap hari. Cukup merekam diri saat menelan obat di rumah. Kalau sinyal lemah, video disimpan dulu dan terkirim otomatis begitu ada jaringan.',
    tags: ['Video 15 detik', 'Bisa luring', 'Panduan oval wajah'],
  },
  {
    n: '02',
    title: 'Dicek mesin, dipastikan manusia',
    text: 'Model AI memeriksa wajah, tablet, dan gerakan menelan. Petugas cukup mengonfirmasi, dan video yang meragukan ditandai supaya dilihat lebih teliti. Pasien langsung tahu dosisnya tercatat.',
    tags: ['Pra-cek AI', 'Verifikasi petugas', 'Konfirmasi PMO'],
  },
  {
    n: '03',
    title: 'Setiap tonggak dirayakan',
    text: 'Strip 180 hari terisi sedikit demi sedikit. Saat fase intensif selesai, pasien mendapat kabar baik yang bisa diteruskan ke keluarga, bukan hanya pengingat dan teguran.',
    tags: ['Strip kemajuan', 'Kabar ke keluarga'],
  },
]

function StepScreen({ i, active }) {
  if (i === 0) return <RecordScreen autoplay active={active} />
  if (i === 1) return <PatientHome today="v" />
  return <Milestone play={active} />
}

function HowItWorks() {
  const [active, setActive] = useState(0)
  const stepRefs = useRef([])
  // header ±60px + jarak atas-bawah, supaya HP selalu terlihat utuh
  const k = useFitScale(0.82, 120)

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number(e.target.dataset.step))
        })
      },
      { rootMargin: '-45% 0px -45% 0px' },
    )
    stepRefs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section className="lp-sec lp-how" id="cara-kerja">
      <div className="lp-wrap">
        <p className="lp-kicker reveal">Cara kerja · sisi pasien</p>
        <h2 className="lp-h2 reveal">Tiga langkah, setiap pagi, selama 180 hari.</h2>
      </div>
      <div className="lp-how__grid">
        <div className="lp-how__sticky">
          <div className="lp-how__stage" style={{ '--k': k }}>
            {STEPS.map((s, i) => (
              <div key={s.n} className={`lp-how__screen ${active === i ? 'is-active' : ''}`}>
                <PhoneFrame scale={k} dark={i === 0}>
                  <StepScreen i={i} active={active === i} />
                </PhoneFrame>
              </div>
            ))}
            <div className="lp-how__dots" aria-hidden="true">
              {STEPS.map((s, i) => (
                <span key={s.n} className={active === i ? 'is-active' : ''} />
              ))}
            </div>
          </div>
        </div>
        <ol className="lp-how__steps">
          {STEPS.map((s, i) => (
            <li
              key={s.n}
              ref={(el) => (stepRefs.current[i] = el)}
              data-step={i}
              className={`lp-step ${active === i ? 'is-active' : ''}`}
            >
              <span className="lp-step__n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
              <ul className="lp-step__tags">
                {s.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <div className="lp-step__phone">
                <PhoneFrame scale={0.7} dark={i === 0}>
                  <StepScreen i={i} active />
                </PhoneFrame>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------------- untuk petugas: pratinjau dasbor ---------------- */
function DashPreview() {
  const [ref, inView] = useInView({ threshold: 0.35 })
  const { by, videos } = summarize(PATIENTS)
  const rows = [...by.merah, ...by.kuning.slice(0, 2)]
  const lead = by.merah[0]
  return (
    <div ref={ref} className={`lp-dash ${inView ? 'is-in' : ''}`}>
      <div className="lp-dash__chrome" aria-hidden="true">
        <span />
        <span />
        <span />
        <p>TuntasTB · Petugas · Puskesmas Sukamaju</p>
      </div>
      <div className="lp-dash__body">
        <div className="lp-dash__island">
          <Logo size={18} light />
          <span className="is-on">Hari ini</span>
          <span>Kohort</span>
          <span>Video · {videos.length}</span>
          <span className="lp-dash__search">
            <Icon name="search" size={12} /> Cari… <i>Ctrl K</i>
          </span>
        </div>
        <p className="lp-dash__summary">
          <span className="lp-callout" data-n="1" />
          Selamat pagi, Rina. <b className="t-merah">{by.merah.length} pasien</b> perlu ditelepon hari ini,{' '}
          <b className="t-kuning">{videos.length} video</b> menunggu verifikasi, dan{' '}
          <b className="t-hijau">{by.hijau.length} pasien</b> berjalan sesuai jalur.
        </p>
        <div className="lp-dash__cols">
          <div className="lp-dash__queue">
            <span className="lp-callout" data-n="2" />
            {rows.map((p, i) => (
              <div key={p.id} className={`lp-dash__row tier-${p.tier} ${i === 0 ? 'is-sel' : ''}`} style={{ '--i': i }}>
                <span className="lp-dash__score">{p.score}</span>
                <span className="lp-dash__who">
                  <b>{p.name}</b>
                  <small>{p.reasons[0].text}</small>
                </span>
                <Blister strip={p.strip.slice(-14)} size="xs" cols={14} />
              </div>
            ))}
            <div className="lp-dash__fold">
              <span className="tier-dot tier-hijau" /> {by.hijau.length} pasien sesuai jalur · dilipat
            </div>
          </div>
          <div className="lp-dash__detail">
            <span className="lp-callout" data-n="3" />
            <div className="lp-dash__dhead">
              <div>
                <b>{lead.name}</b>
                <small>
                  Hari ke-{lead.day} · Fase {lead.phase}
                </small>
              </div>
              <span className={`pill tier-${lead.tier}`}>
                {lead.score} · {TIER_LABEL[lead.tier]}
              </span>
            </div>
            <p className="lp-dash__label">Mengapa skornya {lead.score}?</p>
            <div className="lp-dash__bar">
              {lead.reasons.map((r, i) => (
                <span key={i} style={{ width: `${r.pts}%`, '--i': i }} />
              ))}
            </div>
            <ul className="lp-dash__reasons">
              {lead.reasons.map((r) => (
                <li key={r.text}>
                  <b>+{r.pts}</b> {r.text}
                </li>
              ))}
            </ul>
            <p className="lp-dash__label">28 hari terakhir</p>
            <Blister strip={lead.strip} size="sm" cols={14} animate play={inView} delay={500} step={25} />
          </div>
        </div>
      </div>
    </div>
  )
}

function ForStaff() {
  return (
    <section className="lp-sec lp-staff" id="petugas">
      <div className="lp-wrap lp-staff__head">
        <div>
          <p className="lp-kicker reveal">Untuk petugas puskesmas</p>
          <h2 className="lp-h2 reveal">Daftar kerja pagi, bukan tumpukan grafik.</h2>
        </div>
        <p className="lp-sub reveal" style={{ '--d': 1 }}>
          Petugas TB biasanya memegang puluhan pasien sekaligus. Dasbor disusun seperti daftar kerja: siapa yang perlu dihubungi
          dulu, kenapa, dan apa yang sudah dilakukan. Tanpa menu samping, tanpa deretan grafik yang jarang dibaca.
        </p>
      </div>
      <div className="lp-wrap">
        <div className="reveal">
          <DashPreview />
        </div>
        <ol className="lp-notes">
          <li className="reveal">
            <span>1</span>
            <p>
              <b>Satu kalimat ringkasan</b> menggantikan kartu KPI. Angka yang penting langsung bisa diklik.
            </p>
          </li>
          <li className="reveal" style={{ '--d': 1 }}>
            <span>2</span>
            <p>
              <b>Diurutkan dari risiko tertinggi.</b> Pasien yang berjalan baik dilipat supaya tidak mengganggu perhatian.
            </p>
          </li>
          <li className="reveal" style={{ '--d': 2 }}>
            <span>3</span>
            <p>
              <b>Skor selalu disertai alasan.</b> Aturan berbasis bukti, bukan kotak hitam, jadi petugas bisa menilai sendiri.
            </p>
          </li>
        </ol>
        <div className="lp-staff__cta reveal">
          <a className="btn btn--kunyit" href="#/petugas">
            Buka dasbor demo <Icon name="arrow" size={18} className="arrow" />
          </a>
          <span>
            Coba tekan <kbd className="kbd">Ctrl</kbd> <kbd className="kbd">K</kbd>, <kbd className="kbd">J</kbd>{' '}
            <kbd className="kbd">K</kbd>, atau <kbd className="kbd">V</kbd> di dalamnya.
          </span>
        </div>
      </div>
    </section>
  )
}

/* ---------------- prinsip ---------------- */
function Principles() {
  return (
    <section className="lp-sec lp-princ" id="prinsip">
      <div className="lp-wrap">
        <p className="lp-kicker reveal">Prinsip desain</p>
        <h2 className="lp-h2 reveal">Dirancang untuk kondisi yang sebenarnya.</h2>
        <div className="lp-princ__grid">
          <article className="lp-card lp-card--notif reveal">
            <div className="lp-lock" aria-hidden="true">
              <p className="lp-lock__time">06.55</p>
              <div className="lp-notif">
                <span className="lp-notif__icon">
                  <Icon name="sun" size={16} />
                </span>
                <div>
                  <p>
                    <b>Puskesmas Sukamaju</b> <small>sekarang</small>
                  </p>
                  <p>Selamat pagi! Waktunya rutinitas jam 07.00.</p>
                </div>
              </div>
            </div>
            <h3>Notifikasi yang tidak membuka aib</h3>
            <p>
              Kata “TBC” tidak pernah muncul di layar kunci. Stigma masih nyata, dan HP sering dipakai bersama anggota keluarga.
            </p>
          </article>

          <article className="lp-card lp-card--signal reveal" style={{ '--d': 1 }}>
            <div className="lp-queue" aria-hidden="true">
              <span className="is-sent">Sen · terkirim</span>
              <span className="is-sent">Sel · terkirim</span>
              <span className="is-wait">Rab · menunggu sinyal</span>
            </div>
            <h3>Tetap jalan di HP murah dan sinyal putus-putus</h3>
            <p>Dirancang untuk layar Android 360 px. Video dikompresi dan diantrekan saat luring.</p>
          </article>

          <article className="lp-card lp-card--type reveal" style={{ '--d': 2 }}>
            <p className="lp-type" aria-hidden="true">
              Aa <span>Il1 O0</span>
            </p>
            <h3>Huruf yang ramah mata</h3>
            <p>
              Teks isi memakai Atkinson Hyperlegible dari Braille Institute, dibuat agar huruf mirip seperti I, l, dan 1 tetap mudah
              dibedakan.
            </p>
          </article>

          <article className="lp-card lp-card--data reveal" style={{ '--d': 3 }}>
            <div className="lp-sync" aria-hidden="true">
              <span>TuntasTB</span>
              <i>
                <Icon name="sync" size={16} />
              </i>
              <span>SITB</span>
              <span>SATUSEHAT</span>
            </div>
            <h3>Data tetap milik pasien</h3>
            <p>
              Akses sesuai peran, mengikuti UU PDP No. 27/2022. Data kepatuhan dikirim ke SITB dan SATUSEHAT lewat standar HL7 FHIR,
              jadi petugas tidak mencatat dua kali.
            </p>
          </article>
        </div>
      </div>
    </section>
  )
}

/* ---------------- untuk siapa ---------------- */
const ROLES = [
  ['Pasien', 'Merekam minum obat, melapor keluhan, dan melihat kemajuannya sendiri.', 'ok'],
  ['PMO / keluarga', 'Mendapat kabar saat dosis terlewat dan bisa mengonfirmasi langsung.', 'pmo'],
  ['Petugas TB puskesmas', 'Memverifikasi video, menindaklanjuti pasien berisiko, melapor ke SITB.', 'wait'],
  ['Dokter', 'Menerima rujukan dari triase efek samping yang berat.', 'miss'],
  ['Kader', 'Kunjungan rumah dan investigasi kontak serumah.', 'today'],
]

function Roles() {
  return (
    <section className="lp-sec lp-roles">
      <div className="lp-wrap lp-roles__grid">
        <div>
          <p className="lp-kicker reveal">Untuk siapa</p>
          <h2 className="lp-h2 reveal">Lima peran, satu strip yang sama.</h2>
          <p className="lp-sub reveal" style={{ '--d': 1 }}>
            Setiap orang melihat strip pengobatan pasien dari sisinya masing-masing, dengan hak akses yang berbeda.
          </p>
        </div>
        <ul className="lp-roles__list">
          {ROLES.map(([role, text, kind], i) => (
            <li key={role} className="reveal" style={{ '--d': i }}>
              <span className={`bub bub--${kind}`} />
              <b>{role}</b>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------- penutup ---------------- */
function Finale() {
  const [ref, inView] = useInView({ threshold: 0.4 })
  const strip = Array.from({ length: 30 }, (_, i) => (i === 29 ? 't' : 'o'))
  return (
    <section className="lp-final" ref={ref}>
      <div className="lp-wrap">
        <Blister strip={strip} size="sm" cols={30} tone="dark" animate play={inView} step={40} className="lp-final__strip" />
        <h2 className="lp-final__title">
          Satu butir sehari.
          <br />
          180 kali. <em>Tuntas.</em>
        </h2>
        <div className="lp-final__cta">
          <a className="btn btn--kunyit" href="#/petugas">
            Lihat dasbor petugas <Icon name="arrow" size={18} className="arrow" />
          </a>
          <a className="btn btn--ghost lp-final__ghost" href="#/pasien">
            Coba aplikasi pasien
          </a>
        </div>
      </div>
      <footer className="lp-foot">
        <Logo light size={22} />
        <p>
          Proyek mata kuliah Pengembangan Aplikasi Informatika Medis. Bukan produk medis dan belum dipakai untuk pasien sungguhan.
          Semua data di demo fiktif.
        </p>
      </footer>
    </section>
  )
}

export default function Landing() {
  const root = useRef(null)
  useRevealAll(root)
  return (
    <div className="lp" ref={root}>
      <TopBar />
      <main>
        <Hero />
        <Numbers />
        <Problem />
        <HowItWorks />
        <ForStaff />
        <Principles />
        <Roles />
      </main>
      <Finale />
    </div>
  )
}
