import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PATIENTS, summarize } from '../data/patients'
import { aturUlangDemo, catat, daftarkanPasien, dengarkan, muatPasien, simpanTindakLanjut, simpanVerifikasi } from '../data/api'
import { HASIL_AKHIR, KEPUTUSAN_DOKTER, TINDAKAN_PETUGAS } from '../data/peristiwa'
import { ORANG } from '../data/orang'
import Daftar from './Daftar'
import IslandNav from './IslandNav'
import CommandPalette from './CommandPalette'
import VideoReview from './VideoReview'
import FollowUp from './FollowUp'
import Today from './Today'
import Kohort from './Kohort'
import Dokter from './Dokter'
import { CatatDahak, TutupPengobatan } from './HasilPengobatan'

// kalimat untuk catatan yang datang dari tab lain (HP pasien, kader, dokter)
const KABAR_TAB = {
  dosis: (n) => `${n}: dosis hari ini masuk dari HP.`,
  keluhan: (n) => `${n} baru saja melapor keluhan.`,
  pesan: (n) => `Pesan baru untuk ${n}.`,
  kunjungan: (n) => `Laporan kunjungan kader untuk ${n} sudah masuk.`,
  skrining: (n) => `Hasil pemeriksaan kontak serumah ${n} sudah masuk.`,
  dokter: (n) => `dr. Hana sudah memberi keputusan untuk ${n}.`,
}

function isTyping(e) {
  const t = e.target
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}

/** asli: bagian yang hanya ada di sistem asli (src/app/Dasbor.jsx). Kosong = demo dengan data contoh. */
export default function StaffApp({ view, query, asli }) {
  const [patients, setPatients] = useState(asli ? [] : PATIENTS)
  const [selectedId, setSelectedId] = useState(query.p ?? (asli ? null : PATIENTS[0].id))
  const [greenOpen, setGreenOpen] = useState(false)
  const [pane, setPane] = useState('list') // tampilan sempit: list | detail
  const [palette, setPalette] = useState(false)
  const [video, setVideo] = useState(null) // { items, start }
  const [dialog, setDialog] = useState(null) // null | tindak | dahak | tutup, dan di sistem asli: ambil | ubah | pmo | buka | hapus
  const [kode, setKode] = useState(null) // kode aktivasi yang baru dibuat, ditampilkan sekali
  const [handled, setHandled] = useState({})
  const [toast, setToast] = useState(null)
  const [sumber, setSumber] = useState('memuat') // memuat | d1 | lokal

  // data dari D1, atau dari browser kalau API tidak tersedia. Jawaban yang datang terlambat diabaikan.
  const muatKe = useRef(0)
  const muat = useCallback(async () => {
    const ke = ++muatKe.current
    try {
      const r = await muatPasien()
      if (ke === muatKe.current) {
        setPatients(r.pasien)
        setHandled(r.handled)
        setSumber(r.sumber)
      }
      return r.pasien
    } catch {
      setToast('Data terbaru belum bisa dimuat. Periksa sambungan internet.')
      return null
    }
  }, [])
  useEffect(() => {
    muat()
    return dengarkan(async ({ pasienId, jenis }) => {
      const baru = await muat()
      const p = baru?.find((x) => x.id === pasienId)
      if (p && KABAR_TAB[jenis]) setToast(KABAR_TAB[jenis](p.name))
    })
  }, [muat])

  /** Simpan lalu muat ulang. Mengembalikan true kalau berhasil. */
  const simpan = useCallback(
    async (kirim, pesan) => {
      try {
        await kirim()
      } catch (e) {
        setToast(`Belum tersimpan. ${e.message}`)
        return false
      }
      await muat()
      if (pesan) setToast(pesan)
      return true
    },
    [muat],
  )

  const sum = useMemo(() => summarize(patients), [patients])
  const order = useMemo(
    () => [...sum.by.merah, ...sum.by.kuning, ...(greenOpen ? sum.by.hijau : []), ...sum.by.selesai],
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
    const id = setTimeout(() => setToast(null), 3600)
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
      const items = sum.videos
      if (!items.length) {
        setToast('Tidak ada video yang menunggu verifikasi.')
        return
      }
      const start = Math.max(0, items.findIndex((x) => x.pasienId === (startId ?? selectedId)))
      setVideo({ items, start })
    },
    [sum.videos, selectedId],
  )

  const tutupDialog = () => setDialog(null)
  const simpanDialog = async (kirim, pesan) => {
    if (await simpan(kirim, pesan)) tutupDialog()
  }

  const daftarkan = async (data) => {
    const { id, kode: kodeBaru } = await daftarkanPasien(data)
    await muat()
    if (kodeBaru?.length) setKode(kodeBaru)
    setGreenOpen(true)
    window.location.hash = `/petugas?p=${id}`
    setToast(`${data.nama.trim()} terdaftar dengan nomor ${id}. ${asli ? '' : ' Mulai minum obat hari ini.'}`)
  }

  const resetDemo = async () => {
    if (await simpan(aturUlangDemo, 'Demo kembali ke kondisi awal.')) setSelectedId(PATIENTS[0].id)
  }

  // pintasan papan ketik
  useEffect(() => {
    if (view === 'dokter') return
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((x) => !x)
        return
      }
      if (palette || video || dialog || kode || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return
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
      } else if (k === 'a' && view === 'today' && selected && !selected.akhir) {
        e.preventDefault()
        setDialog('tindak')
      } else if (k === 'v') {
        e.preventDefault()
        openVideo()
      } else if (k === 'escape' && pane === 'detail') {
        setPane('list')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [palette, video, dialog, kode, view, order, selectedId, selected, openVideo, pane])

  if (asli && sumber === 'memuat')
    return (
      <div className="st">
        <p className="st-memuat" role="status">
          {toast ?? 'Memuat data…'}
        </p>
      </div>
    )
  const pencarian = palette && (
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
  )
  const tinjau = video && (
    <VideoReview
      patients={patients}
      items={video.items}
      Pemutar={asli?.Pemutar}
      start={video.start}
      onClose={() => setVideo(null)}
      onDecision={(item, ok) => simpan(() => simpanVerifikasi(item.pasienId, ok ? 'diterima' : 'rekam_ulang', item.video.id))}
    />
  )
  const peranDokter = asli ? ORANG.saya.peran === 'dokter' : view === 'dokter'
  if (view === 'akun' || view === 'tim') {
    const Halaman = view === 'tim' ? asli.Tim : asli.Akun
    return (
      <div className="st">
        <IslandNav
          view={view}
          dokter={peranDokter}
          jumlahRujukan={sum.rujukan.filter((p) => !p.akhir && !p.rujukan.selesai).length}
          videoCount={sum.videos.length}
          onSearch={() => setPalette(true)}
          onVideo={() => openVideo()}
        />
        <Halaman onKode={setKode} onToast={setToast} />
        {pencarian}
        {tinjau}
        {kode && <asli.Kode kode={kode} onClose={() => setKode(null)} />}
        <Toast teks={toast} />
      </div>
    )
  }

  if (view === 'dokter') {
    const antre = sum.rujukan.filter((p) => !p.akhir)
    return (
      <div className="st">
        <IslandNav view="dokter" jumlahRujukan={antre.filter((p) => !p.rujukan.selesai).length} />
        <Dokter
          rujukan={antre}
          dipilih={query.p}
          onPutus={(id, data) =>
            simpan(() => catat(id, 'dokter', data), `Keputusan terkirim ke pasien dan ${ORANG.petugas.panggil}: ${KEPUTUSAN_DOKTER[data.keputusan].label.toLowerCase()}.`)
          }
        />
        <Toast teks={toast} />
      </div>
    )
  }

  return (
    <div className="st">
      <IslandNav view={view} videoCount={sum.videos.length} onSearch={() => setPalette(true)} onVideo={() => openVideo()} />

      {view === 'daftar' ? (
        <Daftar sumber={sumber} onSubmit={daftarkan} />
      ) : view === 'today' && !selected ? (
        <asli.Kosong />
      ) : view === 'today' ? (
        <Today
          Panel={asli?.Panel}
          sumber={sumber}
          sum={sum}
          selected={selected}
          onSelect={select}
          greenOpen={greenOpen}
          setGreenOpen={setGreenOpen}
          handled={handled}
          pane={pane}
          onBack={() => setPane('list')}
          onDialog={setDialog}
          onBalas={(id, teks) => simpan(() => catat(id, 'pesan', { dari: 'petugas', teks }), 'Balasan terkirim ke HP pasien.')}
          onVideo={openVideo}
        />
      ) : (
        <Kohort sum={sum} />
      )}

      {pencarian}

      {tinjau}

      {dialog === 'tindak' && (
        <FollowUp
          patient={selected}
          onClose={tutupDialog}
          onSave={(kode, catatan) =>
            simpanDialog(
              () => simpanTindakLanjut(selected.id, kode, catatan),
              `Tindak lanjut untuk ${selected.name} dicatat: ${TINDAKAN_PETUGAS[kode].toLowerCase()}.`,
            )
          }
        />
      )}
      {dialog === 'dahak' && (
        <CatatDahak
          patient={selected}
          onClose={tutupDialog}
          onSave={(data) =>
            simpanDialog(
              () => catat(selected.id, 'dahak', data),
              data.hasil === 'positif' ? `Dahak ${selected.name} positif. Diteruskan ke ${ORANG.dokter.panggil}.` : `Hasil dahak ${selected.name} dicatat: negatif.`,
            )
          }
        />
      )}
      {dialog === 'tutup' && (
        <TutupPengobatan
          patient={selected}
          onClose={tutupDialog}
          onSave={(data) =>
            simpanDialog(() => catat(selected.id, 'akhir', data), `Pengobatan ${selected.name} ditutup: ${HASIL_AKHIR[data.hasil].label.toLowerCase()}.`)
          }
        />
      )}

      {asli && ['ambil', 'ubah', 'pmo', 'buka', 'hapus', 'akses'].includes(dialog?.jenis ?? dialog) && (
        <asli.Dialog jenis={dialog.jenis ?? dialog} isi={dialog} patient={selected} onClose={tutupDialog} onSimpan={simpanDialog} onKode={setKode} />
      )}
      {kode && <asli.Kode kode={kode} onClose={() => setKode(null)} />}

      <Toast teks={toast} />
    </div>
  )
}

function Toast({ teks }) {
  return (
    <div className={`st-toast ${teks ? 'is-on' : ''}`} role="status" aria-live="polite">
      {teks}
    </div>
  )
}
