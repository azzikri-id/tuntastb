import { useCallback, useEffect, useMemo, useState } from 'react'
import { PATIENTS, STRIP_DAYS, TODAY, addDays, hydrate, summarize, toISODate } from '../data/patients'
import { ambilPasien, aturUlangDemo, daftarkanPasien, simpanTindakLanjut, simpanVerifikasi } from '../data/api'
import { JADWAL_AWAL, faktorAwal, samarkanTelepon } from '../data/aturan'
import Daftar from './Daftar'
import IslandNav from './IslandNav'
import CommandPalette from './CommandPalette'
import VideoReview from './VideoReview'
import FollowUp from './FollowUp'
import Today from './Today'
import Kohort from './Kohort'

const nowLabel = () => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`
}

function isTyping(e) {
  const t = e.target
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}

export default function StaffApp({ view, query }) {
  const [patients, setPatients] = useState(PATIENTS)
  const [selectedId, setSelectedId] = useState(query.p ?? PATIENTS[0].id)
  const [greenOpen, setGreenOpen] = useState(false)
  const [pane, setPane] = useState('list') // tampilan sempit: list | detail
  const [palette, setPalette] = useState(false)
  const [video, setVideo] = useState(null) // { ids, start }
  const [followUp, setFollowUp] = useState(false)
  const [handled, setHandled] = useState({})
  const [toast, setToast] = useState(null)
  const [sumber, setSumber] = useState('memuat') // memuat | d1 | lokal

  // data awal dari D1; kalau API tidak tersedia, tetap pakai data lokal yang sama
  const muat = useCallback(async () => {
    try {
      const { pasien, handled: h } = await ambilPasien()
      setPatients(pasien)
      setHandled(h)
      setSumber('d1')
    } catch {
      setSumber('lokal')
    }
  }, [])
  useEffect(() => {
    muat()
  }, [muat])

  const simpan = useCallback(
    (kirim) => {
      if (sumber !== 'd1') return
      kirim().catch(() => setToast('Perubahan belum tersimpan ke database. Coba lagi sebentar.'))
    },
    [sumber],
  )

  const sum = useMemo(() => summarize(patients), [patients])
  const order = useMemo(
    () => [...sum.by.merah, ...sum.by.kuning, ...(greenOpen ? sum.by.hijau : [])],
    [sum, greenOpen],
  )
  const selected = patients.find((p) => p.id === selectedId) ?? patients[0]

  // pilih pasien dari URL (mis. klik baris di Kohort atau hasil pencarian)
  useEffect(() => {
    if (!query.p) return
    setSelectedId(query.p)
    setPane('detail')
    const p = patients.find((x) => x.id === query.p)
    if (p?.tier === 'hijau') setGreenOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.p])

  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(id)
  }, [toast])

  const select = useCallback(
    (id) => {
      setSelectedId(id)
      setPane('detail')
      const p = patients.find((x) => x.id === id)
      if (p?.tier === 'hijau') setGreenOpen(true)
    },
    [patients],
  )

  const openVideo = useCallback(
    (startId) => {
      const ids = sum.videos.map((p) => p.id)
      if (!ids.length) {
        setToast('Tidak ada video yang menunggu verifikasi.')
        return
      }
      const start = Math.max(0, ids.indexOf(startId ?? selectedId))
      setVideo({ ids, start })
    },
    [sum.videos, selectedId],
  )

  const setToday = (id, code) =>
    setPatients((list) =>
      list.map((p) => (p.id === id ? { ...p, strip: [...p.strip.slice(0, STRIP_DAYS - 1), code] } : p)),
    )

  const saveFollowUp = (id, option, note) => {
    setHandled((h) => ({ ...h, [id]: { action: option.label, note, time: nowLabel() } }))
    setFollowUp(false)
    const p = patients.find((x) => x.id === id)
    setToast(`Tindak lanjut untuk ${p.name} dicatat: ${option.label.toLowerCase()}.`)
    simpan(() => simpanTindakLanjut(id, option.code, note))
  }

  const daftarkan = async (data) => {
    let id
    if (sumber === 'd1') {
      ;({ id } = await daftarkanPasien(data))
      await muat()
    } else {
      const p = pasienLokal(data, patients)
      id = p.id
      setPatients((list) => [...list, p])
    }
    setGreenOpen(true)
    window.location.hash = `/petugas?p=${id}`
    setToast(`${data.nama.trim()} terdaftar dengan nomor ${id}. Mulai minum obat hari ini.`)
  }

  const resetDemo = async () => {
    if (sumber === 'd1') {
      try {
        await aturUlangDemo()
      } catch {
        setToast('Gagal mengatur ulang demo.')
        return
      }
      await muat()
    } else {
      setPatients(PATIENTS)
      setHandled({})
    }
    setToast('Demo kembali ke kondisi awal.')
  }

  // pintasan papan ketik
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((x) => !x)
        return
      }
      if (palette || video || followUp || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k === '/') {
        e.preventDefault()
        setPalette(true)
      } else if (view === 'today' && (k === 'j' || k === 'k' || e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        const i = order.findIndex((p) => p.id === selectedId)
        const dir = k === 'j' || e.key === 'ArrowDown' ? 1 : -1
        const next = order[Math.min(order.length - 1, Math.max(0, i + dir))]
        if (next) {
          setSelectedId(next.id)
          document.getElementById(`row-${next.id}`)?.scrollIntoView({ block: 'nearest' })
        }
      } else if (k === 'a' && view === 'today') {
        e.preventDefault()
        setFollowUp(true)
      } else if (k === 'v') {
        e.preventDefault()
        openVideo()
      } else if (k === 'escape' && pane === 'detail') {
        setPane('list')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [palette, video, followUp, view, order, selectedId, openVideo, pane])

  return (
    <div className="st">
      <IslandNav view={view} videoCount={sum.videos.length} onSearch={() => setPalette(true)} onVideo={() => openVideo()} />

      {view === 'daftar' ? (
        <Daftar sumber={sumber} onSubmit={daftarkan} />
      ) : view === 'today' ? (
        <Today
          sumber={sumber}
          sum={sum}
          selected={selected}
          onSelect={select}
          greenOpen={greenOpen}
          setGreenOpen={setGreenOpen}
          handled={handled}
          pane={pane}
          onBack={() => setPane('list')}
          onFollowUp={() => setFollowUp(true)}
          onVideo={openVideo}
        />
      ) : (
        <Kohort patients={patients} sum={sum} />
      )}

      {palette && (
        <CommandPalette
          patients={patients}
          onClose={() => setPalette(false)}
          onPick={(item) => {
            setPalette(false)
            if (item.type === 'patient') {
              window.location.hash = `/petugas?p=${item.id}`
              select(item.id)
            } else item.run({ openVideo, setGreenOpen, resetDemo })
          }}
        />
      )}

      {video && (
        <VideoReview
          patients={patients}
          ids={video.ids}
          start={video.start}
          onClose={() => setVideo(null)}
          onDecision={(id, ok) => {
            setToday(id, ok ? 'o' : 't')
            if (!ok) setHandled((h) => ({ ...h, [id]: { action: 'Diminta rekam ulang', time: nowLabel() } }))
            simpan(() => simpanVerifikasi(id, ok ? 'diterima' : 'rekam_ulang'))
          }}
        />
      )}

      {followUp && selected && (
        <FollowUp patient={selected} onClose={() => setFollowUp(false)} onSave={saveFollowUp} />
      )}

      <div className={`st-toast ${toast ? 'is-on' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  )
}

/** Pasien baru tanpa database (mode lokal): dibentuk dengan aturan yang sama seperti API. */
function pasienLokal(d, list) {
  const nomor = Math.max(...list.map((p) => Number(p.id.slice(-4)))) + 1
  return hydrate({
    id: `TB-SKM-${String(nomor).padStart(4, '0')}`,
    name: d.nama.trim(),
    age: d.umur,
    sex: d.jenisKelamin,
    desa: d.desa,
    rt: String(d.rt).padStart(2, '0'),
    phone: samarkanTelepon(d.telepon),
    startDate: toISODate(TODAY),
    pmo: d.pmo ? { name: d.pmo.nama.trim(), rel: d.pmo.hubungan } : null,
    strip: [...Array(STRIP_DAYS - 1).fill('-'), 't'],
    reasons: faktorAwal({ adaPmo: Boolean(d.pmo), setujuVideo: d.setujuVideo }),
    nextPickup: toISODate(addDays(TODAY, JADWAL_AWAL.ambilObat)),
    nextSputum: toISODate(addDays(TODAY, JADWAL_AWAL.cekDahak)),
    sputumMonth: 2,
    log: null,
    video: null,
    handled: null,
  })
}
