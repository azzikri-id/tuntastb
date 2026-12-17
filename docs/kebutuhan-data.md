# Kebutuhan data dan informasi

Data apa yang dikumpulkan TuntasTB, dari siapa, kapan, dan keputusan apa yang dibantu olehnya. Struktur tabelnya ada
di [database.md](database.md).

## 1. Informasi yang dibutuhkan tiap peran

Dimulai dari pertanyaan sehari-hari, baru ditarik ke data yang diperlukan.

| Peran | Pertanyaan | Informasi yang ditampilkan | Data yang diperlukan |
| --- | --- | --- | --- |
| Pasien | Hari ini saya harus apa? | Satu tugas utama, strip 7 hari, jadwal terdekat | Tanggal mulai, status dosis, berat badan, jadwal |
| Pasien | Gejala ini berbahaya? | Saran per gejala, atau arahan datang hari ini | Daftar gejala dan tingkat bahayanya |
| PMO | Sudah minum obat belum? | Status dosis hari ini, kabar terbaru | Status dosis, keluhan, arahan dokter |
| Petugas TB | Siapa yang harus dihubungi dulu? | Antrean menurut skor beserta alasannya | Dosis, jadwal, keluhan, dahak, hasil kunjungan |
| Petugas TB | Video mana yang perlu dilihat teliti? | Antrean video dengan tanda dari pra-cek | Nilai pra-cek wajah, tablet, gerakan menelan |
| Petugas TB | Bagaimana keadaan semua pasien? | Dinding strip 28 hari, rata-rata kepatuhan | Dosis harian semua pasien |
| Dokter | Apa yang harus diputuskan untuk pasien ini? | Surat rujukan satu halaman | Keluhan, dosis obat, kepatuhan, hasil dahak, catatan petugas |
| Kader | Rumah siapa yang dikunjungi, dan kenapa? | Daftar tugas dengan alasan kunjungan | Tindak lanjut petugas, alamat, jadwal ambil obat |
| Petugas TB | Siapa yang sudah selesai, dan bagaimana hasilnya? | Kelompok "Selesai" di antrean dan kohort | Hasil akhir pengobatan |

## 2. Data yang dikumpulkan

| Kelompok | Isi | Diisi oleh | Kapan | Tabel |
| --- | --- | --- | --- | --- |
| Identitas pasien | Nama, umur, jenis kelamin, desa, RT, nomor HP | Petugas | Pendaftaran | `pasien` |
| Data klinis awal | Berat badan, dasar diagnosis, tipe TBC, tanggal mulai | Petugas | Pendaftaran | `pasien` |
| Persetujuan | Setuju atau tidak direkam video | Pasien | Pendaftaran | `pasien` |
| Pendamping | Nama PMO, hubungan, nomor HP | Petugas | Pendaftaran | `pmo` |
| Dosis | Status per hari, cara (video atau PMO), alasan tanpa video | Pasien, PMO | Setiap hari | `dosis_harian`, `laporan_dosis` |
| Video | Waktu rekam, durasi, tiga nilai pra-cek | Sistem | Setiap video | `video_dosis` |
| Verifikasi | Diterima atau rekam ulang, oleh siapa, kapan | Petugas | Setiap video | `verifikasi` |
| Keluhan | Gejala, sejak kapan, tingkat bahaya | Pasien | Bila ada | `laporan_keluhan` |
| Keputusan dokter | Salah satu dari empat keputusan, pesan tambahan | Dokter | Bila dirujuk | `keputusan_dokter` |
| Cek dahak | Bulan ke-2, 5, akhir: negatif atau positif | Petugas | Tiga kali | `hasil_dahak` |
| Kunjungan rumah | Bertemu atau tidak, sisa tablet, alasan, tindakan | Kader | Sesuai tugas | `kunjungan_rumah` |
| Kontak serumah | Nama, hubungan, umur, empat gejala TBC | Kader | Awal pengobatan dan sesuai tugas | `kontak_serumah`, `skrining_kontak` |
| Tindak lanjut | Telepon, hubungi PMO, kunjungan, rujuk dokter | Petugas | Bila skor tinggi | `tindak_lanjut` |
| Komunikasi | Pesan pasien dan petugas | Pasien, petugas | Bila perlu | `pesan` |
| Pengingat | Jam, kabari PMO atau tidak | Pasien | Bisa diubah kapan saja | `pengingat` |
| Jadwal | Ambil obat dan cek dahak berikutnya | Sistem | Dihitung dari tanggal mulai | `jadwal` |
| Hasil akhir | Enam kategori hasil pengobatan | Petugas | Akhir pengobatan | `hasil_akhir` |

## 3. Nilai yang dihitung, bukan diisi

Nilai di bawah tidak disimpan, supaya tidak pernah berbeda dari data asalnya.

| Nilai | Cara menghitung |
| --- | --- |
| Hari pengobatan | Tanggal hari ini − tanggal mulai + 1 |
| Fase | Hari 1–56 intensif, hari 57–180 lanjutan |
| Tablet KDT per hari | Dari berat badan: 30–37 kg = 2, 38–54 = 3, 55–70 = 4, di atas 70 = 5 |
| Kepatuhan 28 hari | Dosis diminum ÷ dosis yang seharusnya, hari ini tidak dihitung bila belum diminum |
| Perkiraan dosis terlewat dari sisa obat | (Sisa tablet − sisa seharusnya) ÷ tablet per hari |
| Tingkat keluhan | Satu gejala berat sudah membuat laporan berat |
| Skor risiko | Jumlah poin semua faktor, paling tinggi 100 ([rincian](prd.md#8-model-skor-risiko-putus-obat)) |

## 4. Aturan mutu data

| Data | Aturan |
| --- | --- |
| Umur pasien | 15–110 tahun. Anak memakai alur dan dosis lain |
| Berat badan | 30–150 kg. Di bawah 30 kg diarahkan ke dokter |
| Nomor HP | Diawali 08, 10–13 angka |
| Persetujuan video | Tanpa persetujuan, PMO wajib diisi |
| Dosis lewat PMO | Alasan tanpa video wajib dipilih |
| Hasil dahak | Hanya bisa dicatat mulai hari ke-49 (bulan 2), 140 (bulan 5), 170 (akhir) |
| Hasil akhir "sembuh" | Harus memenuhi syarat dahak dan 180 hari |
| Isian bebas | Paling banyak 500 karakter |

Semua aturan diperiksa di formulir **dan** di server, dengan kode yang sama
([`src/data/aturan.js`](../src/data/aturan.js), [`src/data/peristiwa.js`](../src/data/peristiwa.js)).

## 5. Privasi

Data kesehatan termasuk data pribadi yang bersifat spesifik menurut UU No. 27 Tahun 2022, jadi perlakuannya lebih ketat.

| Data | Siapa yang boleh melihat | Di demo |
| --- | --- | --- |
| Nama, umur, desa | Petugas, dokter, kader yang ditugaskan | Semua nama fiktif |
| Nomor HP | Petugas | Disimpan tersamar (`0812-••••-7890`) |
| NIK | Petugas, hanya untuk pencocokan | Tidak dikirim dan tidak disimpan |
| Video | Petugas yang memverifikasi, lalu dihapus | Tidak ada video sungguhan |
| Keluhan, hasil dahak, keputusan dokter | Petugas, dokter, dan pasien itu sendiri | Data fiktif |
| Kabar untuk PMO | Hanya yang perlu ditindaklanjuti PMO | Catatan internal petugas tidak diteruskan |

Di [sistem asli](sistem-asli.md#siapa-bisa-apa), pembatasan ini diperiksa server untuk setiap permintaan, nomor HP disimpan
utuh karena dipakai untuk masuk, video dihapus begitu diputuskan atau setelah 7 hari, dan setiap pemutaran video dicatat.

## 6. Pemetaan ke standar (usulan)

Untuk integrasi dengan SATUSEHAT nanti, data dipetakan ke sumber daya HL7 FHIR R4. Ini usulan awal dan harus
disesuaikan dengan panduan resmi yang berlaku saat integrasi dikerjakan.

| Data TuntasTB | FHIR |
| --- | --- |
| Pasien | `Patient` |
| PMO, kontak serumah | `RelatedPerson` |
| Diagnosis TBC | `Condition` |
| Masa pengobatan | `EpisodeOfCare` |
| Paduan obat | `MedicationRequest` |
| Dosis harian | `MedicationAdministration` |
| Hasil dahak | `Observation` |
| Keluhan efek samping | `AdverseEvent` |
| Kunjungan rumah | `Encounter` |
| Rujukan ke dokter | `ServiceRequest` |
| Pesan | `Communication` |
| Persetujuan video | `Consent` |
