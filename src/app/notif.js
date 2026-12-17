// Menyalakan dan mematikan pemberitahuan di HP ini.
import { panggil } from './panggil'

const keByte = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export const terpasang = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const iOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

const pendaftaran = async () => {
  if (!('serviceWorker' in navigator)) return null
  return (await navigator.serviceWorker.getRegistration('/app')) ?? null
}

/** 'nyala' | 'mati' | 'ditolak' | 'pasang' (iPhone: harus dipasang dulu) | 'tidak-didukung' */
export async function keadaanNotif() {
  if (iOS() && !terpasang()) return 'pasang'
  if (!('PushManager' in window) || !('Notification' in window)) return 'tidak-didukung'
  if (Notification.permission === 'denied') return 'ditolak'
  const r = await pendaftaran()
  if (!r) return 'tidak-didukung'
  return (await r.pushManager.getSubscription()) && Notification.permission === 'granted' ? 'nyala' : 'mati'
}

export async function nyalakanNotif(kunciPush) {
  if ((await Notification.requestPermission()) !== 'granted') return keadaanNotif()
  await navigator.serviceWorker.ready
  const r = await pendaftaran()
  let s = await r.pushManager.getSubscription()
  if (!s) {
    try {
      s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keByte(kunciPush) })
    } catch {
      throw new Error('Browser ini tidak bisa menerima pemberitahuan. Coba lewat Chrome.')
    }
  }
  await panggil('langganan', { endpoint: s.endpoint })
  return 'nyala'
}

export async function matikanNotif() {
  const r = await pendaftaran()
  const s = await r?.pushManager?.getSubscription()
  if (!s) return 'mati'
  await panggil('langganan', { endpoint: s.endpoint, hapus: true }).catch(() => {})
  await s.unsubscribe()
  return 'mati'
}

/** Langganan yang masih ada di HP didaftarkan ulang untuk akun yang sekarang masuk. */
export async function segarkanNotif() {
  const r = await pendaftaran()
  const s = await r?.pushManager?.getSubscription()
  if (s && Notification.permission === 'granted') await panggil('langganan', { endpoint: s.endpoint }).catch(() => {})
}
