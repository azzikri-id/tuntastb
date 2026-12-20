# Contekan perintah

Cari masalahnya di tabel, lalu salin perintahnya. Semua perintah dijalankan di terminal dari folder proyek ini.

| Masalah | Yang dilakukan |
| --- | --- |
| Belum ada petugas sama sekali | [Membuat kode petugas](#membuat-kode-petugas) |
| Semua petugas lupa kata sandi | [Membuat kode petugas](#membuat-kode-petugas) |
| Satu orang lupa kata sandi atau PIN | Lewat aplikasi: [Lupa kata sandi atau PIN](#lupa-kata-sandi-atau-pin) |
| Mau menambah petugas, dokter, atau kader | Lewat aplikasi: menu **Tim**, lalu **Tambah anggota** |
| Mau melihat isi database | [Melihat isi database](#melihat-isi-database) |
| Mau mulai tes dari nol | [Mengosongkan database](#mengosongkan-database) |
| Kode sudah diubah, tapi webnya belum | [Memperbarui web](#memperbarui-web) |
| Mau menjalankan di laptop | [Menjalankan di laptop](#menjalankan-di-laptop) |
| Pengingat minum obat belum jalan | [Menyalakan pengingat](#menyalakan-pengingat) |
| Muncul error | [Kalau muncul error](#kalau-muncul-error) |

## Selalu mulai dari sini

Buka PowerShell, lalu masuk ke folder proyek. Ganti alamatnya sesuai letak folder di laptopmu.

```powershell
cd "D:\letak-folder\tuntastb-web"
```

Cara cepat di Windows: buka foldernya di File Explorer, ketik `powershell` di kolom alamat, lalu tekan Enter.

Perhatikan `--remote`. Dengan `--remote`, perintahnya kena ke **web yang tayang**. Tanpa itu, cuma kena ke database percobaan di
laptop. Perintah `--remote` hanya jalan di laptop yang sudah masuk ke akun Cloudflare pemilik proyek (`npx wrangler login`).

## Membuat kode petugas

Pakai cara ini kalau belum ada petugas, atau semua petugas lupa kata sandi. Data yang sudah ada tidak hilang.

```powershell
npm run app:akun -- --remote
```

1. Tunggu sampai muncul tautan `https://tuntastb.pages.dev/app#/aktivasi?k=XXXXX-XXXXX`. Bagian `XXXXX-XXXXX` adalah kodenya.
2. Buka tautannya, atau buka [halaman masuk](https://tuntastb.pages.dev/app), klik **Baru pertama kali?**, lalu ketik kodenya.
3. Isi nama, nomor HP, dan kata sandi minimal 8 karakter, lalu klik **Simpan dan masuk**.
4. Kalau puskesmasnya belum pernah diisi, isi profilnya, lalu klik **Simpan dan buka dasbor**.

Kode hanya sekali pakai dan berlaku 7 hari. Jangan dibagikan, karena pemegangnya bisa menjadi petugas dan melihat data pasien.

**Kalau semua petugas lupa kata sandi:** di langkah 3, pakai nomor HP yang berbeda dari akun lama, karena satu nomor hanya untuk
satu akun. Setelah masuk, buka **Tim**, lalu klik **Kode baru** di akun lama supaya bisa dipakai lagi.

## Lupa kata sandi atau PIN

Kata sandi lama tidak bisa dilihat siapa pun, jadi selalu dibuatkan kode baru. Ini dilakukan petugas dari aplikasi, tanpa
terminal.

- **Dokter, kader, atau petugas lain:** buka **Tim**, klik **Kode baru** di namanya, lalu kirim tautannya.
- **Pasien atau PMO:** buka pasiennya, cari bagian **Aplikasi dan data**, lalu klik **Kode baru**.
- **Salah 5 kali:** akunnya terkunci 15 menit. Tunggu, lalu coba lagi.

Supaya jarang butuh terminal, buat dua akun petugas sejak awal. Kalau satu lupa, yang lain tinggal membuatkan kode.

## Melihat isi database

Paling gampang lewat browser: masuk ke [dash.cloudflare.com](https://dash.cloudflare.com), buka **Storage & Databases**, lalu
**D1 SQL Database**. Pilih `tuntastb-asli` untuk sistem asli, atau `tuntastb-db` untuk demo.

Lewat terminal, daftar semua akun:

```powershell
npx wrangler d1 execute tuntastb-asli --remote --command "SELECT peran, nama, hp, terakhir_masuk FROM akun"
```

Daftar semua pasien:

```powershell
npx wrangler d1 execute tuntastb-asli --remote --command "SELECT id, nama, desa, tanggal_mulai FROM pasien"
```

## Mengosongkan database

> [!CAUTION]
> Ini menghapus **semua** akun, pasien, dan catatan di web yang tayang, termasuk akun petugas, dan tidak bisa dibatalkan dari
> aplikasi. Pakai hanya selama isinya data karangan.

Untuk menghapus satu pasien saja, buka pasiennya di aplikasi, lalu klik **Hapus pendaftaran** (bisa sampai 7 hari setelah
didaftarkan).

1. Simpan cadangan dulu. Berkasnya masuk ke satu folder di atas folder proyek, supaya tidak ikut terunggah ke GitHub.

   ```powershell
   npx wrangler d1 export tuntastb-asli --remote --output "..\cadangan-tuntastb.sql"
   ```

2. Kosongkan semuanya.

   ```powershell
   npx wrangler d1 execute tuntastb-asli --remote --command "DELETE FROM pasien; DELETE FROM akun; DELETE FROM jejak; DELETE FROM percobaan; DELETE FROM puskesmas;"
   ```

3. [Buat petugas baru](#membuat-kode-petugas).

Cadangan dan tautan unduhan yang muncul di terminal berisi data akun dan pasien, jadi jangan dibagikan. Video yang belum dicek
terhapus sendiri paling lama 7 hari.

## Memperbarui web

Mengunggah ke GitHub tidak otomatis memperbarui webnya. Keduanya dijalankan terpisah.

Memperbarui web:

```powershell
npm run deploy
```

Menyimpan ke GitHub:

```powershell
git add -A
git commit -m "Tulis perubahannya di sini"
git push
```

## Menjalankan di laptop

Cocok untuk mencoba perubahan tanpa mengganggu web yang tayang. Sekali saja di awal:

```powershell
npm install
npm run db:migrate:local
npm run db:seed:local
npm run app:siap
```

Setiap kali mau menjalankan:

```powershell
npm run dev:full
```

Setelah jalan, buka `http://127.0.0.1:8788/app`. Untuk berhenti, tekan Ctrl+C. Petugas untuk versi laptop dibuat di terminal lain
dengan `npm run app:akun`, tanpa `--remote`.

## Menyalakan pengingat

Pengingat jam minum obat dikirim program terpisah yang dipasang sekali saja. Buka menu **Workers** di
[dasbor Cloudflare](https://dash.cloudflare.com) sekali, lalu jalankan:

```powershell
npm run deploy:pengingat
```

## Kalau muncul error

| Yang muncul | Artinya | Yang dilakukan |
| --- | --- | --- |
| `Missing script` atau `ENOENT` | Terminal belum di folder proyek | Jalankan `cd` di [bagian awal](#selalu-mulai-dari-sini) |
| Tautan petugas diawali `http://127.0.0.1` | `--remote` ketinggalan | Ulangi dengan `--remote` |
| `not authenticated` atau diminta login | Login Cloudflare sudah habis | Jalankan `npx wrangler login`, lalu ulangi |
| "Kode tidak dikenal atau sudah kedaluwarsa" | Kode sudah dipakai, sudah diganti, atau lewat 7 hari | Buat kode baru |
| "Nomor HP ini sudah dipakai akun lain" | Nomornya milik petugas, dokter, atau kader lain | Pakai nomor lain, kodenya masih berlaku |
| Kode error `10063` saat menyalakan pengingat | Menu **Workers** belum pernah dibuka | Buka menunya sekali, lalu ulangi |
| Pesan kuning "USE `cf`, THE CLOUDFLARE CLI" | Pemberitahuan alat baru Cloudflare, bukan error | Abaikan |

Penjelasan lengkap sistemnya ada di [sistem-asli.md](sistem-asli.md).
