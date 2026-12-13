# API

Endpoint berjalan sebagai **Cloudflare Pages Functions** di [`functions/api`](../functions/api) dan membaca
database D1 lewat binding `DB`. Semua jawaban berupa JSON dengan `Cache-Control: no-store`.

Basis URL demo: `https://tuntastb.pages.dev`

| Metode | Alamat | Fungsi |
| --- | --- | --- |
| `GET` | `/api/pasien?sesi=…` | Semua pasien beserta strip 28 hari, faktor risiko, jadwal, video hari ini |
| `POST` | `/api/verifikasi` | Simpan keputusan petugas atas video hari ini |
| `POST` | `/api/tindak-lanjut` | Catat tindakan petugas untuk seorang pasien |
| `POST` | `/api/demo/reset` | Hapus semua perubahan milik sesi demo |

## Sesi demo

Setiap permintaan membawa `sesi`: id acak yang dibuat browser pengunjung dan disimpan di `localStorage`
(`tuntastb-sesi`). Hanya huruf, angka, dan tanda hubung, 8–64 karakter. Perubahan disimpan dengan id ini
sehingga pengunjung tidak saling menimpa. Penjelasan lengkap ada di [database.md](database.md#keputusan-desain).

## `GET /api/pasien`

```bash
curl "https://tuntastb.pages.dev/api/pasien?sesi=contoh-sesi-123"
```

```jsonc
{
  "ok": true,
  "hariIni": "2026-12-14",
  "pasien": [
    {
      "id": "TB-SKM-0108",
      "name": "Rudi Hartono",
      "age": 41,
      "sex": "L",
      "desa": "Sukamaju",
      "rt": "03",
      "phone": "0812-••••-1000",
      "startDate": "2026-10-29",
      "pmo": { "name": "Wati", "rel": "istri" },
      // 28 hari terakhir, paling kanan = hari ini
      // o terverifikasi · p dikonfirmasi PMO · v menunggu verifikasi · m terlewat · t belum · - belum mulai
      "strip": ["o", "o", "o", "o", "o", "m", "…", "o", "m", "m", "m", "t"],
      "reasons": [
        { "pts": 40, "text": "3 dosis terlewat berturut-turut (Jum–Min)" },
        { "pts": 25, "text": "Terlambat ambil obat 3 hari" }
      ],
      "nextPickup": "2026-12-11",
      "nextSputum": "2026-12-23",
      "sputumMonth": 2,
      "log": [["Min", "Pengingat ke-3 tidak dibuka"], ["Sab", "Pesan ke PMO belum dibalas"]],
      "video": null,
      "handled": { "action": "Jadwalkan kunjungan rumah", "at": "2026-12-13T11:17:44Z" }
    }
  ]
}
```

- `video` berisi `{ recordedAt, duration, checks: [{ label, value }], flagged }` jika pasien mengirim video hari ini.
  `flagged` bernilai `true` jika keyakinan "tablet terlihat" di bawah 0,7.
- Keputusan verifikasi milik sesi ini mengubah huruf terakhir `strip`: `diterima` menjadi `o`, `rekam_ulang` menjadi `t`.
- `handled` adalah tindakan terakhir (tindak lanjut atau permintaan rekam ulang), atau `null`.
- Hari pengobatan, fase, dan total skor tidak dikirim; frontend menghitungnya dengan `hydrate()` di
  [`src/data/patients.js`](../src/data/patients.js).

## `POST /api/verifikasi`

```bash
curl -X POST https://tuntastb.pages.dev/api/verifikasi \
  -H "content-type: application/json" \
  -d '{"sesi":"contoh-sesi-123","pasienId":"TB-SKM-0129","keputusan":"diterima"}'
```

| Field | Nilai |
| --- | --- |
| `pasienId` | Nomor register pasien yang punya video hari ini |
| `keputusan` | `diterima` atau `rekam_ulang` |

Satu sesi hanya punya satu keputusan per video; keputusan baru menggantikan yang lama.
Jawaban: `{ "ok": true }`.

## `POST /api/tindak-lanjut`

```bash
curl -X POST https://tuntastb.pages.dev/api/tindak-lanjut \
  -H "content-type: application/json" \
  -d '{"sesi":"contoh-sesi-123","pasienId":"TB-SKM-0108","jenis":"kunjungan_rumah","catatan":"Pasien ke luar kota sampai Kamis"}'
```

| Field | Nilai |
| --- | --- |
| `jenis` | `telepon`, `hubungi_pmo`, `tunjuk_pmo`, `kunjungan_rumah`, atau `rujuk_dokter` |
| `catatan` | Opsional, dipangkas menjadi maksimal 500 karakter |

Jawaban: `{ "ok": true, "dibuatPada": "2026-12-13T11:17:44Z" }`.

## `POST /api/demo/reset`

```bash
curl -X POST https://tuntastb.pages.dev/api/demo/reset \
  -H "content-type: application/json" -d '{"sesi":"contoh-sesi-123"}'
```

Menghapus baris `verifikasi` dan `tindak_lanjut` milik sesi tersebut. Data dasar tidak tersentuh.

## Galat

Galat dijawab dengan `{ "ok": false, "pesan": "…" }` dan kode status yang sesuai:

| Kode | Kapan |
| --- | --- |
| `400` | Body bukan JSON, lebih dari 2 KB, `sesi` tidak valid, atau nilai di luar daftar yang diizinkan |
| `404` | Pasien atau video hari ini tidak ditemukan, atau alamat API tidak dikenal |
| `405` | Metode salah (header `Allow` menyebut metode yang benar) |
| `429` | Sesi sudah mencapai 300 catatan tindak lanjut |
| `500` | Gagal membaca atau menulis database |

## Keamanan

- Semua query memakai prepared statement dengan parameter, tidak ada SQL yang dirangkai dari input.
- Body dibatasi 2 KB dan harus `application/json`.
- Middleware [`functions/api/_middleware.js`](../functions/api/_middleware.js) menolak alamat dan metode yang
  tidak terdaftar sebelum mencapai endpoint.
- Header keamanan situs (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)
  diatur di [`public/_headers`](../public/_headers).
- Belum ada autentikasi: ini demo publik dengan data fiktif.
