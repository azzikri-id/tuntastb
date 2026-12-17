# Proses bisnis

Alur kerja TuntasTB per peran. Digambar dengan Mermaid memakai kaidah BPMN yang disederhanakan:

| Bentuk | Arti |
| --- | --- |
| Lingkaran | Mulai atau selesai |
| Kotak | Aktivitas |
| Belah ketupat | Percabangan (gateway) |
| Kotak besar berjudul | Jalur (lane) satu peran |
| Garis putus-putus | Pesan atau pemberitahuan antarperan |

Dokumen terkait: [PRD](prd.md) · [Kebutuhan data](kebutuhan-data.md) · [Database](database.md)

## 1. Sekarang, tanpa TuntasTB

```mermaid
flowchart TB
  subgraph PS[Pasien dan PMO]
    a0((Mulai)) --> a1[Minum obat di rumah]
    a1 --> a2{PMO melihat?}
    a2 -- Ya --> a3[Centang kartu pengobatan]
    a2 -- Tidak --> a4[Tidak tercatat]
    a5[Datang ambil obat]
  end
  subgraph PT[Petugas TB]
    b1[Menunggu jadwal ambil obat] --> b2{Pasien datang?}
    b2 -- Ya --> b3[Periksa kartu, beri obat]
    b2 -- Tidak --> b4[Baru tahu ada masalah]
    b4 --> b5[Mencari pasien]
  end
  a3 --> a5
  a4 --> a5
  a5 -.-> b2
  b3 --> b9((Selesai))
  b5 --> b9
```

Masalahnya ada di jeda: dosis yang terlewat hari ini baru ketahuan saat jadwal ambil obat berikutnya, bisa dua
minggu kemudian atau lebih.

## 2. Minum obat harian

```mermaid
flowchart TB
  subgraph PS[Pasien]
    a0((07.00)) --> a1[Terima pengingat]
    a1 --> a2{Bisa merekam?}
    a2 -- Ya --> a3[Rekam video 15 detik]
    a3 --> a4{Ada sinyal?}
    a4 -- Tidak --> a5[Simpan di HP,<br/>kirim saat ada sinyal]
  end
  subgraph PM[PMO]
    m1[Lihat pasien menelan obat] --> m2[Konfirmasi dosis<br/>dan alasannya]
  end
  subgraph SI[Sistem]
    s1[Pra-cek: wajah, tablet,<br/>gerakan menelan] --> s2[Masuk antrean video]
    s3[Catat status dosis] --> s4[Hitung ulang skor risiko]
  end
  subgraph PT[Petugas TB]
    t1[Lihat video dan hasil pra-cek] --> t2{Diterima?}
    t3[Lihat antrean menurut risiko] --> t4{Skor 70 ke atas?}
    t4 -- Ya --> t5[Catat tindak lanjut]
  end
  a4 -- Ya --> s1
  a5 --> s1
  a2 -- Tidak --> m1
  m2 --> s3
  s2 --> t1
  t2 -- Ya --> s3
  t2 -. Rekam ulang .-> a1
  s4 --> t3
  t4 -- Tidak --> z((Selesai))
  t5 --> z
```

## 3. Keluhan efek samping

```mermaid
flowchart TB
  subgraph PS[Pasien]
    a0((Ada keluhan)) --> a1[Pilih gejala dan sejak kapan]
    a3[Baca saran di HP]
    a4[Tahan obat, datang<br/>ke puskesmas hari ini]
    a5[Ikuti arahan dokter]
  end
  subgraph SI[Sistem]
    s1{Tingkat bahaya?}
    s2[Skor naik sedikit]
    s3[Skor +70, buat surat rujukan]
    s4[Skor +28, sudah ditangani]
  end
  subgraph PT[Petugas TB]
    t1[Lihat Kabar masuk] --> t2[Telepon atau balas pesan]
  end
  subgraph DR[Dokter]
    d1[Baca surat rujukan] --> d2{Keputusan}
    d2 --> d3[Lanjutkan obat]
    d2 --> d4[Hentikan sementara]
    d2 --> d5[Periksa laboratorium]
    d2 --> d6[Rujuk ke rumah sakit]
  end
  a1 --> s1
  s1 -- Normal --> a3
  s1 -- Ringan --> s2
  s2 --> a3
  s2 -.-> t1
  s1 -- Berat --> s3
  s3 --> a4
  s3 -.-> t1
  s3 --> d1
  d3 & d4 & d5 & d6 --> s4
  s4 -.-> a5
  s4 -.-> t1
  a4 --> a5
  a5 --> z((Selesai))
  a3 --> z
  t2 --> z
```

## 4. Kunjungan rumah dan kontak serumah

```mermaid
flowchart TB
  subgraph PT[Petugas TB]
    t0((Pasien tidak<br/>terjangkau)) --> t1[Jadwalkan kunjungan rumah]
    t2[Baca laporan kader] --> t3{Perlu tindakan lagi?}
  end
  subgraph KD[Kader]
    k1[Terima tugas] --> k2{Bertemu pasien?}
    k2 -- Ya --> k3[Hitung sisa tablet,<br/>tanyakan alasannya]
    k3 --> k4[Minum obat di depan kader<br/>atau tunjuk PMO]
    k2 -- Tidak --> k5[Catat tidak di rumah]
    k4 --> k6[Periksa kontak serumah]
  end
  subgraph SI[Sistem]
    s1[Bandingkan sisa tablet<br/>dengan yang seharusnya]
    s2[Skor +15]
    s3{Hasil skrining}
    s3 -- Bergejala --> s4[Perlu tes TBC]
    s3 -- Balita sehat --> s5[Prioritas terapi pencegahan]
    s3 -- Lainnya --> s6[Tanpa gejala]
  end
  t1 -.-> k1
  k3 --> s1
  s1 -.-> t2
  k5 --> s2
  s2 -.-> t2
  k6 --> s3
  s4 & s5 & s6 -.-> t2
  t3 -- Ya --> t1
  t3 -- Tidak --> z((Selesai))
```

## 5. Cek dahak dan penutupan pengobatan

```mermaid
flowchart TB
  subgraph PT[Petugas TB]
    t0((Jadwal<br/>cek dahak)) --> t1[Catat hasil dahak<br/>bulan 2, 5, atau akhir]
    t3[Pilih hasil akhir] --> t4[Tutup pengobatan]
  end
  subgraph SI[Sistem]
    s1{Hasil?}
    s2[Skor +40 atau +70,<br/>kirim ke dokter]
    s3{Sudah hari ke-180?}
    s4[Buka hanya hasil akhir<br/>yang syaratnya terpenuhi]
  end
  subgraph DR[Dokter]
    d1[Putuskan langkah berikutnya]
  end
  subgraph PS[Pasien]
    a1[Lanjut minum obat]
    a2[Terima kabar pengobatan selesai]
  end
  t1 --> s1
  s1 -- Positif --> s2
  s2 --> d1
  d1 -.-> a1
  s1 -- Negatif --> s3
  s3 -- Belum --> a1
  s3 -- Sudah --> s4
  s4 --> t3
  t4 -.-> a2
  a1 -.-> t0
  a2 --> z((Selesai))
```

Syarat tiap hasil akhir:

| Hasil akhir | Baru bisa dipilih bila |
| --- | --- |
| Sembuh | Hari ke-180 tercapai, dahak akhir negatif, dan ada satu hasil negatif sebelumnya. Tidak berlaku untuk pasien yang terdiagnosis klinis |
| Pengobatan lengkap | Hari ke-180 tercapai, tanpa hasil dahak akhir (atau terdiagnosis klinis) |
| Gagal | Ada dahak positif di bulan ke-5 atau lebih |
| Putus berobat, pindah, meninggal | Kapan saja, dicatat petugas |

## Yang berubah

| | Sekarang | Dengan TuntasTB |
| --- | --- | --- |
| Dosis terlewat diketahui | Saat jadwal ambil obat berikutnya | Di hari yang sama |
| Efek samping berat | Menunggu pasien datang | Pasien langsung diarahkan, surat rujukan sampai ke dokter |
| Kunjungan rumah | Pesan lisan atau grup obrolan | Tugas tercatat, laporan kembali ke petugas |
| Pemeriksaan kontak serumah | Formulir kertas | Hasil dihitung otomatis, yang bergejala langsung terlihat |
| Penutupan pengobatan | Mengandalkan ingatan petugas | Syarat dahak dan lama pengobatan diperiksa sistem |

Kolom "Sekarang" disusun dari studi pustaka di [PRD](prd.md#sumber) dan perlu dicek ulang lewat wawancara dengan
petugas puskesmas.
