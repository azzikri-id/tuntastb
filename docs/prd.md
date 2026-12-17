# PRD: TuntasTB

Dokumen kebutuhan produk (*Product Requirements Document*) untuk TuntasTB, pendamping pengobatan TBC bagi pasien
dan puskesmas.

| | |
| --- | --- |
| **Status** | v0.4: [demo terbuka](https://tuntastb.pages.dev) dan [sistem asli](https://tuntastb.pages.dev/app) tahap uji coba |
| **Pemilik** | Azzikri AS |
| **Konteks** | Tugas akhir mata kuliah Pengembangan Aplikasi Informatika Medis |
| **Terakhir diperbarui** | 17 Desember 2026 |
| **Dokumen terkait** | [README](../README.md) · [Sistem asli](sistem-asli.md) · [Proses bisnis](proses-bisnis.md) · [Kebutuhan data](kebutuhan-data.md) · [Database](database.md) · [API](api.md) · [Pengujian](pengujian.md) |

Semua nama pasien, petugas, dan puskesmas di dokumen ini dan di demo adalah fiktif.

---

## 1. Ringkasan

Pasien TBC harus minum obat setiap hari selama 6 bulan. Banyak yang berhenti di tengah jalan karena merasa sudah
sembuh, terkena efek samping, atau tidak ada yang mengawasi. TuntasTB membuat pengawasan minum obat tidak harus
tatap muka: pasien **merekam video singkat** saat minum obat, sistem **memeriksa video secara otomatis**, dan
petugas puskesmas mendapat **antrean pasien yang diurutkan berdasarkan risiko putus obat**, lengkap dengan
alasannya, sehingga bisa bertindak sebelum pasien benar-benar berhenti.

## 2. Latar belakang dan masalah

- **Bebannya besar.** Indonesia memiliki sekitar 1,09 juta kasus TBC baru pada 2023, terbanyak kedua di dunia
  (WHO Global Tuberculosis Report 2024).
- **Pengobatannya panjang.** Paduan standar TBC sensitif obat adalah 2 bulan fase intensif dan 4 bulan fase
  lanjutan, dengan obat setiap hari. Gejala biasanya membaik dalam beberapa minggu, sehingga motivasi turun
  jauh sebelum pengobatan selesai.
- **Putus obat berbahaya.** Pasien yang berhenti bisa kambuh dan berisiko menjadi TBC resistan obat, yang
  pengobatannya jauh lebih lama, mahal, dan berat. Pengurangan putus obat menjadi salah satu prioritas dalam
  tinjauan program TBC nasional bersama WHO (Januari 2026).
- **Pengawasan masih tatap muka.** Pasien diawasi Pengawas Menelan Obat (PMO), biasanya keluarga. Pengawasan
  melemah saat PMO tidak ada atau kewalahan, dan petugas puskesmas biasanya baru tahu ada masalah ketika
  pasien tidak datang mengambil obat.

### Kenapa solusi yang ada belum cukup

| Pendekatan | Kekurangan |
| --- | --- |
| Aplikasi edukasi dan pengingat (mis. SOBAT TB) | Pengingat saja tidak terbukti meningkatkan kepatuhan secara bermakna dalam studi di Indonesia |
| Pengawasan tatap muka (DOT) | Membebani pasien dan PMO setiap hari; tidak ada data kepatuhan yang bisa dipantau petugas secara langsung |
| Pengawasan video (VOT) tanpa alat bantu | Terbukti lebih efektif (70% vs 31% pasien mencapai ≥ 80% dosis teramati; Story dkk., *The Lancet*, 2019), tetapi menonton semua video setiap hari memakan waktu petugas |

**Peluang TuntasTB:** menggabungkan pengawasan video dengan pra-cek otomatis (supaya petugas fokus pada video
yang meragukan) dan sistem peringatan dini (supaya petugas fokus pada pasien yang mulai tertinggal).

## 3. Tujuan

| Tujuan | Ukuran keberhasilan (target usulan, perlu divalidasi) |
| --- | --- |
| Pasien minum obat sampai tuntas | Proporsi pasien dengan ≥ 80% dosis teramati; angka putus obat per kohort |
| Petugas tahu lebih awal siapa yang berisiko | Waktu dari dosis terlewat ke tindak lanjut pertama; % pasien merah yang ditindaklanjuti di hari yang sama |
| Beban verifikasi tetap ringan | Waktu rata-rata verifikasi per video; % video diputuskan dalam 24 jam |
| Pra-cek otomatis bisa dipercaya | Kesesuaian hasil pra-cek dengan keputusan petugas |
| Mudah dipakai pasien awam | Skor System Usability Scale (SUS) ≥ 70 pada uji pengguna |

### Bukan tujuan (saat ini)

- Mendiagnosis TBC atau menggantikan keputusan klinis dokter.
- Mengganti sistem pencatatan nasional (SITB). TuntasTB melengkapi, bukan menggantikan.
- Pengobatan TBC resistan obat (paduan dan alurnya berbeda), meski kolom `tipe_tb` sudah disiapkan.

## 4. Pengguna

| Peran | Siapa | Kebutuhan utama | Perangkat |
| --- | --- | --- | --- |
| **Pasien** (persona: Bu Sari, 38 tahun, HP Android, sinyal tidak stabil) | Penderita TBC yang sedang berobat | Tahu harus apa hari ini, tidak perlu ke puskesmas setiap hari, merasa ditemani | Aplikasi HP |
| **PMO** (persona: Mas Dimas, anak Bu Sari) | Keluarga atau pendamping | Mengonfirmasi dosis saat pasien tidak bisa merekam | Aplikasi HP |
| **Petugas TB puskesmas** (persona: Ns. Rina) | Perawat pemegang program TB | Dalam 10 menit setiap pagi tahu siapa yang harus dihubungi dan video mana yang harus diputuskan | Dasbor web |
| **Dokter** (dr. Hana) | Dokter puskesmas | Menerima rujukan efek samping atau kasus sulit | Dasbor web |
| **Kader** (Pak Udin) | Kader kesehatan desa | Tugas kunjungan rumah untuk pasien berisiko tinggi, pemeriksaan kontak serumah | Aplikasi HP |

## 5. Use case

```mermaid
flowchart LR
  P([Pasien])
  M([PMO])

  subgraph S[Sistem TuntasTB]
    direction TB
    U1(Lihat tugas hari ini dan strip dosis)
    U2(Rekam video minum obat)
    U3(Lapor efek samping)
    U13(Kirim pesan ke petugas)
    U14(Atur pengingat)
    U4(Konfirmasi dosis sebagai PMO)
    U6(Verifikasi video)
    U5(Lihat antrean berdasarkan risiko)
    U7(Catat tindak lanjut)
    U8(Pantau kohort)
    U15(Catat hasil dahak)
    U16(Tutup pengobatan)
    U9(Putuskan rujukan)
    U11(Daftarkan pasien dan PMO)
    U10(Kunjungan rumah)
    U12(Periksa kontak serumah)
  end

  T([Petugas TB])
  D([Dokter])
  K([Kader])

  P --- U1
  P --- U2
  P --- U3
  P --- U13
  P --- U14
  M --- U4
  U5 --- T
  U6 --- T
  U7 --- T
  U8 --- T
  U11 --- T
  U15 --- T
  U16 --- T
  U9 --- D
  U10 --- K
  U12 --- K
```

Dua proses berjalan otomatis di belakang layar:

- **Pra-cek otomatis** dipicu setiap kali video masuk (*Rekam video*), dan hasilnya ditampilkan saat *Verifikasi video*.
- **Hitung skor risiko** berjalan setiap kali ada keluhan, hasil dahak, hasil kunjungan, atau keputusan dokter, dan
  menentukan urutan *Lihat antrean berdasarkan risiko*. *Catat tindak lanjut* bisa berlanjut menjadi *Putuskan
  rujukan* (dokter) atau *Kunjungan rumah* (kader).

## 6. Alur kerja

Ringkasannya di bawah. Diagram per peran (termasuk keluhan, kunjungan rumah, dan penutupan pengobatan) ada di
[proses-bisnis.md](proses-bisnis.md).

### Alur harian

```mermaid
flowchart TD
  A[Pengingat pagi di HP pasien] --> B{Pasien merekam video?}
  B -- Ya --> C[Video 15 detik direkam<br/>disimpan di HP bila tanpa sinyal]
  C --> D[Terkirim saat ada sinyal]
  D --> E[Pra-cek otomatis:<br/>wajah, tablet, gerakan menelan]
  E --> F[Antrean verifikasi petugas<br/>video meragukan ditandai]
  F --> G{Keputusan petugas}
  G -- Diterima --> H[Dosis terverifikasi]
  G -- Rekam ulang --> A
  B -- Tidak, PMO mengawasi --> I[PMO mengonfirmasi dosis]
  I --> J[Dosis dikonfirmasi PMO]
  B -- Tidak ada kabar --> K[Dosis terlewat]
  H & J & K --> L[Skor risiko dihitung ulang]
  L --> M{Kelompok}
  M -- Perlu tindakan --> N[Muncul di atas antrean petugas]
  M -- Pantau --> O[Dipantau, pesan otomatis]
  M -- Sesuai jalur --> P[Tidak perlu tindakan]
  N --> Q[Tindak lanjut: telepon, hubungi PMO,<br/>kunjungan rumah, rujuk dokter]
```

### Siklus pengobatan

Hari 1 mulai obat → hari 56 cek dahak dan masuk fase lanjutan → bulan ke-5 cek dahak → hari 180 cek dahak akhir
dan pengobatan tuntas. Peralihan fase dan jadwal ambil obat menjadi faktor risiko tersendiri karena sering
menjadi titik pasien berhenti.

## 7. Kebutuhan fungsional

Prioritas: **Wajib** untuk versi pertama yang dipakai, **Sebaiknya** setelahnya, **Nanti** untuk tahap lanjut.
Status menunjukkan keadaan saat ini. *Demo* adalah situs terbuka dengan data contoh, *sistem asli* adalah `/app` yang
memakai akun (bedanya dijelaskan di [sistem-asli.md](sistem-asli.md)). "Ada" berarti berjalan di keduanya.

### Aplikasi pasien

| ID | Kebutuhan | Prioritas | Status |
| --- | --- | --- | --- |
| P-01 | Beranda menampilkan hari ke-berapa, fase, strip 7 hari, dan satu tugas utama hari ini | Wajib | Ada |
| P-02 | Merekam video minum obat dengan panduan bingkai wajah | Wajib | Sistem asli: kamera HP. Demo: simulasi |
| P-03 | Video dan laporan tersimpan di HP saat tanpa sinyal dan terkirim otomatis | Wajib | Ada. Sistem asli: otomatis. Demo: lewat tombol "Coba tanpa sinyal" |
| P-04 | Pengingat minum obat sesuai jadwal, jamnya bisa diubah, bisa diteruskan ke PMO | Wajib | Sistem asli: pemberitahuan HP. Demo: contoh tampilan |
| P-05 | Jadwal ambil obat dan cek dahak berikutnya | Wajib | Ada, beserta jadwal sampai hari ke-180 dan permintaan ganti hari |
| P-06 | Perayaan pencapaian fase (hari 56, hari 180) dan berbagi kabar ke keluarga | Sebaiknya | Ada |
| P-07 | Lapor efek samping dengan pemilahan tingkat bahaya; gejala berat langsung diarahkan ke puskesmas | Wajib | Ada, tersimpan dan langsung menaikkan skor |
| P-08 | Riwayat dosis 180 hari | Sebaiknya | Ada (lembar 28 hari dan linimasa 180 hari) |
| P-09 | Tanya nakes (pesan dua arah dengan petugas) | Sebaiknya | Ada |
| P-10 | Masuk dengan nomor HP, lalu menyetujui perekaman video | Wajib | Sistem asli: kode sekali pakai dari petugas, lalu PIN. Demo: simulasi kode SMS |
| P-11 | Kabar: arahan dokter, balasan petugas, dan permintaan rekam ulang dalam satu tempat | Sebaiknya | Ada |
| P-12 | Panduan singkat: cara minum obat, lupa minum, mencegah penularan | Sebaiknya | Ada |
| P-13 | Ukuran huruf bisa diperbesar | Sebaiknya | Ada |

### PMO

| ID | Kebutuhan | Prioritas | Status |
| --- | --- | --- | --- |
| M-01 | Mengonfirmasi dosis saat pasien tidak bisa merekam video, beserta alasannya | Wajib | Ada, tersimpan dan terlihat di dasbor |
| M-02 | Menerima pemberitahuan bila pasien belum minum obat, melapor gejala, atau mendapat arahan dokter | Sebaiknya | Ada di halaman Kabar. Sistem asli: juga lewat pemberitahuan HP |
| M-03 | Melihat riwayat dosis dan panduan tanda bahaya | Sebaiknya | Ada |

### Dasbor petugas

| ID | Kebutuhan | Prioritas | Status |
| --- | --- | --- | --- |
| T-01 | Ringkasan pagi dalam satu kalimat: berapa pasien perlu dihubungi, berapa video menunggu | Wajib | Ada |
| T-02 | Antrean pasien diurutkan skor risiko, dengan alasan skor yang bisa dibaca | Wajib | Ada |
| T-03 | Detail pasien: strip 28 hari, kepatuhan, dosis terlewat, jadwal, PMO, aktivitas terakhir | Wajib | Ada |
| T-04 | Verifikasi video berurutan dengan hasil pra-cek; terima, minta rekam ulang, atau lewati | Wajib | Ada. Sistem asli: memutar video dari HP, pra-cek cahaya, gerakan, dan durasi. Demo: simulasi |
| T-05 | Catat tindak lanjut: telepon, hubungi/tunjuk PMO, kunjungan rumah, rujuk dokter, dengan catatan | Wajib | Ada, tersimpan di database |
| T-06 | Kohort: strip 28 hari semua pasien, saring per kelompok dan fase, urutkan | Sebaiknya | Ada |
| T-07 | Pencarian pasien dan perintah cepat dari papan ketik | Sebaiknya | Ada |
| T-08 | Pendaftaran pasien baru dan penunjukan PMO; jumlah tablet KDT, jadwal, dan skor awal dihitung otomatis | Wajib | Ada, tersimpan di database |
| T-09 | Login dan hak akses per peran | Wajib | Ada di sistem asli, diperiksa server untuk setiap permintaan |
| T-11 | Kabar masuk: keluhan, pesan, dan laporan kader yang belum ditanggapi, keluhan berat paling atas | Wajib | Ada, diperbarui tanpa memuat ulang halaman |
| T-12 | Catat hasil cek dahak bulan ke-2, ke-5, dan akhir | Wajib | Ada, hanya terbuka mendekati jadwalnya |
| T-13 | Tutup pengobatan dengan enam kategori hasil akhir, syaratnya diperiksa sistem | Wajib | Ada |
| T-14 | Kelola tim: undang dokter dan kader, buat kode baru, cabut akses | Wajib | Ada di sistem asli |
| T-15 | Catat pengambilan obat, jadwal berikutnya maju sendiri | Wajib | Ada di sistem asli |
| T-10 | Sinkronisasi ke SITB / SATUSEHAT (HL7 FHIR) | Nanti | Belum |

### Kader dan dokter

| ID | Kebutuhan | Prioritas | Status |
| --- | --- | --- | --- |
| K-01 | Daftar tugas kunjungan rumah dari tindak lanjut petugas, dengan hitung sisa tablet | Sebaiknya | Ada, laporannya masuk ke dasbor |
| K-02 | Pemeriksaan kontak serumah: data anggota keluarga, skrining gejala | Sebaiknya | Ada, tersimpan; balita diprioritaskan untuk terapi pencegahan |
| K-03 | Riwayat laporan yang sudah dikirim | Sebaiknya | Ada |
| D-01 | Antrean rujukan efek samping, dahak positif, dan kasus yang dirujuk petugas, berbentuk surat rujukan | Wajib | Ada |
| D-02 | Keputusan dokter: lanjutkan, hentikan sementara, periksa lab, atau rujuk RS; langsung sampai ke HP pasien | Wajib | Ada |

## 8. Model skor risiko putus obat

Skor adalah **sistem pendukung keputusan berbasis aturan**: jumlah poin dari faktor yang bisa dijelaskan, bukan
model kotak hitam. Setiap pasien selalu menampilkan faktor penyusun skornya.

| Kelompok | Skor | Tindakan yang disarankan |
| --- | --- | --- |
| **Perlu tindakan** | 70 ke atas | Petugas menghubungi hari ini; bila tidak terjangkau, kunjungan rumah oleh kader |
| **Pantau** | 40–69 | Pesan otomatis ke pasien dan PMO, dipantau beberapa hari |
| **Sesuai jalur** | di bawah 40 | Tidak perlu tindakan |

Contoh faktor dan bobotnya di data demo:

| Faktor | Contoh poin |
| --- | --- |
| Dosis terlewat (berturut-turut atau dalam 10–28 hari terakhir) | 10–40 |
| Terlambat mengambil obat | 20–25 |
| Efek samping (mual, ruam, nyeri sendi) | 10–28 |
| Kepatuhan 14 hari terakhir menurun | 35 |
| Tidak bisa dihubungi / nomor tidak aktif | 18–20 |
| Belum punya PMO | 15 |
| Menjelang peralihan fase, dua minggu pertama pengobatan | 6–20 |
| Faktor dasar (usia, jarak ke puskesmas) | 1–11 |

### Skor dihitung ulang dari kejadian

Faktor di atas adalah keadaan awal pasien demo (tabel `faktor_risiko`). Setiap kejadian baru menambah atau
mengurangi poin saat itu juga:

| Kejadian | Poin | Setelah dokter memutuskan |
| --- | --- | --- |
| Keluhan ringan | 5 + 5 per gejala, paling banyak 20 | tetap |
| Keluhan berat (kulit menguning, ruam melepuh, penglihatan kabur, muntah terus) | 70 | 28 |
| Air kencing merah atau oranye | 0, karena itu efek wajar rifampisin | – |
| Dahak bulan ke-2 masih positif | 40 | 25 |
| Dahak bulan ke-5 atau akhir positif | 70 | 25 |
| Kader berkunjung, pasien tidak di rumah | 15 | – |

Skor paling tinggi 100. Skor selalu dihitung dari data dasar ditambah semua kejadian, jadi satu kejadian tidak
mungkin terhitung dua kali. Di demo, tanggalnya dikunci sehingga dosis yang terlewat tidak menambah poin sendiri. Di sistem
asli, dosis terlewat dan jadwal ambil obat dihitung ulang setiap hari; poinnya ada di
[sistem-asli.md](sistem-asli.md#hitungan-harian).

Pasien yang baru
didaftarkan langsung mendapat faktor awal: dua minggu pertama pengobatan (10), belum punya PMO (15), dan tanpa
persetujuan video (10). Aturan ini ada di `src/data/aturan.js` dan dipakai bersama oleh formulir dan API, begitu
juga jumlah tablet KDT per berat badan:

| Berat badan | Tablet KDT 4 obat per hari |
| --- | --- |
| 30–37 kg | 2 |
| 38–54 kg | 3 |
| 55–70 kg | 4 |
| di atas 70 kg | 5 |
| di bawah 30 kg | dosis khusus dari dokter |

Semua bobot adalah usulan dan perlu dikalibrasi bersama tenaga kesehatan dan data kohort nyata. Caranya ada di
[pengujian.md](pengujian.md#6-validasi-skor-risiko-rencana).

### Pra-cek video otomatis

Tiga pemeriksaan dengan nilai keyakinan 0–1: wajah cocok dengan foto terdaftar, tablet terlihat di tangan,
gerakan menelan terdeteksi. Video ditandai "meragukan" bila keyakinan tablet di bawah 0,7. **Mesin hanya memberi
tanda; keputusan menerima dosis selalu di tangan petugas.** Di demo, nilai keyakinan disimulasikan. Di sistem asli belum ada
model: HP hanya memeriksa cahaya, gerakan, dan durasi.

## 9. Kebutuhan non-fungsional

| Aspek | Kebutuhan |
| --- | --- |
| **Keterbacaan** | Huruf besar dan mudah dibaca (Atkinson Hyperlegible), satu tugas utama per layar di aplikasi pasien, bahasa sehari-hari |
| **Aksesibilitas** | Navigasi penuh dengan papan ketik di dasbor, kontras warna cukup, animasi mati untuk pengguna yang memilih "kurangi gerakan" |
| **Koneksi lemah** | Video tetap tersimpan tanpa sinyal dan terkirim belakangan |
| **Privasi** | Persetujuan pasien sebelum merekam, video dihapus setelah diverifikasi, akses data sesuai peran, sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi |
| **Keamanan** | Validasi input di server, query berparameter, header keamanan, sandi dan PIN teracak, pembatas percobaan, izin per peran, jejak akses |
| **Biaya** | Berjalan di paket gratis Cloudflare (Pages, Functions, D1, KV) tanpa server yang "tidur" |
| **Kinerja** | Dasbor siap dipakai dalam beberapa detik di koneksi puskesmas; semua data satu puskesmas dimuat dalam satu permintaan |

## 10. Kebutuhan data dan informasi

Ringkasannya di bawah; tabel lengkap per peran ada di [kebutuhan-data.md](kebutuhan-data.md).

**Data yang dikumpulkan:** identitas pasien, berat badan, dasar diagnosis, persetujuan video, dan tanggal mulai
pengobatan, tipe TBC, data PMO, status dosis harian,
video dan hasil pra-cek, keputusan verifikasi, keluhan, keputusan dokter, hasil cek dahak, hasil kunjungan rumah,
kontak serumah, pesan, jadwal, tindak lanjut petugas, dan hasil akhir pengobatan. Skema lengkap dan diagram relasinya ada di [database.md](database.md).

**Informasi yang dihasilkan:** persentase kepatuhan per pasien dan per kohort, daftar pasien berisiko, strip dosis
28 hari, antrean video, surat rujukan untuk dokter, daftar tugas kader, riwayat tindak lanjut, jadwal yang akan
datang, dan hasil akhir.

## 11. Ruang lingkup

| | Demo | Sistem asli | Belum dibuat |
| --- | --- | --- | --- |
| **Akun** | Tanpa akun, bebas ganti peran | Akun dan hak akses lima peran | Kode lewat SMS, banyak puskesmas |
| **Aplikasi HP** | 24 layar di bingkai HP | Layar penuh, bisa dipasang, jalan tanpa sinyal | Aplikasi di Play Store |
| **Video** | Simulasi | Direkam kamera, ditonton petugas, dihapus | Model AI yang menilai obat ditelan |
| **Pengingat** | Contoh tampilan | Pemberitahuan HP terjadwal | – |
| **Tanggal dan skor** | Dikunci ke 14 Desember 2026 | Tanggal sungguhan, dihitung tiap hari | Bobot yang sudah divalidasi |
| **Dasbor dan dokter** | Antrean, verifikasi, kohort, pendaftaran, rujukan | Sama, ditambah tim dan ambil obat | Laporan program (TB.03), SITB, SATUSEHAT |

Kelima peran saling terhubung. Keluhan yang dikirim dari HP pasien langsung mengubah antrean petugas dan masuk ke
meja dokter; keputusan dokter kembali ke HP pasien dan PMO.

## 12. Rencana pengembangan

1. **Validasi:** wawancara petugas TB, uji kegunaan (SUS ≥ 70, tugas pagi < 10 menit), dan kalibrasi bobot skor.
   Rencananya ada di [pengujian.md](pengujian.md).
2. **Versi pakai pertama (selesai, Desember 2026):** login dan hak akses per peran, pemberitahuan HP, perekaman kamera, faktor
   risiko dari dosis harian. Berikutnya dicoba oleh teman dan keluarga dengan data karangan.
3. **Lapangan:** uji coba di satu puskesmas dengan pengawasan tatap muka tetap berjalan sebagai pembanding, setelah
   [syaratnya](sistem-asli.md#sebelum-dipakai-pasien-sungguhan) terpenuhi.
4. **Integrasi:** model pra-cek video sungguhan, sinkronisasi ke SITB dan SATUSEHAT.

## 13. Risiko dan mitigasi

| Risiko | Mitigasi |
| --- | --- |
| Pasien tidak punya HP pintar | Mode PMO: keluarga mengonfirmasi atau merekam; kader merekam saat kunjungan |
| Video adalah data sensitif | Persetujuan eksplisit, penghapusan setelah verifikasi, akses berbasis peran |
| Pra-cek otomatis salah | Hanya memberi tanda; keputusan akhir oleh petugas; kesesuaian dipantau sebagai metrik |
| Skor risiko tidak tepat sasaran | Aturan transparan dengan alasan yang terlihat, bobot dikalibrasi dengan data nyata |
| Sinyal lemah di daerah | Perekaman luring dan pengiriman belakangan |
| Petugas kewalahan | Antrean diurutkan risiko, pasien "sesuai jalur" disembunyikan secara bawaan, pintasan papan ketik |

## 14. Pertanyaan terbuka

- Berapa bobot faktor risiko yang tepat, dan apakah ambang 70/40 sesuai beban kerja puskesmas?
- Apakah pengawasan video dapat diterima sebagai pengganti DOT dalam pedoman program TBC nasional?
- Berapa lama video perlu disimpan untuk keperluan audit sebelum dihapus?

## Sumber

- [WHO Global Tuberculosis Report](https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports)
- [WHO Indonesia: tinjauan program TBC nasional (Januari 2026)](https://www.who.int/indonesia/news/detail/08-01-2026-indonesia-charts-next-phase-of-tb-response-through-national-programme-review)
- [Story dkk., *The Lancet* 2019: video observed therapy vs DOT](https://www.pubmed.gov/31466942/)
- [NIHR: ringkasan uji pengawasan video](https://evidence.nihr.ac.uk/alert/smartphones-instead-of-direct-supervision-can-improve-adherence-rates-for-tb-treatment)
- [MyTBCompanion, *PLoS One* 2025](https://eprints.whiterose.ac.uk/id/eprint/223515/1/journal.pone.0320394.pdf)
- [Studi aplikasi pengawasan minum obat di Indonesia](https://ejournal.ummuba.ac.id/index.php/J-INFORMED/article/download/4809/2295)
- [Kajian aplikasi SOBAT TB](https://core.ac.uk/download/525050889.pdf)
- [Studi aplikasi TBC, Jurnal Analis Kesehatan](https://ejurnal.poltekkes-tjk.ac.id/index.php/JANALISKES/article/view/4794/2251)
- [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022)
