# Database demo

Dokumen ini untuk database demo. Sistem asli memakai database terpisah, dijelaskan di
[sistem-asli.md](sistem-asli.md#database).

TuntasTB memakai **Cloudflare D1** (SQLite terkelola). Skema ada di [`migrations/`](../migrations):
[`0001_skema.sql`](../migrations/0001_skema.sql) untuk tabel awal,
[`0002_pendaftaran.sql`](../migrations/0002_pendaftaran.sql) untuk kolom pendaftaran pasien, dan
[`0003_peristiwa.sql`](../migrations/0003_peristiwa.sql) untuk catatan dari aplikasi HP, dokter, cek dahak, dan hasil
akhir. Data demo ada di [`db/seed.sql`](../db/seed.sql).

## Diagram relasi (ERD)

Dua puluh satu tabel, digambar dalam beberapa bagian supaya terbaca. Semua bagian bertemu di tabel `pasien`.

### Pendaftaran, dosis, dan pemantauan

```mermaid
erDiagram
  puskesmas ||--o{ petugas : mempekerjakan
  puskesmas ||--o{ pasien : menangani
  pasien ||--o| pmo : "didampingi"
  pasien ||--o{ dosis_harian : "punya strip"
  pasien ||--o{ video_dosis : merekam
  video_dosis ||--o{ verifikasi : "diputuskan lewat"
  petugas ||--o{ verifikasi : memutuskan
  pasien ||--o{ faktor_risiko : "skornya dari"
  pasien ||--o{ jadwal : "dijadwalkan"
  pasien ||--o{ tindak_lanjut : "ditindaklanjuti"
  petugas ||--o{ tindak_lanjut : mencatat
  pasien ||--o{ aktivitas : "punya riwayat"

  puskesmas {
    TEXT id PK "mis. SKM"
    TEXT nama
    TEXT kabupaten
  }
  petugas {
    TEXT id PK "mis. PTG-01"
    TEXT puskesmas_id FK
    TEXT nama
    TEXT peran "petugas_tb | dokter | kader"
  }
  pasien {
    TEXT id PK "nomor register, mis. TB-SKM-0108"
    TEXT puskesmas_id FK
    TEXT nama
    INTEGER umur
    TEXT jenis_kelamin "L | P"
    TEXT desa
    TEXT rt
    TEXT telepon "disamarkan"
    TEXT tipe_tb "SO | RO"
    TEXT tanggal_mulai
    INTEGER berat_badan "kg, menentukan tablet KDT"
    TEXT hasil_tes "tcm | bta | klinis"
    INTEGER setuju_video "0 | 1"
    TEXT dibuat_pada
    TEXT sesi_demo "NULL = data dasar"
  }
  pmo {
    INTEGER id PK
    TEXT pasien_id FK "UNIQUE"
    TEXT nama
    TEXT hubungan
    TEXT telepon "disamarkan"
  }
  dosis_harian {
    TEXT pasien_id PK, FK
    TEXT tanggal PK
    TEXT status "terverifikasi | pmo | menunggu | terlewat | belum"
  }
  video_dosis {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT tanggal "UNIQUE bersama pasien_id"
    TEXT direkam_pada
    INTEGER durasi_detik
    REAL ai_wajah "0 sampai 1"
    REAL ai_tablet "0 sampai 1"
    REAL ai_menelan "0 sampai 1"
  }
  verifikasi {
    INTEGER id PK
    INTEGER video_id FK
    TEXT petugas_id FK
    TEXT keputusan "diterima | rekam_ulang"
    TEXT dibuat_pada
    TEXT sesi_demo "NULL = data dasar"
  }
  faktor_risiko {
    INTEGER id PK
    TEXT pasien_id FK
    INTEGER poin
    TEXT alasan
    INTEGER urutan
  }
  jadwal {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT jenis "ambil_obat | cek_dahak"
    TEXT tanggal
    INTEGER bulan_ke
  }
  tindak_lanjut {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT petugas_id FK
    TEXT jenis "telepon | hubungi_pmo | tunjuk_pmo | kunjungan_rumah | rujuk_dokter"
    TEXT catatan "maks. 500 karakter"
    TEXT dibuat_pada
    TEXT sesi_demo "NULL = data dasar"
  }
  aktivitas {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT hari
    TEXT teks
  }
```

### Laporan dari HP pasien dan kader

Semua tabel di bawah juga punya `dibuat_pada` dan `sesi_demo`.

```mermaid
erDiagram
  pasien ||--o{ laporan_dosis : "melapor minum obat"
  pasien ||--o{ laporan_keluhan : "melapor gejala"
  pasien ||--o{ pesan : "berkirim"
  pasien ||--o| pengingat : mengatur

  laporan_dosis {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT tanggal
    TEXT cara "video | pmo"
    TEXT alasan "wajib bila cara pmo"
    TEXT keputusan "diterima | rekam_ulang"
    TEXT diputuskan_pada
  }
  laporan_keluhan {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT gejala "larik JSON"
    TEXT sejak
    TEXT tingkat "normal | ringan | berat"
  }
  pesan {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT dari "pasien | petugas"
    TEXT teks "maks. 500 karakter"
  }
  pengingat {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT jam "mis. 07.00"
    INTEGER ke_pmo "0 | 1"
  }
```

```mermaid
erDiagram
  pasien ||--o{ kunjungan_rumah : dikunjungi
  petugas ||--o{ kunjungan_rumah : "kader mencatat"
  pasien ||--o{ kontak_serumah : "tinggal bersama"
  kontak_serumah ||--o{ skrining_kontak : diperiksa
  petugas ||--o{ skrining_kontak : "kader memeriksa"

  kunjungan_rumah {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT petugas_id FK
    INTEGER bertemu "0 | 1"
    INTEGER sisa_tablet
    INTEGER seharusnya_tablet
    TEXT alasan "larik JSON"
    TEXT tindakan "larik JSON"
    TEXT catatan
  }
  kontak_serumah {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT nama
    TEXT hubungan
    INTEGER umur
  }
  skrining_kontak {
    INTEGER id PK
    INTEGER kontak_id FK
    TEXT petugas_id FK
    TEXT gejala "larik JSON"
    TEXT hasil "rujuk | tpt | aman"
  }
```

### Keputusan dokter dan hasil pengobatan

```mermaid
erDiagram
  pasien ||--o{ keputusan_dokter : "mendapat arahan"
  petugas ||--o{ keputusan_dokter : "dokter memutuskan"
  pasien ||--o{ hasil_dahak : diperiksa
  pasien ||--o| hasil_akhir : "ditutup dengan"
  petugas ||--o{ hasil_akhir : menutup

  keputusan_dokter {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT petugas_id FK
    TEXT keputusan "lanjut | henti_sementara | periksa_lab | rujuk_rs"
    TEXT catatan
  }
  hasil_dahak {
    INTEGER id PK
    TEXT pasien_id FK
    INTEGER bulan_ke "2 | 5 | 6"
    TEXT hasil "negatif | positif"
  }
  hasil_akhir {
    INTEGER id PK
    TEXT pasien_id FK
    TEXT petugas_id FK
    TEXT hasil "sembuh | lengkap | gagal | putus | pindah | meninggal"
  }
```

## Tabel

| Tabel | Isi | Catatan |
| --- | --- | --- |
| `puskesmas` | Fasilitas kesehatan | Demo memakai satu puskesmas fiktif |
| `petugas` | Petugas TB, dokter, kader | `peran` dibatasi `CHECK` |
| `pasien` | Identitas, tanggal mulai pengobatan, berat badan, dasar diagnosis, persetujuan video | Hari ke-berapa dan fase (intensif 56 hari, lanjutan sampai 180) dihitung dari `tanggal_mulai`, tidak disimpan. Jumlah tablet KDT dihitung dari `berat_badan`. Kolom pendaftaran kosong untuk pasien demo lama |
| `pmo` | Pengawas menelan obat | `UNIQUE (pasien_id)`: paling banyak satu PMO aktif per pasien |
| `dosis_harian` | Status dosis per pasien per hari | Kunci gabungan `(pasien_id, tanggal)`. Inilah sumber "strip blister" 28 hari |
| `video_dosis` | Video minum obat dan hasil pra-cek | Tiga skor keyakinan 0–1; video ditandai jika `ai_tablet < 0.7` |
| `verifikasi` | Keputusan petugas atas video | "Mesin mengecek, manusia memutuskan": keputusan terakhir mengubah status dosis hari itu |
| `faktor_risiko` | Poin dan alasan awal penyusun skor | Skor = jumlah `poin` ditambah poin dari kejadian baru; kelompok: ≥ 70 perlu tindakan, 40–69 pantau, < 40 sesuai jalur |
| `jadwal` | Ambil obat berikutnya, cek dahak | Satu baris per jenis per pasien |
| `tindak_lanjut` | Tindakan petugas | `jenis` dibatasi `CHECK`, `catatan` maksimal 500 karakter |
| `aktivitas` | Riwayat kejadian awal | Ditampilkan di panel "Aktivitas terakhir" bersama kejadian baru |
| `laporan_dosis` | Dosis hari ini dari HP pasien atau PMO | Dosis lewat PMO wajib punya `alasan` (`CHECK`) |
| `laporan_keluhan` | Gejala yang dilaporkan pasien | `tingkat` dihitung server dari daftar gejala, bukan dikirim HP |
| `pesan` | Percakapan pasien dan petugas | 1–500 karakter |
| `pengingat` | Jam pengingat dan penerusan ke PMO | Pengaturan terakhir menggantikan yang lama |
| `kunjungan_rumah` | Laporan kunjungan kader | Selisih `sisa_tablet` dan `seharusnya_tablet` memperkirakan dosis yang terlewat |
| `kontak_serumah` | Orang yang tinggal serumah dengan pasien | Bisa ditambah kader saat berkunjung |
| `skrining_kontak` | Hasil pemeriksaan gejala tiap kontak | `rujuk` = perlu tes, `tpt` = prioritas terapi pencegahan |
| `keputusan_dokter` | Keputusan atas sebuah rujukan | Keputusan yang lebih baru dari keluhan menurunkan skor |
| `hasil_dahak` | Hasil cek dahak bulan ke-2, 5, dan akhir (6) | Yang terakhir dicatat berlaku untuk bulan itu |
| `hasil_akhir` | Penutupan pengobatan | Pasien keluar dari antrean, tetap ada di kohort |

## Keputusan desain

**Catatan hanya ditambah, keadaan dihitung.** Keluhan, kunjungan, keputusan dokter, dan lainnya disimpan sebagai
kejadian berurutan. Strip, skor, status rujukan, dan "sudah ditangani" diturunkan darinya oleh satu fungsi,
`turunkan()` di [`src/data/peristiwa.js`](../src/data/peristiwa.js), yang dipakai API dan frontend. Riwayat pasien
tetap utuh, dan skor bisa dijelaskan dari kejadian asalnya.

**Daftar pilihan disimpan sebagai JSON.** Gejala, alasan, dan tindakan adalah pilihan ganda yang selalu dibaca
sekaligus, jadi disimpan sebagai larik JSON dengan `CHECK (json_valid(…))`. Pada sistem sungguhan yang butuh laporan
per gejala, ini dipecah menjadi tabel sendiri.

**Tanggal sebagai teks ISO.** SQLite tidak punya tipe tanggal. Tanggal disimpan `YYYY-MM-DD` dan waktu
`YYYY-MM-DDTHH:MM:SSZ` (UTC), sehingga bisa dibandingkan dan diurutkan langsung sebagai teks.

**Nilai turunan tidak disimpan.** Hari pengobatan, fase, keterlambatan ambil obat, dan total skor dihitung saat
dibaca. Dengan begitu tidak ada dua sumber kebenaran yang bisa saling bertentangan.

**Batasan di database, bukan hanya di kode.** Nilai enum memakai `CHECK`, relasi memakai `REFERENCES` dengan
`ON DELETE CASCADE` untuk data milik pasien.

**Sesi demo untuk demo publik.** Demo terbuka untuk siapa saja, tetapi pengunjung tidak boleh saling menimpa
data. Kolom `sesi_demo` di `pasien`, `verifikasi`, `tindak_lanjut`, dan semua tabel dari
`0003_peristiwa.sql` berisi id acak dari browser pengunjung:

- Baris dengan `sesi_demo IS NULL` adalah data dasar yang dilihat semua orang.
- Saat membaca, API mengambil `sesi_demo IS NULL OR sesi_demo = ?`, jadi setiap pengunjung melihat data dasar
  ditambah perubahannya sendiri.
- "Atur ulang demo" cukup menghapus baris milik sesi itu. Data turunan pasien yang didaftarkan sesi itu ikut terhapus
  lewat `ON DELETE CASCADE`.
- Baris sesi dihapus otomatis setelah 7 hari. Satu sesi dibatasi 500 catatan dan 20 pasien baru, supaya database tidak bisa diisi tanpa batas.

Pada sistem sungguhan kolom ini dihapus dan diganti autentikasi petugas.

## Data demo

`db/seed.sql` dihasilkan dari [`src/data/patients.js`](../src/data/patients.js), modul yang sama yang dipakai
frontend sebagai data cadangan:

```bash
npm run db:seed:build   # tulis ulang db/seed.sql
npm run db:seed:local   # muat ke D1 lokal
```

Isi: 1 puskesmas, 3 petugas, 47 pasien (3 perlu tindakan, 7 pantau, 37 sesuai jalur), 1.214 catatan dosis
harian, 11 video menunggu verifikasi, 81 faktor risiko, 94 jadwal, 40 hasil cek dahak, 2 keluhan, 4 kontak serumah. Generator memakai bilangan acak dengan seed
tetap, sehingga hasilnya selalu sama. CI memeriksa bahwa `db/seed.sql` di repositori sesuai dengan generator.
