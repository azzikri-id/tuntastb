# API demo

Dokumen ini untuk demo publik. API sistem asli (`/api/app/*`) ada di [sistem-asli.md](sistem-asli.md#api).

Endpoint berjalan sebagai **Cloudflare Pages Functions** di [`functions/api`](../functions/api) dan membaca
database D1 lewat binding `DB`. Semua jawaban berupa JSON dengan `Cache-Control: no-store`.

Basis URL demo: `https://tuntastb.pages.dev`

| Metode | Alamat | Fungsi |
| --- | --- | --- |
| `GET` | `/api/pasien?sesi=…` | Semua pasien beserta strip 28 hari, faktor risiko, jadwal, video hari ini |
| `GET` | `/api/pasien?sesi=…&id=…` | Satu pasien saja; dipakai aplikasi pasien dan PMO |
| `POST` | `/api/pasien` | Daftarkan pasien baru beserta PMO |
| `POST` | `/api/peristiwa` | Catat dosis, keluhan, kunjungan, skrining, pesan, pengingat, keputusan dokter, hasil dahak, atau hasil akhir |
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
      "weight": null, // kosong untuk pasien demo lama
      "testBasis": null,
      "video": null,
      "contacts": [{ "id": 1, "nama": "Wati", "hubungan": "istri", "umur": 38 }],
      "reminder": null,
      // semua yang dicatat lewat aplikasi, urut waktu; dasar: true berarti bawaan data demo
      "events": [
        { "jenis": "tindakan", "at": "2026-12-14T01:17:44.120Z", "kode": "kunjungan_rumah", "catatan": "" }
      ],
      // strip dan faktor risiko sebelum peristiwa dihitung; hanya ada jika events tidak kosong
      "base": { "strip": ["…"], "reasons": ["…"] },
      "handled": { "action": "Jadwalkan kunjungan rumah", "at": "2026-12-14T01:17:44.120Z" }
    }
  ]
}
```

- `video` berisi `{ recordedAt, duration, checks: [{ label, value }], flagged }` jika pasien mengirim video hari ini.
  `flagged` bernilai `true` jika keyakinan "tablet terlihat" di bawah 0,7.
- `strip` dan `reasons` sudah memperhitungkan `events`, dengan fungsi `turunkan()` di
  [`src/data/peristiwa.js`](../src/data/peristiwa.js) yang juga dipakai frontend.
- `handled` adalah tanggapan terakhir petugas atau dokter. Kembali `null` bila sesudahnya ada keluhan berat atau dahak
  positif yang baru.
- Hari pengobatan, fase, dan total skor tidak dikirim; frontend menghitungnya dengan `hydrate()` di
  [`src/data/patients.js`](../src/data/patients.js).
- Daftar berisi pasien dasar ditambah pasien yang didaftarkan oleh sesi ini saja.

## `POST /api/pasien`

```bash
curl -X POST https://tuntastb.pages.dev/api/pasien \
  -H "content-type: application/json" \
  -d '{"sesi":"contoh-sesi-123","nama":"Ratih Puspitasari","umur":36,"jenisKelamin":"P","desa":"Cipadung",
       "rt":"04","telepon":"081234567890","hasilTes":"tcm","beratBadan":52,
       "pmo":{"nama":"Hendra","hubungan":"suami","telepon":"081298765432"},"setujuVideo":true}'
```

| Field | Nilai |
| --- | --- |
| `nama` | Teks, 3–60 huruf |
| `umur` | Bilangan bulat 15–110 (pasien anak memakai alur lain) |
| `jenisKelamin` | `L` atau `P` |
| `desa` | Salah satu desa di wilayah puskesmas (`DESA` di [`src/data/aturan.js`](../src/data/aturan.js)) |
| `rt` | 1–3 angka |
| `telepon` | Diawali `08`, 10–13 angka. Disimpan tersamar, misalnya `0812-••••-7890` |
| `hasilTes` | `tcm`, `bta`, atau `klinis` |
| `beratBadan` | Bilangan bulat 30–150 kg; menentukan jumlah tablet KDT |
| `pmo` | Opsional: `{ nama, hubungan, telepon? }`, `hubungan` salah satu dari `HUBUNGAN_PMO` |
| `setujuVideo` | `true` atau `false`. Tanpa persetujuan video, `pmo` wajib diisi |

Validasinya memakai fungsi `cekPendaftaran()` yang sama dengan formulir. Server lalu menyimpan dalam satu
transaksi: data pasien (mulai minum obat hari ini, tipe `SO`), dosis hari ini berstatus `belum`, jadwal ambil obat
(hari ke-15) dan cek dahak (hari ke-56), faktor risiko awal, dan PMO. NIK tidak dikirim ke server.

Jawaban: `201` dengan `{ "ok": true, "id": "TB-SKM-0431" }`. Nomor register dibuat berurutan oleh server.

Jika ada kolom yang salah, jawabannya `400` dengan pesan per kolom:

```json
{ "ok": false, "pesan": "Data belum lengkap.", "galat": { "umur": "Umur 15–110 tahun (pasien anak memakai alur lain).", "telepon": "Nomor HP diawali 08, 10–13 angka." } }
```

## `POST /api/verifikasi`

```bash
curl -X POST https://tuntastb.pages.dev/api/verifikasi \
  -H "content-type: application/json" \
  -d '{"sesi":"contoh-sesi-123","pasienId":"TB-SKM-0129","keputusan":"diterima"}'
```

| Field | Nilai |
| --- | --- |
| `pasienId` | Nomor register pasien yang punya video hari ini, dari data demo atau baru dikirim dari HP |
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

## `POST /api/peristiwa`

Satu pintu untuk semua catatan dari aplikasi HP, petugas, dan dokter.

```bash
curl -X POST https://tuntastb.pages.dev/api/peristiwa \
  -H "content-type: application/json" \
  -d '{"sesi":"contoh-sesi-123","pasienId":"TB-SKM-0178","jenis":"keluhan",
       "data":{"gejala":["kuning","mual"],"sejak":"Hari ini"}}'
```

| `jenis` | Dicatat oleh | Isi `data` |
| --- | --- | --- |
| `dosis` | Pasien, PMO | `{ cara: "video" }` atau `{ cara: "pmo", alasan }` |
| `keluhan` | Pasien | `{ gejala: [id, …], sejak }`. Tingkat bahaya dihitung server |
| `pesan` | Pasien, petugas | `{ dari: "pasien" \| "petugas", teks }` |
| `pengingat` | Pasien | `{ jam: "07.00", kePmo: true }` |
| `kunjungan` | Kader | `{ bertemu: false, catatan? }` atau `{ bertemu: true, sisa, seharusnya, alasan: […], tindakan: […], catatan? }` |
| `skrining` | Kader | `{ hasil: [{ kontakId?, nama, hubungan, umur, gejala: […] }] }`. Tanpa `kontakId` berarti anggota keluarga baru |
| `dokter` | Dokter | `{ keputusan: "lanjut" \| "henti_sementara" \| "periksa_lab" \| "rujuk_rs", catatan? }` |
| `dahak` | Petugas | `{ bulan: 2 \| 5 \| 6, hasil: "negatif" \| "positif" }` |
| `akhir` | Petugas | `{ hasil: "sembuh" \| "lengkap" \| "gagal" \| "putus" \| "pindah" \| "meninggal" }` |

Pilihan yang diizinkan untuk gejala, alasan, dan lainnya ada di [`src/data/peristiwa.js`](../src/data/peristiwa.js).
Hasil dahak yang terlalu dini dan hasil akhir yang syaratnya belum terpenuhi ditolak dengan `400` beserta alasannya,
misalnya `"Perlu hasil dahak akhir yang negatif."`

Jawaban: `201` dengan `{ "ok": true, "at": "2026-12-14T00:02:11.482Z" }`.

## `POST /api/demo/reset`

```bash
curl -X POST https://tuntastb.pages.dev/api/demo/reset \
  -H "content-type: application/json" -d '{"sesi":"contoh-sesi-123"}'
```

Menghapus semua baris milik sesi tersebut di setiap tabel, termasuk pasien yang didaftarkan sesi itu beserta data
turunannya. Data dasar tidak tersentuh.

## Galat

Galat dijawab dengan `{ "ok": false, "pesan": "…" }` dan kode status yang sesuai:

| Kode | Kapan |
| --- | --- |
| `400` | Body bukan JSON, terlalu besar, `sesi` tidak valid, nilai di luar daftar yang diizinkan, atau syarat klinis belum terpenuhi |
| `404` | Pasien atau video hari ini tidak ditemukan, atau alamat API tidak dikenal |
| `405` | Metode salah (header `Allow` menyebut metode yang benar) |
| `409` | Nomor register bentrok dengan pendaftaran lain di saat yang sama, dua kali berturut-turut |
| `429` | Sesi sudah mencapai 500 catatan atau 20 pasien baru |
| `500` | Gagal membaca atau menulis database |

## Keamanan

- Semua query memakai prepared statement dengan parameter, tidak ada SQL yang dirangkai dari input.
- Body dibatasi 2 KB (4 KB untuk pendaftaran, 8 KB untuk peristiwa) dan harus `application/json`.
- Nomor HP disimpan tersamar dan NIK tidak disimpan sama sekali, karena ini demo publik.
- Data sesi demo, termasuk pasien yang didaftarkan pengunjung, dibersihkan otomatis setelah 7 hari.
- Middleware [`functions/api/_middleware.js`](../functions/api/_middleware.js) menolak alamat dan metode yang
  tidak terdaftar sebelum mencapai endpoint.
- Header keamanan situs (`Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)
  diatur di [`public/_headers`](../public/_headers).
- Tidak ada autentikasi, karena ini demo publik dengan data fiktif. Akun dan hak akses ada di sistem asli.
