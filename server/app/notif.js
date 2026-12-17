// Pemberitahuan ke HP lewat Web Push.
// Yang dikirim lewat layanan push Google/Apple/Mozilla hanya "ketukan" kosong; isinya diambil aplikasi langsung
// dari server ini (GET /api/app/notif), jadi pihak ketiga tidak pernah menerima data pasien.
// Teksnya juga tidak menyebut penyakit, karena bisa muncul di layar kunci.

const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
const b64urlTeks = (s) => b64url(new TextEncoder().encode(s))

// layanan push milik browser yang dikenal; alamat lain ditolak supaya server tidak bisa disuruh menghubungi sembarang alamat
const LAYANAN = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /\.push\.apple\.com$/]
export function endpointSah(alamat) {
  try {
    const u = new URL(alamat)
    return u.protocol === 'https:' && alamat.length < 1000 && LAYANAN.some((r) => r.test(u.hostname))
  } catch {
    return false
  }
}

/** Kunci publik VAPID (untuk browser) dari VAPID_JWK. null kalau notifikasi belum disiapkan di server. */
export function kunciPublik(env) {
  try {
    const { x, y } = JSON.parse(env.VAPID_JWK)
    const biner = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    return b64url(new Uint8Array([4, ...biner(x), ...biner(y)]))
  } catch {
    return null
  }
}

async function tandaTangan(env, asal) {
  const { kty, crv, d, x, y } = JSON.parse(env.VAPID_JWK)
  const kunci = await crypto.subtle.importKey('jwk', { kty, crv, d, x, y }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const badan = `${b64urlTeks(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64urlTeks(
    JSON.stringify({ aud: asal, exp: Math.floor(Date.now() / 1000) + 6 * 3600, sub: env.ALAMAT ?? 'https://tuntastb.pages.dev' }),
  )}`
  const ttd = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kunci, new TextEncoder().encode(badan))
  return `vapid t=${badan}.${b64url(ttd)}, k=${kunciPublik(env)}`
}

export const MAKS_KIRIM = 40 // paket gratis Cloudflare: 50 permintaan keluar per eksekusi

/**
 * Simpan pemberitahuan lalu ketuk HP penerimanya. pesan: [{ akunId, judul, isi, ke, kunci }].
 * kunci yang sama untuk akun yang sama hanya terkirim sekali. Tidak pernah melempar galat.
 */
export async function beriTahu(env, db, pesan) {
  try {
    if (!pesan.length) return 0
    const kini = new Date().toISOString()
    // satu kueri untuk semuanya: paket gratis membatasi 50 kueri per eksekusi
    const { results: baru } = await db
      .prepare(
        `INSERT INTO notif (akun_id, judul, isi, ke, kunci, dibuat_pada)
         SELECT value ->> 'akunId', value ->> 'judul', value ->> 'isi', value ->> 'ke', value ->> 'kunci', ? FROM json_each(?) WHERE true
         ON CONFLICT DO NOTHING RETURNING akun_id`,
      )
      .bind(kini, JSON.stringify(pesan.map((p) => ({ ...p, ke: p.ke ?? '', kunci: p.kunci ?? crypto.randomUUID() }))))
      .all()
    const tujuan = [...new Set(baru.map((x) => x.akun_id))]
    if (!tujuan.length || !kunciPublik(env)) return 0
    const { results: langganan } = await db
      .prepare(`SELECT endpoint FROM langganan WHERE akun_id IN (SELECT value FROM json_each(?)) ORDER BY dibuat_pada DESC LIMIT ${MAKS_KIRIM}`)
      .bind(JSON.stringify(tujuan))
      .all()

    const izin = new Map()
    for (const { endpoint } of langganan) {
      const asal = new URL(endpoint).origin
      if (!izin.has(asal)) izin.set(asal, await tandaTangan(env, asal))
    }
    const mati = []
    await Promise.all(
      langganan.map(async ({ endpoint }) => {
        try {
          const r = await fetch(endpoint, {
            method: 'POST',
            headers: { authorization: izin.get(new URL(endpoint).origin), ttl: '7200', urgency: 'high' },
          })
          if (r.status === 404 || r.status === 410) mati.push(endpoint)
        } catch {
          /* layanan push sedang tidak bisa dihubungi; kabarnya tetap ada di dalam aplikasi */
        }
      }),
    )
    if (mati.length) await db.prepare(`DELETE FROM langganan WHERE endpoint IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(mati)).run()
    return langganan.length - mati.length
  } catch (e) {
    console.error('notif', e)
    return 0
  }
}

/** Id akun aktif (sudah diaktifkan) menurut peran. pasienId: hanya untuk pasien/pmo. */
export async function cariAkun(db, { peran, puskesmasId, pasienId = null, desa = null }) {
  const { results } = await db
    .prepare(
      `SELECT id, wilayah FROM akun
       WHERE aktif = 1 AND sandi_hash IS NOT NULL AND puskesmas_id = ? AND peran IN (SELECT value FROM json_each(?)) AND (? IS NULL OR pasien_id = ?)`,
    )
    .bind(puskesmasId, JSON.stringify(peran), pasienId, pasienId)
    .all()
  return results.filter((a) => {
    const w = JSON.parse(a.wilayah)
    return !desa || !w.length || w.includes(desa)
  }).map((a) => a.id)
}

