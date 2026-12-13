-- Skema database TuntasTB (Cloudflare D1 / SQLite).
-- Tanggal disimpan sebagai teks ISO: 'YYYY-MM-DD', waktu sebagai 'YYYY-MM-DDTHH:MM:SSZ' (UTC).

CREATE TABLE puskesmas (
  id         TEXT PRIMARY KEY,                 -- kode singkat, mis. 'SKM'
  nama       TEXT NOT NULL,
  kabupaten  TEXT NOT NULL
);

CREATE TABLE petugas (
  id            TEXT PRIMARY KEY,              -- mis. 'PTG-01'
  puskesmas_id  TEXT NOT NULL REFERENCES puskesmas(id),
  nama          TEXT NOT NULL,
  peran         TEXT NOT NULL CHECK (peran IN ('petugas_tb', 'dokter', 'kader'))
);

CREATE TABLE pasien (
  id             TEXT PRIMARY KEY,             -- nomor register, mis. 'TB-SKM-0108'
  puskesmas_id   TEXT NOT NULL REFERENCES puskesmas(id),
  nama           TEXT NOT NULL,
  umur           INTEGER NOT NULL CHECK (umur > 0),
  jenis_kelamin  TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  desa           TEXT NOT NULL,
  rt             TEXT NOT NULL,
  telepon        TEXT NOT NULL,                -- disamarkan di data demo
  tipe_tb        TEXT NOT NULL DEFAULT 'SO' CHECK (tipe_tb IN ('SO', 'RO')),
  tanggal_mulai  TEXT NOT NULL                 -- hari pertama minum obat
);

-- Pengawas Menelan Obat: satu pasien punya paling banyak satu PMO aktif.
CREATE TABLE pmo (
  id         INTEGER PRIMARY KEY,
  pasien_id  TEXT NOT NULL UNIQUE REFERENCES pasien(id) ON DELETE CASCADE,
  nama       TEXT NOT NULL,
  hubungan   TEXT NOT NULL                     -- istri, anak, ibu, ...
);

-- Satu baris per pasien per hari: inilah "strip" di aplikasi.
CREATE TABLE dosis_harian (
  pasien_id  TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  tanggal    TEXT NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('terverifikasi', 'pmo', 'menunggu', 'terlewat', 'belum')),
  PRIMARY KEY (pasien_id, tanggal)
);

-- Video minum obat beserta hasil pra-cek AI (skor 0–1).
CREATE TABLE video_dosis (
  id            INTEGER PRIMARY KEY,
  pasien_id     TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  tanggal       TEXT NOT NULL,
  direkam_pada  TEXT NOT NULL,                 -- jam lokal, mis. '07.11'
  durasi_detik  INTEGER NOT NULL CHECK (durasi_detik > 0),
  ai_wajah      REAL NOT NULL CHECK (ai_wajah BETWEEN 0 AND 1),
  ai_tablet     REAL NOT NULL CHECK (ai_tablet BETWEEN 0 AND 1),
  ai_menelan    REAL NOT NULL CHECK (ai_menelan BETWEEN 0 AND 1),
  UNIQUE (pasien_id, tanggal)
);

-- Keputusan petugas atas sebuah video ("dicek mesin, dipastikan manusia").
CREATE TABLE verifikasi (
  id           INTEGER PRIMARY KEY,
  video_id     INTEGER NOT NULL REFERENCES video_dosis(id) ON DELETE CASCADE,
  petugas_id   TEXT NOT NULL REFERENCES petugas(id),
  keputusan    TEXT NOT NULL CHECK (keputusan IN ('diterima', 'rekam_ulang')),
  dibuat_pada  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  sesi_demo    TEXT                            -- hanya untuk demo publik; NULL = data dasar
);
CREATE INDEX verifikasi_sesi ON verifikasi (sesi_demo, video_id);

-- Faktor yang menyusun skor risiko putus obat (hasil aturan, bukan diagnosis).
CREATE TABLE faktor_risiko (
  id         INTEGER PRIMARY KEY,
  pasien_id  TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  poin       INTEGER NOT NULL CHECK (poin > 0),
  alasan     TEXT NOT NULL,
  urutan     INTEGER NOT NULL
);
CREATE INDEX faktor_risiko_pasien ON faktor_risiko (pasien_id, urutan);

CREATE TABLE jadwal (
  id          INTEGER PRIMARY KEY,
  pasien_id   TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  jenis       TEXT NOT NULL CHECK (jenis IN ('ambil_obat', 'cek_dahak')),
  tanggal     TEXT NOT NULL,
  bulan_ke    INTEGER,                         -- untuk cek dahak: bulan ke-2, 5, atau 6
  UNIQUE (pasien_id, jenis)
);

CREATE TABLE tindak_lanjut (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  petugas_id   TEXT NOT NULL REFERENCES petugas(id),
  jenis        TEXT NOT NULL CHECK (jenis IN ('telepon', 'hubungi_pmo', 'tunjuk_pmo', 'kunjungan_rumah', 'rujuk_dokter')),
  catatan      TEXT CHECK (catatan IS NULL OR length(catatan) <= 500),
  dibuat_pada  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  sesi_demo    TEXT
);
CREATE INDEX tindak_lanjut_sesi ON tindak_lanjut (sesi_demo, pasien_id);

-- Catatan kejadian untuk panel "Aktivitas terakhir".
CREATE TABLE aktivitas (
  id         INTEGER PRIMARY KEY,
  pasien_id  TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  hari       TEXT NOT NULL,                    -- label hari, mis. 'Kam'
  teks       TEXT NOT NULL
);
CREATE INDEX aktivitas_pasien ON aktivitas (pasien_id, id);
