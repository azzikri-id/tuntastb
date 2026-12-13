# Database

TuntasTB memakai **Cloudflare D1** (SQLite terkelola). Skema ada di [`migrations/`](../migrations):
[`0001_skema.sql`](../migrations/0001_skema.sql) untuk tabel awal dan
[`0002_pendaftaran.sql`](../migrations/0002_pendaftaran.sql) untuk kolom pendaftaran pasien. Data demo ada di
[`db/seed.sql`](../db/seed.sql).

## Diagram relasi (ERD)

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
| `faktor_risiko` | Poin dan alasan penyusun skor | Skor = jumlah `poin`; kelompok: ≥ 70 perlu tindakan, 40–69 pantau, < 40 sesuai jalur |
| `jadwal` | Ambil obat berikutnya, cek dahak | Satu baris per jenis per pasien |
| `tindak_lanjut` | Tindakan petugas | `jenis` dibatasi `CHECK`, `catatan` maksimal 500 karakter |
| `aktivitas` | Riwayat kejadian | Ditampilkan di panel "Aktivitas terakhir" |

## Keputusan desain

**Tanggal sebagai teks ISO.** SQLite tidak punya tipe tanggal. Tanggal disimpan `YYYY-MM-DD` dan waktu
`YYYY-MM-DDTHH:MM:SSZ` (UTC), sehingga bisa dibandingkan dan diurutkan langsung sebagai teks.

**Nilai turunan tidak disimpan.** Hari pengobatan, fase, keterlambatan ambil obat, dan total skor dihitung saat
dibaca. Dengan begitu tidak ada dua sumber kebenaran yang bisa saling bertentangan.

**Batasan di database, bukan hanya di kode.** Nilai enum memakai `CHECK`, relasi memakai `REFERENCES` dengan
`ON DELETE CASCADE` untuk data milik pasien.

**Sesi demo untuk demo publik.** Demo terbuka untuk siapa saja, tetapi pengunjung tidak boleh saling menimpa
data. Kolom `sesi_demo` di `verifikasi`, `tindak_lanjut`, dan `pasien` berisi id acak dari browser pengunjung:

- Baris dengan `sesi_demo IS NULL` adalah data dasar yang dilihat semua orang.
- Saat membaca, API mengambil `sesi_demo IS NULL OR sesi_demo = ?`, jadi setiap pengunjung melihat data dasar
  ditambah perubahannya sendiri.
- "Atur ulang demo" cukup menghapus baris milik sesi itu. Untuk pasien yang didaftarkan sesi itu, baris anaknya
  (dosis, jadwal, faktor risiko, PMO, tindak lanjut, aktivitas) dihapus dulu baru pasiennya.
- Baris sesi dihapus otomatis setelah 7 hari. Satu sesi dibatasi 300 catatan tindak lanjut dan 20 pasien baru,
  supaya database tidak bisa diisi tanpa batas.

Pada sistem sungguhan kolom ini dihapus dan diganti autentikasi petugas.

## Data demo

`db/seed.sql` dihasilkan dari [`src/data/patients.js`](../src/data/patients.js), modul yang sama yang dipakai
frontend sebagai data cadangan:

```bash
npm run db:seed:build   # tulis ulang db/seed.sql
npm run db:seed:local   # muat ke D1 lokal
```

Isi: 1 puskesmas, 3 petugas, 47 pasien (3 perlu tindakan, 7 pantau, 37 sesuai jalur), 1.214 catatan dosis
harian, 11 video menunggu verifikasi, 81 faktor risiko, 94 jadwal. Generator memakai bilangan acak dengan seed
tetap, sehingga hasilnya selalu sama. CI memeriksa bahwa `db/seed.sql` di repositori sesuai dengan generator.
