-- Pendaftaran pasien baru dari dasbor petugas.

ALTER TABLE pasien ADD COLUMN berat_badan INTEGER;                -- kg, menentukan jumlah tablet KDT
ALTER TABLE pasien ADD COLUMN hasil_tes TEXT CHECK (hasil_tes IS NULL OR hasil_tes IN ('tcm', 'bta', 'klinis'));
ALTER TABLE pasien ADD COLUMN setuju_video INTEGER NOT NULL DEFAULT 1 CHECK (setuju_video IN (0, 1));
ALTER TABLE pasien ADD COLUMN dibuat_pada TEXT;                   -- diisi saat pendaftaran lewat aplikasi
ALTER TABLE pasien ADD COLUMN sesi_demo TEXT;                     -- pasien yang didaftarkan pengunjung demo
CREATE INDEX pasien_sesi ON pasien (sesi_demo);

ALTER TABLE pmo ADD COLUMN telepon TEXT;                          -- disamarkan
