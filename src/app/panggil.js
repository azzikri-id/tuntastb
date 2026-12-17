// Pemanggil API sistem asli. Dipakai halaman /app dan service worker-nya, jadi tidak boleh mengimpor React.

export class GalatApi extends Error {
  /** status 0 = tidak ada sambungan. galat: pesan per kolom isian, kalau ada. */
  constructor(pesan, status = 0, galat) {
    super(pesan)
    this.status = status
    this.galat = galat
  }
}

/** Belum sampai ke server, atau servernya sedang sibuk: boleh dicoba lagi nanti. */
export const bisaDicobaLagi = (e) => e instanceof GalatApi && (e.status === 0 || e.status === 429 || e.status >= 500)

const TANPA_MASUK = ['masuk', 'aktivasi', 'aktivasi/cek']

/**
 * panggil('pasien') = GET, panggil('pasien', { … }) = POST JSON.
 * opsi: { mentah: true } mengembalikan Response apa adanya, { body, headers } untuk kiriman selain JSON, { batas } waktu tunggu (ms).
 */
export async function panggil(alamat, isi, { mentah = false, body, headers, batas = 20000 } = {}) {
  const kirim = body !== undefined || isi !== undefined
  let r
  try {
    r = await fetch(`/api/app/${alamat}`, {
      method: kirim ? 'POST' : 'GET',
      headers: { accept: 'application/json', ...(isi !== undefined && { 'content-type': 'application/json' }), ...headers },
      body: body ?? (isi === undefined ? undefined : JSON.stringify(isi)),
      signal: AbortSignal.timeout?.(batas),
      cache: 'no-store',
    })
  } catch {
    throw new GalatApi('Tidak ada sambungan internet. Coba lagi sebentar.')
  }
  if (mentah && r.ok) return r
  const data = await r.json().catch(() => null)
  if (r.ok && data?.ok) return data
  if (r.status === 401 && !TANPA_MASUK.includes(alamat.split('?')[0])) globalThis.dispatchEvent(new Event('ttb-keluar'))
  // Wi-Fi yang minta login dulu biasanya menjawab halaman HTML dengan status 200
  throw new GalatApi(data?.pesan ?? 'Server tidak menjawab. Coba lagi sebentar.', r.ok ? 0 : r.status, data?.galat)
}
