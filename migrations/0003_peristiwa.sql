-- Data dari aplikasi HP (pasien, PMO, kader), keputusan dokter, hasil cek dahak, dan hasil akhir pengobatan.
-- Semua tabel punya dibuat_pada dan sesi_demo dengan arti yang sama seperti di 0001 (NULL = data dasar).
-- Kolom daftar (gejala, alasan, tindakan) berisi larik JSON.

-- Dosis hari ini yang dilaporkan dari HP: video pasien atau konfirmasi PMO.
CREATE TABLE laporan_dosis (
  id               INTEGER PRIMARY KEY,
  pasien_id        TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  tanggal          TEXT NOT NULL,
  cara             TEXT NOT NULL CHECK (cara IN ('video', 'pmo')),
  alasan           TEXT,                       -- hanya untuk cara 'pmo': kenapa tanpa video
  keputusan        TEXT CHECK (keputusan IS NULL OR keputusan IN ('diterima', 'rekam_ulang')),
  diputuskan_pada  TEXT,
  dibuat_pada      TEXT NOT NULL,
  sesi_demo        TEXT,
  CHECK (cara = 'video' OR alasan IS NOT NULL)
);
CREATE INDEX laporan_dosis_sesi ON laporan_dosis (sesi_demo, pasien_id);

CREATE TABLE laporan_keluhan (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  gejala       TEXT NOT NULL CHECK (json_valid(gejala)),
  sejak        TEXT NOT NULL,
  tingkat      TEXT NOT NULL CHECK (tingkat IN ('normal', 'ringan', 'berat')),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX laporan_keluhan_sesi ON laporan_keluhan (sesi_demo, pasien_id);

CREATE TABLE kunjungan_rumah (
  id                 INTEGER PRIMARY KEY,
  pasien_id          TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  petugas_id         TEXT NOT NULL REFERENCES petugas(id),
  bertemu            INTEGER NOT NULL CHECK (bertemu IN (0, 1)),
  sisa_tablet        INTEGER CHECK (sisa_tablet IS NULL OR sisa_tablet >= 0),
  seharusnya_tablet  INTEGER,
  alasan             TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(alasan)),
  tindakan           TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(tindakan)),
  catatan            TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  dibuat_pada        TEXT NOT NULL,
  sesi_demo          TEXT
);
CREATE INDEX kunjungan_rumah_sesi ON kunjungan_rumah (sesi_demo, pasien_id);

-- Orang yang tinggal serumah dengan pasien, dan hasil skrining gejalanya oleh kader.
CREATE TABLE kontak_serumah (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  nama         TEXT NOT NULL,
  hubungan     TEXT NOT NULL,
  umur         INTEGER NOT NULL CHECK (umur BETWEEN 0 AND 110),
  dibuat_pada  TEXT,
  sesi_demo    TEXT
);
CREATE INDEX kontak_serumah_pasien ON kontak_serumah (pasien_id);

CREATE TABLE skrining_kontak (
  id           INTEGER PRIMARY KEY,
  kontak_id    INTEGER NOT NULL REFERENCES kontak_serumah(id) ON DELETE CASCADE,
  petugas_id   TEXT NOT NULL REFERENCES petugas(id),
  gejala       TEXT NOT NULL CHECK (json_valid(gejala)),
  hasil        TEXT NOT NULL CHECK (hasil IN ('rujuk', 'tpt', 'aman')),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX skrining_kontak_sesi ON skrining_kontak (sesi_demo, kontak_id);

CREATE TABLE keputusan_dokter (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  petugas_id   TEXT NOT NULL REFERENCES petugas(id),
  keputusan    TEXT NOT NULL CHECK (keputusan IN ('lanjut', 'henti_sementara', 'periksa_lab', 'rujuk_rs')),
  catatan      TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX keputusan_dokter_sesi ON keputusan_dokter (sesi_demo, pasien_id);

CREATE TABLE hasil_dahak (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  bulan_ke     INTEGER NOT NULL CHECK (bulan_ke IN (2, 5, 6)),
  hasil        TEXT NOT NULL CHECK (hasil IN ('negatif', 'positif')),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX hasil_dahak_sesi ON hasil_dahak (sesi_demo, pasien_id);

-- Hasil akhir pengobatan (kategori mengikuti definisi program TBC).
CREATE TABLE hasil_akhir (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  petugas_id   TEXT NOT NULL REFERENCES petugas(id),
  hasil        TEXT NOT NULL CHECK (hasil IN ('sembuh', 'lengkap', 'gagal', 'putus', 'pindah', 'meninggal')),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX hasil_akhir_sesi ON hasil_akhir (sesi_demo, pasien_id);

CREATE TABLE pesan (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  dari         TEXT NOT NULL CHECK (dari IN ('pasien', 'petugas')),
  teks         TEXT NOT NULL CHECK (length(teks) BETWEEN 1 AND 500),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX pesan_sesi ON pesan (sesi_demo, pasien_id);

-- Pengaturan pengingat minum obat per pasien.
CREATE TABLE pengingat (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  jam          TEXT NOT NULL,                  -- mis. '07.00'
  ke_pmo       INTEGER NOT NULL DEFAULT 1 CHECK (ke_pmo IN (0, 1)),
  dibuat_pada  TEXT NOT NULL,
  sesi_demo    TEXT
);
CREATE INDEX pengingat_sesi ON pengingat (sesi_demo, pasien_id);
