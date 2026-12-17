<p align="center">
  <img src="public/favicon.svg" alt="" width="56">
</p>

<h1 align="center">TuntasTB</h1>

<p align="center"><b>180 hari minum obat. Kami temani sampai tuntas.</b></p>

<p align="center">
  <a href="https://tuntastb.pages.dev"><b>Lihat demo langsung</b></a> ·
  <a href="https://tuntastb.pages.dev/#/petugas">Dasbor petugas</a> ·
  <a href="https://tuntastb.pages.dev/#/pasien">Aplikasi pasien</a> ·
  <a href="https://tuntastb.pages.dev/#/kader">Aplikasi kader</a> ·
  <a href="https://tuntastb.pages.dev/#/dokter">Halaman dokter</a> ·
  <a href="docs/prd.md">PRD</a> ·
  <a href="docs/database.md">Database</a> ·
  <a href="docs/api.md">API</a>
</p>

<p align="center">
  <a href="https://github.com/azzikri-id/tuntastb/actions/workflows/ci.yml"><img src="https://github.com/azzikri-id/tuntastb/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/React-19-2F5D50" alt="React 19">
  <img src="https://img.shields.io/badge/Cloudflare-Pages%20%2B%20D1-E8A33D" alt="Cloudflare Pages + D1">
  <a href="LICENSE"><img src="https://img.shields.io/badge/lisensi-MIT-8D968F" alt="Lisensi MIT"></a>
</p>

![Halaman depan TuntasTB](docs/screenshots/landing.png)

TuntasTB adalah prototipe pendamping pengobatan tuberkulosis (TBC) untuk **pasien** dan **petugas puskesmas**.
Pasien merekam video 15 detik saat minum obat, sistem melakukan pra-cek otomatis, lalu petugas melihat
dalam satu layar siapa yang mulai tertinggal, sebelum ia benar-benar berhenti berobat. Keluarga, kader, dan dokter
ikut terhubung: apa yang dicatat satu orang langsung terlihat oleh yang lain.

> **English summary.** TuntasTB is a tuberculosis treatment companion prototype: patients record a short video
> while taking their daily dose, an automated pre-check flags doubtful videos, and puskesmas (primary care) staff
> get a risk-ranked triage queue so they can reach out before a patient drops out. Patients, family observers,
> community health workers, nurses, and the doctor share one live record. Built with React and Cloudflare Pages
> Functions + D1. All patient data is fictional.

Proyek mata kuliah **Pengembangan Aplikasi Informatika Medis**. Semua data pasien di repositori ini fiktif.

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| [PRD](docs/prd.md) | Latar belakang dan sumber data, tujuan dan metrik, pengguna, use case, alur kerja, kebutuhan fungsional beserta status prototipe, model skor risiko, kebutuhan non-fungsional, risiko, rencana pengembangan |
| [Proses bisnis](docs/proses-bisnis.md) | Diagram alur per peran: keadaan sekarang, dosis harian, keluhan, kunjungan rumah, penutupan pengobatan |
| [Kebutuhan data](docs/kebutuhan-data.md) | Informasi yang dibutuhkan tiap peran, data yang dikumpulkan, aturan mutu data, privasi, pemetaan FHIR |
| [Database](docs/database.md) | Diagram relasi (ERD) 21 tabel, penjelasan tabel, keputusan desain skema, data demo |
| [API](docs/api.md) | Endpoint, contoh request dan response, kode galat, keamanan |
| [Pengujian](docs/pengujian.md) | Uji unit, uji API, 22 skenario kotak hitam, rencana SUS, rencana uji pra-cek dan skor |

## Masalahnya

Pengobatan TBC sensitif obat umumnya berlangsung 6 bulan, dengan obat yang harus diminum setiap hari. Gejala
biasanya membaik di bulan-bulan awal, sehingga banyak pasien merasa sudah sembuh dan berhenti. Putus obat
membuat pasien bisa kambuh dan berisiko menjadi TBC resisten obat yang pengobatannya jauh lebih berat.

Pengawasan minum obat langsung (DOT) membantu, tetapi menuntut pasien atau pengawas bertemu setiap hari.
Di sisi puskesmas, satu petugas TB memegang puluhan pasien dan biasanya baru tahu ada masalah ketika pasien
tidak datang mengambil obat.

## Solusinya

| Untuk | Yang dilakukan TuntasTB |
| --- | --- |
| **Pasien** | Satu tugas utama per hari: rekam minum obat. Strip berbentuk blister obat menunjukkan kemajuan, pengingat yang jamnya bisa diatur, lapor keluhan yang langsung memilah mana yang normal dan mana yang harus ke puskesmas hari itu, pesan ke petugas, jadwal, dan panduan. |
| **PMO** (pengawas menelan obat) | Mengonfirmasi dosis saat pasien tidak bisa merekam video, beserta alasannya, sehingga dosis tetap tercatat dan petugas tahu bedanya. Mendapat kabar saat pasien melapor gejala. |
| **Kader** | Daftar kunjungan rumah yang otomatis terisi dari tindak lanjut petugas, hitung sisa tablet untuk memeriksa kepatuhan, dan skrining gejala TBC pada kontak serumah. Laporannya langsung masuk ke petugas. |
| **Petugas puskesmas** | Antrean "Hari ini" yang diurutkan berdasarkan skor risiko putus obat, verifikasi video dengan hasil pra-cek, kabar masuk dari lapangan, tindak lanjut dalam beberapa tombol, pencatatan cek dahak, penutupan pengobatan, dan pendaftaran pasien baru. |
| **Dokter** | Surat rujukan satu halaman untuk keluhan berat dan dahak positif, dengan empat pilihan keputusan yang langsung sampai ke HP pasien. |

### Skor risiko putus obat

Skor adalah jumlah poin dari faktor yang bisa dibaca manusia, bukan model kotak hitam. Setiap pasien selalu
menampilkan *mengapa* skornya sekian.

| Skor | Kelompok | Contoh faktor |
| --- | --- | --- |
| 70 ke atas | **Perlu tindakan** | dosis terlewat berturut-turut, keluhan berat, dahak masih positif di bulan ke-5 |
| 40–69 | **Pantau** | kepatuhan 14 hari menurun, akan pindah kerja, nomor HP tidak aktif |
| di bawah 40 | **Sesuai jalur** | faktor dasar (usia, jarak ke puskesmas), dua minggu pertama pengobatan |

Skor dihitung ulang setiap ada keluhan, hasil dahak, laporan kader, atau keputusan dokter. Aturannya ada di
[`src/data/peristiwa.js`](src/data/peristiwa.js), satu berkas yang dipakai bersama oleh API dan frontend, dan diuji
di [`scripts/uji-aturan.mjs`](scripts/uji-aturan.mjs). Bobotnya masih usulan dan perlu divalidasi dengan data nyata.

## Tampilan

| Dasbor petugas: keluhan berat baru masuk | Halaman dokter: surat rujukannya |
| --- | --- |
| ![Dasbor petugas](docs/screenshots/dasbor.png) | ![Halaman dokter](docs/screenshots/dokter.png) |
| **Verifikasi video** | **Pendaftaran pasien** |
| ![Verifikasi video](docs/screenshots/verifikasi-video.png) | ![Pendaftaran pasien](docs/screenshots/pendaftaran.png) |
| **Catat tindak lanjut** | **Kohort: dinding strip 28 hari** |
| ![Catat tindak lanjut](docs/screenshots/tindak-lanjut.png) | ![Kohort](docs/screenshots/kohort.png) |

**Aplikasi HP:** 24 layar untuk pasien (13), PMO (6), dan kader (5). Sebagian di antaranya:

![Layar aplikasi pasien, PMO, dan kader](docs/screenshots/layar-hp.png)

<p align="center"><img src="docs/screenshots/dasbor-mobile.png" alt="Dasbor petugas di layar HP" width="300"><br><sub>Dasbor petugas juga bisa dipakai di HP</sub></p>

## Coba demonya

Buka **https://tuntastb.pages.dev**. Tidak perlu akun.

| Alamat | Isi |
| --- | --- |
| [`/#/`](https://tuntastb.pages.dev/#/) | Halaman depan dengan animasi: strip blister, garis waktu 180 hari, cerita cara kerja |
| [`/#/petugas`](https://tuntastb.pages.dev/#/petugas) | Dasbor petugas: ringkasan satu kalimat, antrean berdasarkan risiko, panel detail pasien |
| [`/#/kohort`](https://tuntastb.pages.dev/#/kohort) | Strip 28 hari semua pasien, bisa disaring dan diurutkan |
| [`/#/daftar`](https://tuntastb.pages.dev/#/daftar) | Pendaftaran pasien baru dan PMO; tablet KDT, jadwal, dan skor awal dihitung saat mengetik |
| [`/#/dokter`](https://tuntastb.pages.dev/#/dokter) | Meja dokter: surat rujukan dan keputusan |
| [`/#/pasien`](https://tuntastb.pages.dev/#/pasien) | Aplikasi pasien di bingkai HP, 13 layar: pengingat, beranda, rekam minum obat, keluhan, pesan, kabar, riwayat, jadwal, panduan, akun, dan momen penting |
| [`/#/pmo`](https://tuntastb.pages.dev/#/pmo) | Aplikasi PMO, 6 layar: status minum obat hari ini, konfirmasi dosis, kabar, riwayat, panduan |
| [`/#/kader`](https://tuntastb.pages.dev/#/kader) | Aplikasi kader, 5 layar: tugas hari ini, kunjungan rumah, kontak serumah, laporan |
| [`/#/masuk`](https://tuntastb.pages.dev/#/masuk) | Halaman masuk petugas, dengan pintasan ke setiap peran demo |

Dasbor dirancang untuk dipakai dengan papan ketik, karena petugas memprosesnya setiap pagi:

| Tombol | Fungsi |
| --- | --- |
| `Ctrl K` atau `/` | Cari pasien atau perintah |
| `J` / `K` | Pasien berikutnya / sebelumnya |
| `A` | Catat tindak lanjut (pilih `1`–`4`, `Enter` simpan) |
| `V` | Verifikasi video (`Enter` terima, `R` minta rekam ulang, `→` lewati) |
| `Esc` | Tutup |

**Cara terbaik mencobanya: buka tiga tab.**

1. Di [aplikasi pasien](https://tuntastb.pages.dev/#/pasien), pilih *Lapor keluhan*, centang "Kulit atau mata
   menguning", lalu kirim.
2. Lihat [dasbor petugas](https://tuntastb.pages.dev/#/petugas): Bu Sari naik ke urutan teratas tanpa memuat ulang
   halaman.
3. Beri keputusan di [halaman dokter](https://tuntastb.pages.dev/#/dokter), lalu lihat arahannya muncul di HP pasien.

Semua catatan **tersimpan di database** dan tetap ada setelah halaman dimuat ulang. Setiap pengunjung mendapat sesi demo sendiri, jadi perubahan Anda tidak terlihat oleh pengunjung lain.
Untuk mengembalikan demo ke kondisi awal, buka `Ctrl K` lalu pilih **Atur ulang demo saya**.

"Hari ini" di demo dikunci ke Senin, 14 Desember 2026 supaya tampilan selalu konsisten.

## Arsitektur

```mermaid
flowchart LR
  subgraph Browser
    A["React 19 SPA<br/>landing · dasbor · dokter<br/>aplikasi pasien, PMO, kader"]
  end
  subgraph Cloudflare
    B["Pages<br/>aset statis + _headers"]
    C["Pages Functions<br/>/api/*"]
    D[("D1 (SQLite)<br/>tuntastb-db")]
  end
  A -- "HTML, JS, CSS" --> B
  A -- "fetch JSON + id sesi demo" --> C
  C -- "prepared statements, batch" --> D
```

- **Frontend:** React 19 + Vite 7, CSS murni dengan design token, tanpa library UI. Routing berbasis hash.
- **API:** Cloudflare Pages Functions (berbasis file di [`functions/api`](functions/api)). Validasi input, batas ukuran
  body, query dengan parameter, dan middleware yang menolak metode atau alamat yang tidak dikenal.
- **Database:** Cloudflare D1. Skema di [`migrations/`](migrations), data demo dibuat dari generator yang sama
  dengan frontend ([`scripts/buat-seed.mjs`](scripts/buat-seed.mjs)) sehingga keduanya tidak pernah berbeda.
  Diagram dan penjelasan tabel ada di [docs/database.md](docs/database.md).
- **Satu aturan, dua tempat:** validasi, skor risiko, dan syarat klinis ditulis sekali di `src/data/` dan dijalankan
  oleh server dan browser, jadi keduanya tidak bisa berbeda pendapat.
- **Antar-tab langsung:** perubahan di satu tab diumumkan lewat `BroadcastChannel`, lalu tab lain mengambil data terbaru.
- **Mode cadangan:** jika API tidak tersedia, semua fitur tetap berjalan dengan data di browser, dan dasbor menampilkan
  label "Data lokal" agar jelas sumbernya.

Semua layanan di atas masuk paket gratis Cloudflare dan tidak "tidur" saat tidak ada pengunjung.

## Keputusan desain

- **Tanpa sidebar.** Navigasi berupa "pulau" melayang di atas, supaya ruang layar dipakai untuk antrean pasien,
  bukan menu.
- **Strip blister** dipakai di semua tempat (aplikasi pasien, dasbor, kohort) sebagai satu bahasa visual untuk
  status dosis harian: diminum terverifikasi, dikonfirmasi PMO, menunggu verifikasi, terlewat.
- **Ringkasan dalam satu kalimat** ("3 pasien perlu ditelepon hari ini, 11 video menunggu verifikasi…")
  menggantikan deretan kartu angka.
- **Mesin mengecek, manusia memutuskan.** Pra-cek otomatis hanya memberi tanda; keputusan menerima dosis selalu
  di tangan petugas.
- **Mudah dibaca.** Huruf Atkinson Hyperlegible untuk teks, ukuran besar di aplikasi pasien, dan animasi
  otomatis dimatikan untuk pengguna yang memilih "kurangi gerakan".

## Menjalankan di komputer sendiri

Prasyarat: Node.js 20.19+ atau 22.12+.

```bash
npm install
npm run dev            # frontend saja, data lokal: http://localhost:5173
```

Untuk menjalankan bersama API dan database D1 lokal (tanpa akun Cloudflare):

```bash
npm run db:migrate:local   # buat tabel
npm run db:seed:local      # isi data demo
npm run dev:full           # build lalu jalankan di http://localhost:8788
```

| Skrip | Fungsi |
| --- | --- |
| `npm run build` | Build produksi ke `dist/` |
| `npm test` | Uji unit aturan klinis dan skor risiko |
| `npm run test:api` | Uji API terhadap server yang berjalan (bawaan `localhost:8788`) |
| `npm run db:seed:build` | Buat ulang `db/seed.sql` dari `src/data/patients.js` |
| `npm run db:migrate:remote` / `db:seed:remote` | Terapkan skema / data demo ke D1 di Cloudflare |
| `npm run deploy` | Build lalu unggah ke Cloudflare Pages |

<details>
<summary><b>Deploy ke akun Cloudflare sendiri</b></summary>

```bash
npm run cf:login                        # masuk ke akun Cloudflare (gratis)
npm run cf:init                         # buat proyek Pages "tuntastb"
npx wrangler d1 create tuntastb-db      # salin database_id ke wrangler.toml
npm run db:migrate:remote
npm run db:seed:remote
npm run deploy
```

</details>

## Struktur folder

```
src/
  data/           patients.js (data demo + kelompok risiko), aturan.js (dosis, jadwal, pendaftaran),
                  peristiwa.js (semua catatan, skor, syarat klinis; dipakai juga oleh API), api.js (klien API)
  staff/          dasbor petugas (Today, KabarLapangan, VideoReview, FollowUp, HasilPengobatan, Kohort, Daftar)
                  dan halaman Dokter
  screens/        layar aplikasi pasien, PMO, dan kader (dipakai di landing dan demo HP)
  pages/          Landing, MobileDemo (pasien · PMO · kader), Masuk
  components/     Blister, Icon, Logo, PhoneFrame, CountUp
  hooks/          useInView, useFitScale
  styles/         token warna + CSS per bagian
functions/api/    endpoint Pages Functions (pasien, peristiwa, verifikasi, tindak-lanjut, demo/reset)
server/           fungsi bersama untuk endpoint
migrations/       skema database D1
scripts/          generator data demo, uji aturan, uji API
docs/             PRD, proses bisnis, kebutuhan data, database, API, pengujian, tangkapan layar
```

## Batasan prototipe

- Pra-cek video adalah **simulasi**: nilai keyakinan sudah ada di data demo, belum ada model visi komputer.
- Halaman masuk, kode SMS, dan notifikasi HP hanya tampilan: belum ada autentikasi dan pembagian hak akses. Tiap peran
  memakai satu orang demo.
- Aplikasi HP berjalan di browser dalam bingkai HP, belum berupa aplikasi Android.
- Ini bukan perangkat medis dan tidak memberi diagnosis. Skor risiko adalah alat bantu prioritas, dan isi klinisnya
  belum ditinjau tenaga kesehatan.
- Data pasien, nomor telepon, dan nama puskesmas fiktif.

## Pembuat

**Azzikri AS** · mahasiswa Informatika

Dikerjakan dari riset masalah, desain antarmuka di Figma, hingga frontend, API, dan database.

Proyek lain di [github.com/azzikri-id](https://github.com/azzikri-id):

- [Nurtura](https://github.com/azzikri-id/nurtura): platform kader posyandu, orang tua, dan puskesmas untuk cegah stunting (UINIC 8.0)
- [Taxverse](https://github.com/azzikri-id/taxverse): sistem pajak kendaraan berbasis blockchain
- [Portfolio](https://github.com/azzikri-id/portfolio): portofolio 3D interaktif dengan Three.js

## Lisensi

[MIT](LICENSE)
