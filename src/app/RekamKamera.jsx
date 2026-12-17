import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import { panggilPasien } from '../data/orang'

const STEPS = ['Siapkan obat & air', 'Rekam saat minum', 'Kirim ke puskesmas']
const SASARAN = 15 // detik, panjang yang dianjurkan
const MINIMAL = 6
const MAKS = 25
const FORMAT = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
const batas01 = (v) => Math.min(1, Math.max(0, v))
const dua = (n) => String(n).padStart(2, '0')

const MASALAH = {
  NotAllowedError: ['Kamera belum diizinkan', 'Ketuk ikon gembok atau kamera di samping alamat situs, izinkan Kamera, lalu coba lagi.'],
  NotFoundError: ['Kamera tidak ditemukan', 'HP ini tidak punya kamera depan yang bisa dipakai.'],
  NotReadableError: ['Kamera sedang dipakai', 'Tutup aplikasi lain yang memakai kamera, lalu coba lagi.'],
  TidakDidukung: ['Browser ini belum bisa merekam', 'Buka tautan yang sama lewat Chrome (Android) atau Safari (iPhone).'],
}

/**
 * Mengukur terang dan gerak dari pratinjau, di HP, tanpa mengirim gambar ke mana pun.
 * Ini bukan pengenalan wajah atau obat: petugas tetap yang menonton dan memutuskan.
 */
function pengukur(video) {
  const kanvas = document.createElement('canvas')
  kanvas.width = 32
  kanvas.height = 42
  const c = kanvas.getContext('2d', { willReadFrequently: true })
  let lama = null
  return () => {
    if (!video.videoWidth) return null
    c.drawImage(video, 0, 0, 32, 42)
    const px = c.getImageData(0, 0, 32, 42).data
    const abu = new Float32Array(px.length / 4)
    let jumlah = 0
    let beda = 0
    for (let i = 0; i < abu.length; i++) {
      abu[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]
      jumlah += abu[i]
      if (lama) beda += Math.abs(abu[i] - lama[i])
    }
    const hasil = { terang: jumlah / abu.length, gerak: lama ? beda / abu.length : 0 }
    lama = abu
    return hasil
  }
}

/** Merekam minum obat dengan kamera depan HP, tanpa suara. Tampilannya sama dengan RecordScreen di demo. */
export default function RekamKamera({ p, luring, onClose, onKirim, onSent }) {
  const [fase, setFase] = useState('buka') // buka | siap | rekam | tinjau | terkirim | masalah
  const [masalah, setMasalah] = useState(null)
  const [detik, setDetik] = useState(0)
  const [gelap, setGelap] = useState(false)
  const [hasil, setHasil] = useState(null) // { blob, url, durasi, cek }
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')
  const [tertunda, setTertunda] = useState(false)
  const pratinjau = useRef(null)
  const aliran = useRef(null)
  const perekam = useRef(null)
  const ukuran = useRef([])

  const urutan = useRef(0) // permintaan kamera yang sudah tidak dipakai diabaikan
  const matikan = useCallback(() => {
    urutan.current++
    aliran.current?.getTracks().forEach((t) => t.stop())
    aliran.current = null
  }, [])

  const nyalakan = useCallback(async () => {
    setFase('buka')
    setGalat('')
    try {
      if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder) throw Object.assign(new Error(), { name: 'TidakDidukung' })
      matikan()
      const ke = urutan.current
      const s = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 640 }, frameRate: { ideal: 24, max: 30 } },
      })
      if (ke !== urutan.current || !pratinjau.current) return s.getTracks().forEach((t) => t.stop()) // layarnya keburu ditutup
      aliran.current = s
      pratinjau.current.srcObject = s
      await pratinjau.current.play().catch(() => {})
      setFase('siap')
    } catch (e) {
      setMasalah(MASALAH[e.name] ?? MASALAH[e.name === 'SecurityError' ? 'NotAllowedError' : 'NotReadableError'])
      setFase('masalah')
    }
  }, [matikan])

  useEffect(() => {
    nyalakan()
    return () => {
      if (perekam.current?.state === 'recording') perekam.current.stop()
      matikan()
    }
  }, [nyalakan, matikan])
  const url = hasil?.url
  useEffect(() => () => url && URL.revokeObjectURL(url), [url])

  // pengukuran tiap setengah detik selama kamera menyala
  useEffect(() => {
    if (fase !== 'siap' && fase !== 'rekam') return
    const ukur = pengukur(pratinjau.current)
    const id = setInterval(() => {
      const u = ukur()
      if (!u) return
      setGelap(u.terang < 45)
      if (fase === 'rekam') ukuran.current.push(u)
    }, 500)
    return () => clearInterval(id)
  }, [fase])

  const selesai = useCallback(() => perekam.current?.state === 'recording' && perekam.current.stop(), [])

  const mulai = () => {
    const potongan = []
    const jenis = FORMAT.find((f) => MediaRecorder.isTypeSupported(f))
    let r
    try {
      r = new MediaRecorder(aliran.current, { ...(jenis && { mimeType: jenis }), videoBitsPerSecond: 450000 })
    } catch {
      setMasalah(MASALAH.TidakDidukung)
      return setFase('masalah')
    }
    ukuran.current = []
    const t0 = performance.now()
    r.ondataavailable = (e) => e.data.size && potongan.push(e.data)
    r.onstop = () => {
      const durasi = (performance.now() - t0) / 1000
      const blob = new Blob(potongan, { type: (r.mimeType || jenis || 'video/webm').split(';')[0] })
      if (!pratinjau.current) return
      if (durasi < MINIMAL || blob.size < 2000) {
        setGalat(`Rekamannya terlalu pendek, minimal ${MINIMAL} detik. Coba sekali lagi, ya.`)
        return setFase('siap')
      }
      const rata = (k) => ukuran.current.reduce((s, u) => s + u[k], 0) / Math.max(1, ukuran.current.length)
      const cek = [batas01((rata('terang') - 20) / 60), batas01(rata('gerak') / 3), batas01(durasi / 10)].map((v) => Math.round(v * 100) / 100)
      setHasil({ blob, url: URL.createObjectURL(blob), durasi: Math.round(durasi), cek })
      setFase('tinjau')
      matikan()
    }
    perekam.current = r
    r.start(1000)
    setDetik(0)
    setGalat('')
    setFase('rekam')
  }

  useEffect(() => {
    if (fase !== 'rekam') return
    const id = setInterval(() => setDetik((x) => x + 1), 1000)
    // panggilan masuk atau pindah aplikasi: rekaman dihentikan rapi, bukan hilang
    const sembunyi = () => document.hidden && selesai()
    document.addEventListener('visibilitychange', sembunyi)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', sembunyi)
    }
  }, [fase, selesai])
  useEffect(() => {
    if (fase === 'rekam' && detik >= MAKS) selesai()
  }, [fase, detik, selesai])

  const ulangi = () => {
    setHasil(null)
    nyalakan()
  }
  const kirim = async () => {
    setSibuk(true)
    const { blob, durasi, cek } = hasil
    const ok = await onKirim({ video: { byte: await blob.arrayBuffer(), jenis: blob.type, durasi, cek } })
    setSibuk(false)
    if (ok === false) return
    setTertunda(ok === 'tertunda')
    setFase('terkirim')
  }
  useEffect(() => {
    if (fase !== 'terkirim') return
    const id = setTimeout(onSent, 2200)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase])

  const langkah = fase === 'tinjau' || fase === 'terkirim' ? 2 : 1
  const lemah = hasil && hasil.cek.some((v) => v < 0.4)

  return (
    <div className="ph-screen ph-rec na-rekam">
      <header className="ph-rec__top">
        <button className="ph-rec__close" onClick={onClose} aria-label="Tutup">
          <Icon name="x" size={18} stroke={2.2} />
        </button>
        <p>Rekam minum obat</p>
        <span style={{ width: 34 }} />
      </header>
      <div className="ph-rec__steps" aria-hidden="true">
        {STEPS.map((s, i) => (
          <span key={s} className={i < langkah ? 'is-done' : i === langkah ? 'is-now' : ''} />
        ))}
      </div>
      <p className="ph-rec__stepname">
        Langkah {langkah + 1} dari 3 · {STEPS[langkah]}
      </p>

      <div className="ph-rec__cam">
        {fase === 'masalah' ? (
          <div className="na-masalah" role="alert">
            <Icon name="video" size={26} />
            <b>{masalah[0]}</b>
            <p>{masalah[1]}</p>
            <button className="ph-btn" onClick={nyalakan}>
              Coba lagi
            </button>
            <p>{p.pmo ? 'Atau minta pendamping (PMO) mengonfirmasi dosis hari ini.' : 'Kalau tetap tidak bisa, beri tahu petugas lewat Pesan.'}</p>
          </div>
        ) : hasil ? (
          <video key="hasil" className="na-video" src={hasil.url} controls={fase === 'tinjau'} playsInline muted autoPlay loop />
        ) : (
          <>
            <video key="langsung" ref={pratinjau} className="na-video is-cermin" playsInline muted />
            <svg className={`na-panduan ${gelap ? '' : 'is-ok'}`} viewBox="0 0 320 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <ellipse className={`cam-guide ${gelap ? '' : 'is-ok'}`} cx="160" cy="180" rx="84" ry="108" fill="none" strokeWidth="2.5" strokeDasharray="7 7" />
            </svg>
          </>
        )}
        {fase === 'buka' && <p className="na-tunggu">Membuka kamera…</p>}
        {fase === 'rekam' && (
          <>
            <span className="ph-rec__badge">
              <span className="rec-dot" />
              00:{dua(detik)}
            </span>
            <span className="ph-rec__bar">
              <span style={{ width: `${Math.min(100, (detik / SASARAN) * 100)}%` }} />
            </span>
          </>
        )}
        {gelap && (fase === 'siap' || fase === 'rekam') && <span className="ph-rec__ai vr-warnchip">Terlalu gelap, cari tempat yang terang</span>}
        {fase === 'terkirim' && (
          <div className="ph-rec__sent">
            <svg viewBox="0 0 52 52" width="72" height="72">
              <circle cx="26" cy="26" r="24" fill="#E8A33D" />
              <path d="M15 27l7.5 7.5L37 19" fill="none" stroke="#14201B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
            </svg>
            <p>{tertunda ? 'Tersimpan di HP' : 'Terkirim'}</p>
            <span>{tertunda ? 'Dikirim begitu ada sinyal' : 'Petugas akan mengecek videonya'}</span>
          </div>
        )}
      </div>

      <p className={`ph-rec__hint ${galat || (lemah && fase === 'tinjau') ? 'is-galat' : ''}`} role="status">
        {fase === 'siap' && (galat || 'Pegang obat di depan wajah, lalu tekan tombol rekam.')}
        {fase === 'rekam' && (detik < MINIMAL ? 'Tunjukkan obatnya, lalu minum dengan air.' : detik < SASARAN ? 'Telan, lalu buka mulut sebentar ke kamera.' : 'Sudah cukup. Tekan untuk selesai.')}
        {fase === 'tinjau' && (lemah ? 'Rekamannya agak gelap atau kurang jelas. Lebih baik ulangi kalau obatnya belum habis.' : `Rekaman ${hasil.durasi} detik siap dikirim.`)}
        {fase === 'terkirim' && `Sampai jumpa besok, ${panggilPasien(p)}.`}
      </p>

      <div className="ph-rec__controls">
        {fase === 'siap' && (
          <button className="rec-btn" onClick={mulai} aria-label="Mulai rekam">
            <span />
          </button>
        )}
        {fase === 'rekam' && (
          <button className="rec-btn rec-btn--on" onClick={selesai} aria-label="Selesai merekam">
            <span />
          </button>
        )}
        {fase === 'tinjau' && (
          <div className="ph-rec__review">
            <button className="ph-ghost" onClick={ulangi} disabled={sibuk}>
              Ulangi
            </button>
            <button className="ph-btn" onClick={kirim} disabled={sibuk}>
              {sibuk ? 'Mengirim…' : 'Kirim video'}
            </button>
          </div>
        )}
      </div>
      <p className="ph-rec__offline">
        <Icon name={luring ? 'wifi' : 'lock'} size={14} /> {luring ? 'Tanpa sinyal. Videonya disimpan dulu di HP.' : 'Tanpa suara. Hanya ditonton petugas TB.'}
      </p>
    </div>
  )
}
