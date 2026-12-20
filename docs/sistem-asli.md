# Sistem asli

TuntasTB punya dua pintu yang memakai layar yang sama:

| | Demo | Sistem asli |
| --- | --- | --- |
| Alamat | [tuntastb.pages.dev](https://tuntastb.pages.dev) (`/#/…`) | [tuntastb.pages.dev/app](https://tuntastb.pages.dev/app) |
| Masuk | Tanpa akun, bebas berganti peran | Akun dari puskesmas, tiap orang hanya melihat bagiannya |
| Tanggal | Dikunci ke 14 Desember 2026 | Tanggal sungguhan (WIB) |
| Data | 47 pasien contoh, tiap pengunjung punya salinannya | Satu data bersama untuk satu puskesmas |
| Video | Gambar simulasi | Direkam kamera HP, ditonton petugas, lalu dihapus |
| Dosis terlewat | Sudah ada di data contoh | Dihitung sendiri setiap hari |
| Di HP | Di dalam bingkai HP | Satu layar penuh, bisa dipasang di layar utama, jalan tanpa sinyal |
| Di laptop | Tetap di dalam bingkai HP | Menu di atas, isi dua kolom |
| Pengingat | Contoh tampilan | Pemberitahuan HP sungguhan |
| Database | `tuntastb-db` | `tuntastb-asli`, terpisah sepenuhnya |

> **Masih tahap uji coba.** Pakai orang yang tahu dan setuju ikut mencoba, dengan data karangan. Syarat sebelum dipakai
> pasien sungguhan ada di [bagian terakhir](#sebelum-dipakai-pasien-sungguhan).

## Mulai memakai

1. **Petugas pertama** membuka tautan aktivasi dari `npm run app:akun -- --remote`, lalu mengisi nama, nomor HP, dan kata
   sandinya sendiri. Langkah lengkapnya, termasuk kalau semua petugas lupa kata sandi, ada di [contekan perintah](perintah.md).
2. Petugas mengisi profil puskesmas: nama, kode singkat, jam loket, dan desa di wilayahnya.
3. Di halaman **Tim**, petugas menambah dokter dan kader. Di **Daftarkan pasien**, petugas mendaftarkan pasien dan PMO-nya.
4. Setiap orang baru mendapat **kode masuk**: kode QR untuk dipindai di tempat, atau tautan yang dikirim lewat WhatsApp.
   Kodenya sekali pakai dan berlaku 7 hari.
5. Pasien memindai kodenya, membaca persetujuan video, lalu membuat PIN 6 angka.

Supaya pengingat muncul, pasien menyalakan pemberitahuan di menu **Akun**. Di iPhone, aplikasinya harus dipasang dulu ke
layar utama (*Bagikan → Tambah ke Layar Utama*).

## Siapa bisa apa

| | Petugas TB | Dokter | Kader | Pasien | PMO |
| --- | --- | --- | --- | --- | --- |
| Melihat pasien | Semua di puskesmasnya | Semua di puskesmasnya; layarnya berisi yang dirujuk | Di desanya, hanya untuk tugasnya | Dirinya sendiri | Yang didampingi |
| Alasan skor dan catatan petugas | Ya | Ya | Ya, untuk tugasnya | Tidak | Tidak |
| Menonton video | Ya | Tidak | Tidak | Hanya sebelum dikirim | Tidak |
| Mencatat | Tindak lanjut, dahak, ambil obat, hasil akhir, balasan pesan | Keputusan rujukan | Kunjungan, kontak serumah | Video, keluhan, pesan, jam pengingat | Konfirmasi dosis |
| Mengatur akun | Ya | Tidak | Tidak | Tidak | Tidak |

Izin diperiksa di server untuk setiap permintaan ([`server/app/rute.js`](../server/app/rute.js),
[`server/app/catat.js`](../server/app/catat.js)). Menyembunyikan tombol saja tidak dianggap cukup.

## Yang terjadi pada video

1. Kamera depan merekam 6–25 detik tanpa suara. HP memeriksa tiga hal sederhana: cukup terang, ada gerakan, cukup lama.
2. Pasien menonton ulang, lalu mengirim. Tanpa sinyal, videonya menunggu di HP dan terkirim sendiri.
3. Server menyimpannya di Workers KV, bukan di database. Hanya petugas TB puskesmas itu yang bisa memutarnya, dan setiap
   pemutaran dicatat.
4. Begitu petugas memutuskan, videonya dihapus. Kalau tidak sempat diperiksa, terhapus sendiri setelah 7 hari.

**Belum ada pengecekan dengan AI.** Aplikasi tidak menilai apakah obatnya benar ditelan; itu tetap keputusan petugas.

## Tanpa sinyal

- Aplikasi HP tetap terbuka dengan data terakhir.
- Semua catatan masuk antrean di HP dulu, lalu dikirim saat ada sinyal. Di Chrome Android, pengiriman tetap jalan
  walaupun aplikasinya sudah ditutup.
- Setiap catatan punya kunci unik, jadi kiriman ulang tidak tercatat dua kali.
- Catatan yang menyusul masuk ke tanggal kejadiannya, paling lama 3 hari ke belakang.
- Data di HP dihapus saat keluar dari akun. Sebelum itu, data terakhir (termasuk daftar tugas kader) tersimpan di HP, jadi HP
  yang dipakai bertugas perlu kunci layar. Kalau HP hilang, petugas membuat **kode baru**: akses lama langsung mati.

## Pemberitahuan

Worker terjadwal `tuntastb-pengingat` berjalan tiap 10 menit:

| Kapan | Ke siapa |
| --- | --- |
| Jam minum obat yang dipilih pasien | Pasien |
| Dua jam kemudian, kalau dosis belum tercatat | Pasien, dan PMO kalau pasien mengizinkan |
| Ada keluhan, pesan, rujukan, arahan dokter, atau tugas kunjungan | Yang perlu menanganinya |

- Teksnya tidak pernah menyebut penyakit atau obat, karena bisa terbaca orang lain di layar kunci.
- Layanan push milik Google, Apple, atau Mozilla hanya menerima ketukan kosong. Isinya diambil HP langsung dari server TuntasTB.
- Pasien yang obatnya sedang ditahan dokter tidak diingatkan.

## Hitungan harian

Strip 28 hari dan faktor risiko dihitung setiap kali data dibuka, dari catatan dosis yang ada
([`src/data/harian.js`](../src/data/harian.js)). Hari kemarin tanpa catatan otomatis menjadi "terlewat".

| Faktor | Poin |
| --- | --- |
| Terlewat berturut-turut 2, 3–4, 5–6, 7 hari atau lebih | 30, 40, 55, 70 |
| Dosis lain yang terlewat dalam 28 hari | 10 per dosis, paling banyak 24 |
| Kepatuhan 14 hari di bawah 75% | 35 |
| Terlambat ambil obat 1, 2, 3 hari atau lebih | 20, 24, 25 |
| Obat ditahan 1–2, 3–6, 7 hari atau lebih | 10, 30, 45 |
| 4 hari atau lebih berturut-turut hanya konfirmasi PMO | 22 |
| Belum punya PMO, tanpa video, dua minggu pertama, usia 60 ke atas | 15, 10, 10, 5 |

Poin dari keluhan, hasil dahak, dan keputusan dokter sama dengan [demo](prd.md#8-model-skor-risiko-putus-obat). Hari yang
obatnya ditahan dokter tidak dihitung terlewat. Semua bobot masih usulan.

## Keamanan

| Hal | Cara |
| --- | --- |
| Kata sandi dan PIN | Dicampur rahasia server, lalu PBKDF2 50.000 putaran dengan garam per akun. Isi database saja tidak cukup untuk menebak PIN |
| Sesi | Kue `HttpOnly`, `Secure`, `SameSite=Strict`. Petugas dan dokter 12 jam, kader 30 hari, pasien dan PMO 200 hari |
| Menebak sandi | 5 kali salah mengunci akun itu 15 menit, dihitung juga per alamat jaringan |
| Kode masuk | Sekali pakai, 7 hari, yang disimpan hanya sidiknya |
| Situs lain | Permintaan tulis hanya diterima dari halaman sendiri; kebijakan konten melarang skrip dan sambungan dari luar |
| Jejak akses | Masuk, menonton video, dan perubahan akun atau data pasien dicatat siapa dan kapan |
| NIK | Tidak diminta dan tidak disimpan |

## Database

Tiga belas tabel di [`migrations-app/0001_awal.sql`](../migrations-app/0001_awal.sql). Berbeda dari demo, strip dan skor tidak
disimpan: keduanya selalu dihitung dari catatan, jadi tidak mungkin basi.

```mermaid
erDiagram
  puskesmas ||--o{ akun : "punya"
  puskesmas ||--o{ pasien : "menangani"
  pasien ||--o{ akun : "akun pasien dan PMO"
  pasien ||--o{ dosis : "satu baris per hari"
  pasien ||--o{ peristiwa : "semua catatan"
  pasien ||--o{ kontak_serumah : "tinggal bersama"
  akun ||--o{ peristiwa : "mencatat"
  akun ||--o{ dosis : "memutuskan"
  akun ||--o| kode_aktivasi : "diaktifkan dengan"
  akun ||--o{ sesi_masuk : "sedang masuk"
  akun ||--o{ langganan : "HP yang dikabari"
  akun ||--o{ notif : "menerima"
  akun ||--o{ jejak : "tercatat di"

  pasien {
    text id PK "TB-SKM-0001"
    text nama
    integer setuju_video
    text tanggal_mulai
    text tercatat_sejak
    text ambil_obat
    text jam_pengingat
    text ditutup
  }
  akun {
    integer id PK
    text peran "petugas_tb, dokter, kader, pasien, pmo"
    text hp
    text sandi_hash
    text pasien_id FK
    text wilayah "desa, khusus kader"
  }
  dosis {
    integer id PK
    text pasien_id FK
    text tanggal
    text cara "video, pmo"
    text direkam_pada "jam di HP"
    text diterima_pada "jam di server"
    text video_kunci
    text keputusan "diterima, rekam_ulang"
  }
  peristiwa {
    integer id PK
    text pasien_id FK
    text jenis
    text isi "JSON"
    integer akun_id FK
    text kunci "cegah kiriman ganda"
  }
```

Tabel `percobaan` (penghitung salah sandi) berdiri sendiri.

## API

Semua alamat di bawah `/api/app/` dan membutuhkan kue sesi, kecuali tiga yang pertama. Galat dijawab dengan
`{ "ok": false, "pesan": "…", "galat"?: { kolom: "…" } }`.

| Metode dan alamat | Untuk | Fungsi |
| --- | --- | --- |
| `POST masuk` | Semua | `{ kelompok, hp, sandi }` |
| `POST aktivasi/cek` | Semua | Melihat kode itu milik siapa |
| `POST aktivasi` | Semua | Memakai kode dan membuat sandi atau PIN |
| `POST keluar`, `POST sandi`, `GET saya` | Yang masuk | Sesi, ganti sandi, profil |
| `GET pasien`, `GET denyut` | Yang masuk | Data sesuai peran; penanda murah kalau ada data baru |
| `POST peristiwa` | Sesuai peran | `{ pasienId, jenis, data, at?, kunci? }` |
| `POST dosis` | Pasien | Berkas video, keterangannya di header `x-rincian` |
| `POST ingatkan` | PMO | Mengetuk HP pasien, paling banyak 3 kali sehari |
| `POST langganan`, `GET notif` | Yang masuk | Mendaftarkan HP, mengambil isi pemberitahuan |
| `GET video`, `POST verifikasi` | Petugas | Menonton dan memutuskan |
| `POST pasien`, `pasien/ubah`, `pasien/pmo`, `pasien/hapus` | Petugas | Pendaftaran dan data pasien |
| `GET tim`, `POST tim`, `akun/kode`, `akun/nonaktif`, `puskesmas` | Petugas | Akun dan profil puskesmas |

## Menjalankan di komputer sendiri

```bash
npm install
npm run app:siap     # rahasia lokal dan tabel sistem asli
npm run dev:full     # http://127.0.0.1:8788/app
npm run app:akun     # di terminal lain: tautan aktivasi petugas pertama
npm run test:app     # 28 uji API, hanya untuk server lokal
```

Kamera dan pemberitahuan butuh `127.0.0.1`, `localhost`, atau HTTPS.

## Memasang di akun Cloudflare sendiri

Sesudah demo terpasang ([README](../README.md#menjalankan-di-komputer-sendiri)):

```bash
npx wrangler d1 create tuntastb-asli          # salin id ke wrangler.toml dan pekerja/wrangler.toml
npx wrangler kv namespace create VIDEO        # salin id ke wrangler.toml
npm run app:migrate:remote
npm run deploy && npm run deploy:pengingat
npm run app:rahasia                           # membuat rahasia langsung di Cloudflare
npm run deploy                                # supaya rahasianya terpakai
npm run app:akun -- --remote                  # tautan petugas pertama
```

Semuanya muat di paket gratis tanpa kartu. Batas yang paling dulu terasa adalah KV: 1 GB video dan 1.000 video per hari. Untuk
50 pasien dengan video sekitar 2 MB yang dihapus setelah diperiksa, itu masih longgar. Pengingat terkirim paling banyak 40 per
10 menit.

## Sebelum dipakai pasien sungguhan

- [ ] Izin puskesmas dan dinas kesehatan, serta persetujuan etik kalau untuk penelitian
- [ ] Isi klinis (pemilahan keluhan, bobot skor, panduan) ditinjau dokter dan pemegang program TB
- [ ] Penilaian dampak pelindungan data pribadi (UU No. 27 Tahun 2022) dan perjanjian soal data yang disimpan di luar negeri
- [ ] Uji keamanan oleh orang lain
- [ ] Cadangan data terjadwal di luar Cloudflare
- [ ] Pengawasan tatap muka tetap berjalan selama masa uji

**Belum ada:** kode lewat SMS, model AI untuk mengecek video, sambungan ke SITB dan SATUSEHAT, banyak puskesmas dalam satu
pemasangan, dan aplikasi di Play Store.
