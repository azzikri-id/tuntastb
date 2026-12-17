# Rencana dan hasil pengujian

| Lapisan | Yang diuji | Cara | Status |
| --- | --- | --- | --- |
| 1. Uji unit | Aturan klinis dan skor risiko | `npm test` | 14 dari 14 lulus |
| 2. Uji API | Penyimpanan, validasi, pemisahan sesi | `npm run test:api` | 21 dari 21 lulus |
| 3. Uji kotak hitam | Alur lengkap antarperan di browser | Skenario di bagian 3 | 22 dari 22 sesuai |
| 4. Uji kegunaan | Mudah dipakai orang sungguhan atau tidak | SUS dan tugas terpandu | Belum dilakukan |
| 5. Uji pra-cek video | Ketepatan pemeriksaan otomatis | Dibandingkan dengan keputusan petugas | Menunggu model sungguhan |
| 6. Validasi skor risiko | Skor benar menandai pasien yang akan putus obat | Data kohort lama | Menunggu data puskesmas |

Lapisan 1 dan 2 berjalan otomatis di GitHub setiap kali ada perubahan kode. Lapisan 3 terakhir dijalankan 17
Desember 2026 di Chrome, layar 1440 × 900. Tata letaknya juga diperiksa di layar HP 390 × 844.

## 1. Uji unit

[`scripts/uji-aturan.mjs`](../scripts/uji-aturan.mjs) menguji nilai batas tiap aturan, misalnya:

| Aturan | Nilai yang diuji | Harapan |
| --- | --- | --- |
| Kelompok risiko | 39, 40, 69, 70 | Sesuai jalur, pantau, pantau, perlu tindakan |
| Tablet KDT | 29, 30, 37, 38, 54, 55, 70, 71 kg | Dokter, 2, 2, 3, 3, 4, 4, 5 |
| Cek dahak | Hari 48, 49, 140, 170 | Terkunci, bulan 2, bulan 5, akhir |
| Hasil "sembuh" | Hari 179 dan 180, kombinasi hasil dahak | Hanya terbuka bila semua syarat terpenuhi |
| Skor | Keluhan berat + dahak positif | Berhenti di 100 |
| Skor | Aturan dijalankan berkali-kali | Poin tidak dihitung dua kali |

## 2. Uji API

[`scripts/uji-api.mjs`](../scripts/uji-api.mjs) memanggil server sungguhan dengan database sungguhan (lokal atau
daring). Selain jalur normal, yang diuji: input salah ditolak, perubahan satu pengunjung tidak terlihat oleh
pengunjung lain, dan atur ulang demo benar-benar mengembalikan keadaan awal.

```bash
npm run test:api                                    # server lokal
node scripts/uji-api.mjs https://tuntastb.pages.dev  # situs daring
```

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

Pra-cek saat ini simulasi. Setelah ada model sungguhan, hasilnya dibandingkan dengan keputusan petugas yang tidak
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
