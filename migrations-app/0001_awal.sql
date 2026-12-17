-- Skema sistem asli (/app), database D1 terpisah dari demo (binding DB_APP).
-- Tanggal: 'YYYY-MM-DD' di WIB. Waktu: ISO UTC 'YYYY-MM-DDTHH:MM:SS.sssZ'.
-- Kolom daftar dan isi catatan berupa JSON.

CREATE TABLE puskesmas (
  id         INTEGER PRIMARY KEY,
  nama       TEXT NOT NULL,
  kode       TEXT NOT NULL,                     -- untuk nomor register, mis. 'SKM' -> TB-SKM-0001
  telepon    TEXT NOT NULL DEFAULT '',
  jam        TEXT NOT NULL DEFAULT '08.00–12.00',
  desa       TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(desa)),
  siap       INTEGER NOT NULL DEFAULT 0,        -- 0 sampai petugas mengisi profil puskesmas
  versi      INTEGER NOT NULL DEFAULT 1         -- naik setiap ada perubahan data, supaya layar tahu kapan perlu memuat ulang
);

CREATE TABLE pasien (
  id              TEXT PRIMARY KEY,
  puskesmas_id    INTEGER NOT NULL REFERENCES puskesmas(id),
  nama            TEXT NOT NULL,
  umur            INTEGER NOT NULL CHECK (umur BETWEEN 15 AND 110),
  jenis_kelamin   TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  desa            TEXT NOT NULL,
  rt              TEXT NOT NULL,
  telepon         TEXT,                          -- boleh kosong kalau pasien tidak punya HP
  berat_badan     INTEGER NOT NULL,
  hasil_tes       TEXT NOT NULL CHECK (hasil_tes IN ('tcm', 'bta', 'klinis')),
  setuju_video    INTEGER NOT NULL CHECK (setuju_video IN (0, 1)),
  tanggal_mulai   TEXT NOT NULL,
  tercatat_sejak  TEXT NOT NULL,                 -- hari didaftarkan; hari sebelumnya tidak dihitung terlewat
  ambil_obat      TEXT NOT NULL,                 -- jadwal ambil obat berikutnya
  jam_pengingat   TEXT NOT NULL DEFAULT '07.00',
  ingatkan_pmo    INTEGER NOT NULL DEFAULT 1 CHECK (ingatkan_pmo IN (0, 1)),
  pmo_nama        TEXT,
  pmo_hubungan    TEXT,
  pmo_telepon     TEXT,
  ditutup         TEXT,                          -- tanggal pengobatan ditutup
  dibuat_pada     TEXT NOT NULL
);
CREATE INDEX pasien_puskesmas ON pasien (puskesmas_id, ditutup);

-- Semua orang yang bisa masuk. Pasien dan PMO terhubung ke satu pasien, kader ke satu wilayah desa.
CREATE TABLE akun (
  id              INTEGER PRIMARY KEY,
  puskesmas_id    INTEGER NOT NULL REFERENCES puskesmas(id),
  peran           TEXT NOT NULL CHECK (peran IN ('petugas_tb', 'dokter', 'kader', 'pasien', 'pmo')),
  kelompok        TEXT NOT NULL CHECK (kelompok IN ('staf', 'pasien', 'pmo')),
  nama            TEXT NOT NULL,
  hp              TEXT,
  sandi_hash      TEXT,                          -- NULL = belum diaktifkan
  sandi_garam     TEXT,
  sandi_putaran   INTEGER,
  pasien_id       TEXT REFERENCES pasien(id) ON DELETE CASCADE,
  wilayah         TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(wilayah)), -- kader: daftar desa, [] = semua
  aktif           INTEGER NOT NULL DEFAULT 1 CHECK (aktif IN (0, 1)),
  dibuat_pada     TEXT NOT NULL,
  terakhir_masuk  TEXT,
  CHECK ((peran IN ('pasien', 'pmo')) = (pasien_id IS NOT NULL))
);
-- satu nomor HP boleh dipakai pasien dan PMO-nya sekaligus (HP keluarga), tapi tidak dua akun aktif di kelompok yang sama
CREATE UNIQUE INDEX akun_hp ON akun (hp, kelompok) WHERE aktif = 1 AND hp IS NOT NULL;
CREATE INDEX akun_pasien ON akun (pasien_id);

-- Kode sekali pakai untuk mengaktifkan akun. Hanya sidik SHA-256-nya yang disimpan.
CREATE TABLE kode_aktivasi (
  kode_hash    TEXT PRIMARY KEY,
  akun_id      INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  kedaluwarsa  TEXT NOT NULL
);
CREATE INDEX kode_aktivasi_akun ON kode_aktivasi (akun_id);

CREATE TABLE sesi_masuk (
  token_hash   TEXT PRIMARY KEY,
  akun_id      INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  kedaluwarsa  TEXT NOT NULL,
  dibuat_pada  TEXT NOT NULL
);
CREATE INDEX sesi_masuk_akun ON sesi_masuk (akun_id);

-- Penghitung percobaan masuk yang gagal, per akun dan per alamat jaringan (disimpan sebagai sidik).
CREATE TABLE percobaan (
  kunci   TEXT PRIMARY KEY,
  jumlah  INTEGER NOT NULL,
  sampai  TEXT NOT NULL
);

-- Satu baris per pasien per hari. Rekam ulang menimpa baris hari itu.
CREATE TABLE dosis (
  id               INTEGER PRIMARY KEY,
  pasien_id        TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  tanggal          TEXT NOT NULL,
  cara             TEXT NOT NULL CHECK (cara IN ('video', 'pmo')),
  alasan           TEXT,                          -- hanya cara 'pmo': kenapa tanpa video
  direkam_pada     TEXT NOT NULL,                 -- jam di HP
  diterima_pada    TEXT NOT NULL,                 -- jam di server; bisa lebih lambat kalau tadinya tanpa sinyal
  durasi           INTEGER,
  cek              TEXT CHECK (cek IS NULL OR json_valid(cek)),
  video_kunci      TEXT,                          -- kunci di KV; NULL sesudah videonya dihapus
  video_jenis      TEXT,
  keputusan        TEXT CHECK (keputusan IS NULL OR keputusan IN ('diterima', 'rekam_ulang')),
  diputuskan_pada  TEXT,
  diputuskan_oleh  INTEGER REFERENCES akun(id),
  oleh             INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  UNIQUE (pasien_id, tanggal),
  CHECK (cara = 'video' OR alasan IS NOT NULL)
);
CREATE INDEX dosis_tanggal ON dosis (tanggal);

CREATE TABLE kontak_serumah (
  id         INTEGER PRIMARY KEY,
  pasien_id  TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  nama       TEXT NOT NULL,
  hubungan   TEXT NOT NULL,
  umur       INTEGER NOT NULL CHECK (umur BETWEEN 0 AND 110)
);
CREATE INDEX kontak_serumah_pasien ON kontak_serumah (pasien_id);

-- Catatan kejadian: keluhan, kunjungan, skrining, pesan, dokter, dahak, akhir, tindakan, ambil, buka.
-- Hanya ditambah, tidak pernah diubah, jadi selalu jelas siapa mencatat apa dan kapan.
-- Bentuk isi tiap jenis diperiksa cekPeristiwaAsli() di src/data/peristiwa.js.
CREATE TABLE peristiwa (
  id           INTEGER PRIMARY KEY,
  pasien_id    TEXT NOT NULL REFERENCES pasien(id) ON DELETE CASCADE,
  jenis        TEXT NOT NULL,
  isi          TEXT NOT NULL CHECK (json_valid(isi)),
  akun_id      INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  dibuat_pada  TEXT NOT NULL,
  kunci        TEXT UNIQUE                        -- dari HP, supaya kiriman ulang tidak tercatat dua kali
);
CREATE INDEX peristiwa_pasien ON peristiwa (pasien_id, dibuat_pada);

-- Pemberitahuan. Isinya tidak pernah menyebut penyakit, karena bisa muncul di layar kunci.
CREATE TABLE notif (
  id           INTEGER PRIMARY KEY,
  akun_id      INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  judul        TEXT NOT NULL,
  isi          TEXT NOT NULL,
  ke           TEXT NOT NULL DEFAULT '',          -- layar yang dibuka saat diketuk
  kunci        TEXT NOT NULL,                     -- mencegah pengingat yang sama terkirim dua kali
  dibuat_pada  TEXT NOT NULL,
  tampil       INTEGER NOT NULL DEFAULT 0,
  UNIQUE (akun_id, kunci)
);

CREATE TABLE langganan (
  endpoint     TEXT PRIMARY KEY,
  akun_id      INTEGER NOT NULL REFERENCES akun(id) ON DELETE CASCADE,
  dibuat_pada  TEXT NOT NULL
);
CREATE INDEX langganan_akun ON langganan (akun_id);

-- Jejak akses: masuk, menonton video, mengubah akun atau data pasien.
CREATE TABLE jejak (
  id           INTEGER PRIMARY KEY,
  akun_id      INTEGER REFERENCES akun(id) ON DELETE SET NULL,
  aksi         TEXT NOT NULL,
  sasaran      TEXT,
  dibuat_pada  TEXT NOT NULL
);
CREATE INDEX jejak_waktu ON jejak (dibuat_pada);
