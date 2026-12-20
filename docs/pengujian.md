# Rencana dan hasil pengujian

| Lapisan | Yang diuji | Cara | Status |
| --- | --- | --- | --- |
| 1. Uji unit | Aturan klinis, skor risiko, hitungan harian, pengingat | `npm test` | 26 dari 26 lulus |
| 2. Uji API | Demo: penyimpanan, validasi, pemisahan sesi | `npm run test:api` | 21 dari 21 lulus |
| | Sistem asli: akun, hak akses, video, hitungan harian | `npm run test:app` | 28 dari 28 lulus |
| 3. Uji kotak hitam | Alur lengkap antarperan di browser | Skenario di bagian 3 | 34 dari 34 sesuai |
| 4. Uji kegunaan | Mudah dipakai orang sungguhan atau tidak | SUS dan tugas terpandu | Belum dilakukan |
| 5. Uji pra-cek video | Ketepatan pemeriksaan otomatis | Dibandingkan dengan keputusan petugas | Menunggu model sungguhan |
| 6. Validasi skor risiko | Skor benar menandai pasien yang akan putus obat | Data kohort lama | Menunggu data puskesmas |

Lapisan 1 dan 2 berjalan otomatis di GitHub setiap kali ada perubahan kode. Lapisan 3 terakhir dijalankan 17
Desember 2026 di Chrome. Tata letaknya diperiksa di layar laptop, tablet 820 piksel, dan HP 360, 390, dan 412 piksel.
Aplikasi pasien, PMO, dan kader di sistem asli juga diperiksa di lebar 768, 900, 1366, dan 1920 piksel, HP yang dimiringkan,
dan huruf besar.

## 1. Uji unit

[`scripts/uji-aturan.mjs`](../scripts/uji-aturan.mjs) dan [`scripts/uji-harian.mjs`](../scripts/uji-harian.mjs) menguji nilai
batas tiap aturan, misalnya:

| Aturan | Nilai yang diuji | Harapan |
| --- | --- | --- |
| Kelompok risiko | 39, 40, 69, 70 | Sesuai jalur, pantau, pantau, perlu tindakan |
| Tablet KDT | 29, 30, 37, 38, 54, 55, 70, 71 kg | Dokter, 2, 2, 3, 3, 4, 4, 5 |
| Cek dahak | Hari 48, 49, 140, 170 | Terkunci, bulan 2, bulan 5, akhir |
| Hasil "sembuh" | Hari 179 dan 180, kombinasi hasil dahak | Hanya terbuka bila semua syarat terpenuhi |
| Skor | Keluhan berat + dahak positif | Berhenti di 100 |
| Skor | Aturan dijalankan berkali-kali | Poin tidak dihitung dua kali |
| Dosis terlewat beruntun | 1, 2, 3, 5, 7 hari | 10, 30, 40, 55, 70 poin |
| Ganti hari | 23.59 dan 00.00 WIB | Tanggal berganti menurut WIB, bukan jam server |
| Obat ditahan dokter | Hari di masa penahanan | Tidak dihitung terlewat |
| Pengingat | 06.50, 07.00, 07.20, 07.30, 09.00 | Tepat sekali ke pasien, dua jam kemudian juga ke PMO |
| Isi pemberitahuan | Semua teks pengingat | Tidak menyebut penyakit atau obat |

## 2. Uji API

[`scripts/uji-api.mjs`](../scripts/uji-api.mjs) memanggil server sungguhan dengan database sungguhan (lokal atau
daring). Selain jalur normal, yang diuji: input salah ditolak, perubahan satu pengunjung tidak terlihat oleh
pengunjung lain, dan atur ulang demo benar-benar mengembalikan keadaan awal.

```bash
npm run test:api                                    # server lokal
node scripts/uji-api.mjs https://tuntastb.pages.dev  # situs daring
```

[`scripts/uji-app.mjs`](../scripts/uji-app.mjs) menguji sistem asli dengan beberapa "orang" yang masing-masing punya akun
sendiri. Yang paling penting adalah yang harus **ditolak**:

- pasien membuka data pasien lain, kader membuka pasien di luar desanya, PMO membaca pesan pasien ke petugas;
- peran yang mencatat hal di luar bagiannya, atau pasien yang menyamar sebagai petugas;
- permintaan dari situs lain, kode masuk yang dipakai dua kali, dan salah sandi lebih dari 5 kali, termasuk yang dikirim bersamaan;
- video yang diputar lagi sesudah diputuskan, dan akses lama sesudah PMO diganti atau kode baru dibuat.

Uji ini mengubah isi database, jadi menolak berjalan di situs daring.

## 3. Uji kotak hitam

Penguji hanya melihat layar, tanpa melihat kode. Semua skenario bisa diulang di
[tuntastb.pages.dev](https://tuntastb.pages.dev); buka dua tab supaya perubahan antarperan terlihat.

### Pasien dan PMO

| ID | Langkah | Hasil yang diharapkan | Hasil |
| --- | --- | --- | --- |
| B-01 | Pengingat → *15 menit lagi* | Pengingat muncul lagi, dosis belum tercatat | Sesuai |
| B-02 | Pengingat → *Rekam sekarang* → rekam → *Kirim video* | Beranda menulis "Menunggu dicek petugas", jumlah video di dasbor bertambah satu | Sesuai |
| B-03 | Lapor keluhan "Mual" | Muncul saran, skor naik 10, tetap di kelompok yang sama | Sesuai |
| B-04 | Lapor keluhan "Kulit atau mata menguning" | Pasien diminta datang hari ini, skor melewati 70, surat rujukan terbit | Sesuai |
| B-05 | Nyalakan *Coba tanpa sinyal*, lalu lapor keluhan | Laporan menunggu di HP, dasbor belum berubah | Sesuai |
| B-06 | Matikan *Coba tanpa sinyal* | Laporan terkirim sendiri, dasbor memberi tahu | Sesuai |
| B-07 | Kirim pesan ke petugas, petugas membalas | Pesan tampil di kedua sisi tanpa memuat ulang | Sesuai |
| B-08 | PMO konfirmasi dosis tanpa memilih alasan | Tombol terkunci | Sesuai |
| B-09 | PMO konfirmasi dosis dengan alasan | Dosis tercatat dengan warna berbeda dari video | Sesuai |
| B-10 | Akun → *Huruf lebih besar* | Huruf di semua menu membesar, tidak ada yang keluar dari bingkai | Sesuai |

### Petugas dan dokter

| ID | Langkah | Hasil yang diharapkan | Hasil |
| --- | --- | --- | --- |
| B-11 | Verifikasi video → *Terima* | Dosis hari ini terverifikasi, lanjut ke video berikutnya | Sesuai |
| B-12 | Verifikasi video → *Minta rekam ulang* | Dosis kembali "belum", pasien mendapat kabar | Sesuai |
| B-13 | Catat tindak lanjut "Kunjungan rumah" dengan catatan | Pasien ditandai sudah ditangani, tugas muncul di HP kader | Sesuai |
| B-14 | Dokter memilih *Hentikan obat sementara* | Skor turun, arahan muncul di beranda pasien, lonceng menyala | Sesuai |
| B-15 | Daftarkan pasien tanpa persetujuan video dan tanpa PMO | Ditolak dengan pesan di kolomnya | Sesuai |
| B-16 | Daftarkan pasien dengan data lengkap | Pasien masuk antrean, jadwal dan skor awal terisi | Sesuai |
| B-17 | Tutup pengobatan pasien hari ke-180 tanpa dahak akhir | Pilihan "Sembuh" terkunci dan menjelaskan alasannya | Sesuai |
| B-18 | Catat dahak akhir negatif, lalu tutup sebagai "Sembuh" | Pasien pindah ke kelompok Selesai di antrean dan kohort | Sesuai |

### Kader dan umum

| ID | Langkah | Hasil yang diharapkan | Hasil |
| --- | --- | --- | --- |
| B-19 | Kirim laporan kunjungan dengan sisa tablet berlebih | Dasbor menampilkan laporan beserta selisih tablet | Sesuai |
| B-20 | Periksa kontak serumah, satu orang bergejala, tambah balita | Yang bergejala "perlu tes TBC", balita diprioritaskan untuk pencegahan | Sesuai |
| B-21 | Muat ulang halaman setelah mencatat sesuatu | Catatan tetap ada | Sesuai |
| B-22 | *Ulangi demo dari awal* | Semua kembali ke keadaan awal di semua tab | Sesuai |

### Sistem asli

Dijalankan di [`/app`](https://tuntastb.pages.dev/app) pada server lokal dengan akun sungguhan untuk tiap peran. Pergantian hari diandaikan
dengan memundurkan tanggal di database uji. A-01 sampai A-08 dan A-12 diulang di situs yang tayang pada 18 Desember 2026
dengan akun uji yang lalu dihapus, ditambah 40 kali masuk berturut-turut tanpa gagal.

| ID | Langkah | Hasil yang diharapkan | Hasil |
| --- | --- | --- | --- |
| A-01 | Petugas pertama membuka tautan aktivasi dan mengisi profil puskesmas | Masuk ke dasbor yang masih kosong, dengan ajakan mendaftarkan pasien | Sesuai |
| A-02 | Petugas mendaftarkan pasien | Kode QR untuk pasien dan PMO muncul sekali | Sesuai |
| A-03 | Pasien membuka tautan kode | Kode hilang dari alamat browser; tidak bisa lanjut sebelum menyetujui video | Sesuai |
| A-04 | Pasien memilih PIN 123456 | Ditolak, diminta yang tidak mudah ditebak | Sesuai |
| A-05 | Rekam 8 detik → tonton ulang → kirim; petugas memutar dan menerima | Video terputar di dasbor, beranda pasien menulis "Dosis hari ini beres" | Sesuai |
| A-06 | Matikan internet, lalu muat ulang aplikasi | Aplikasi tetap terbuka dengan data terakhir | Sesuai |
| A-07 | Kirim pesan tanpa internet, lalu sambungkan lagi | Pesan menunggu di HP, lalu terkirim sendiri | Sesuai |
| A-08 | Pasien melapor mata menguning | Diminta datang hari ini, skor melewati 70, surat rujukan muncul di halaman dokter | Sesuai |
| A-09 | Buka aplikasi di hari ke-57 | Layar "Fase intensif selesai" muncul sekali | Sesuai |
| A-10 | Hari ke-180: catat dua dahak negatif, tutup sebagai "Sembuh" | Pilihan itu terkunci sebelum kedua hasil ada; pasien melihat layar "Tuntas" | Sesuai |
| A-11 | Petugas membuka lagi pengobatan yang salah ditutup | Pasien kembali ke antrean, alasannya tercatat | Sesuai |
| A-12 | Pasien keluar, lalu masuk lagi dengan PIN | Data di HP terhapus saat keluar, lalu dimuat lagi | Sesuai |

Kameranya memakai kamera tiruan Chrome. Yang belum dicoba: kamera dan pemberitahuan di berbagai merek HP, terutama iPhone.

## 4. Uji kegunaan (rencana)

**Peserta:** 5 orang per peran (pasien atau mantan pasien, petugas TB, kader), tanpa pelatihan lebih dulu.

**Tugas terpandu:**

| Peran | Tugas | Target usulan |
| --- | --- | --- |
| Pasien | Catat bahwa Anda sudah minum obat hari ini | Selesai tanpa bantuan, di bawah 1 menit |
| Pasien | Mata Anda menguning. Beri tahu puskesmas | Selesai tanpa bantuan, dan tahu harus datang hari ini |
| Pasien | Ubah jam pengingat menjadi jam 6 pagi | Di bawah 1 menit |
| Petugas | Sebutkan tiga pasien yang harus dihubungi dulu dan alasannya | Di bawah 2 menit |
| Petugas | Selesaikan semua video yang menunggu | Rata-rata di bawah 20 detik per video |
| Kader | Laporkan kunjungan ke rumah Pak Rudi, sisa obat 12 tablet | Di bawah 3 menit |

**Yang dicatat:** berhasil atau tidak, waktu, salah tekan, dan ucapan peserta saat bingung.

**Kuesioner SUS**, diisi setelah tugas selesai, skala 1 (sangat tidak setuju) sampai 5 (sangat setuju):

1. Saya akan sering memakai aplikasi ini.
2. Aplikasi ini terlalu rumit.
3. Aplikasi ini mudah dipakai.
4. Saya butuh bantuan orang lain untuk memakainya.
5. Fitur-fiturnya menyatu dengan baik.
6. Banyak hal yang tidak konsisten.
7. Kebanyakan orang akan cepat bisa memakainya.
8. Aplikasi ini merepotkan.
9. Saya merasa yakin saat memakainya.
10. Saya harus belajar banyak hal dulu sebelum bisa memakainya.

Nilai = (jumlah dari [jawaban − 1] di nomor ganjil dan [5 − jawaban] di nomor genap) × 2,5. Targetnya 70 ke atas,
sedikit di atas rata-rata umum SUS (68).

## 5. Uji pra-cek video (rencana)

Pra-cek di demo adalah simulasi, dan di sistem asli HP hanya memeriksa cahaya, gerakan, dan durasi. Setelah ada model sungguhan, hasilnya dibandingkan dengan keputusan petugas yang tidak
melihat hasil pra-cek lebih dulu, supaya penilaiannya tidak terpengaruh.

| | Petugas: obat ditelan | Petugas: tidak ditelan atau tidak jelas |
| --- | --- | --- |
| **Mesin: baik** | Benar | **Lolos** (paling berbahaya) |
| **Mesin: meragukan** | Ditandai tanpa perlu (menambah kerja petugas) | Benar |

| Ukuran | Target usulan | Kenapa |
| --- | --- | --- |
| Video bermasalah yang berhasil ditandai | ≥ 95% | Dosis yang tidak ditelan tidak boleh lolos |
| Video baik yang ikut ditandai | ≤ 20% | Petugas tetap terbantu |
| Kesepakatan dua petugas (Cohen's kappa) | ≥ 0,8 | Pembandingnya harus bisa dipercaya dulu |

Hasilnya juga dibandingkan menurut warna kulit, pencahayaan, pemakaian kerudung, dan jenis HP, supaya model tidak
hanya bagus untuk sebagian pasien.

## 6. Validasi skor risiko (rencana)

1. Ambil data kohort lama yang hasil akhirnya sudah diketahui, tanpa identitas.
2. Hitung skor tiap pasien di setiap minggu pengobatan.
3. Lihat berapa persen pasien putus obat yang pernah berskor 70 ke atas sebelum berhenti, dan berapa hari sebelumnya.
4. Sesuaikan bobot dan ambang bersama petugas TB, sampai jumlah pasien merah masih sanggup ditangani setiap hari.

Sebelum langkah ini dilakukan, bobot skor adalah usulan dan tidak boleh dipakai untuk pasien sungguhan.
