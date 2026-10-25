# Panduan pengguna — Camellians

Terakhir diperbarui: 23 Oktober 2026

## Untuk warga

### Masuk dan memilih rumah
- **Mode preview (demo):** halaman masuk menyediakan **Masuk sebagai warga**, **Masuk sebagai
  pengurus**, dan **Warga baru, belum punya rumah**. Data demo hilang saat halaman dimuat ulang.
- **Mode production:** masukkan email dan kata sandi yang terdaftar. Saat mendaftar, pilih rumah
  Anda pada isian **Rumah** (opsional) — pilihan ini diajukan otomatis setelah akun aktif. Daftar
  mencakup rumah yang sudah dihuni; label **sudah dihuni** menandainya.
- Bila belum memilih saat daftar, buka **Profil → Pilih rumah Anda**, pilih blok/nomor, lalu
  **Ajukan rumah ini**. Pengurus harus menyetujui sebelum data keluarga dapat diisi.
- **Beberapa akun untuk satu rumah:** anggota keluarga yang tinggal di rumah yang sama dapat
  mendaftar dengan akun masing-masing. Dari Profil, pilih rumah yang sudah dihuni; pengurus
  menyetujui tiap akun secara terpisah, tanpa melepas akun lain di rumah itu.

### Beranda
Beranda merangkum iuran bulan ini, kas, limbah rumah Anda, agenda, poling, dan kabar terbaru.
Papan warga di atas memuat tombol **Bayar iuran** dan **Setor limbah** yang langsung membuka
formulirnya, serta ringkasan saldo kas dan rekap limbah. Di sebelahnya, slip saldo menampilkan
pemasukan, pengeluaran, dan nilai limbah rumah Anda.

Di ponsel, ringkasan kas/limbah ada di dalam papan warga (tab **Saldo kas** dan **Rekap limbah**).
Jika ada anggota rumah yang berulang tahun hari ini, ucapan otomatis muncul di beranda.

### Membayar iuran
1. Buka **Kas & Limbah → Kas warga**.
2. Pada kartu iuran bulan ini, pilih **Bayar iuran** (atau **Bayar bulan lain**).
3. Pilih bulan, metode transfer/tunai, dan catatan bila perlu.
4. Kirim. Status menjadi **Menunggu verifikasi** sampai pengurus menyetujui.
5. Setelah disetujui, status berubah menjadi **Terverifikasi** dan tampil pada **Mutasi kas rumah
   saya**. Bulan yang sudah dibayar tidak dapat dibayar ulang.

Mutasi kas rumah hanya dapat dilihat oleh rumah Anda dan pengurus.

### Menyetor limbah
1. Timbang minyak jelantah dan/atau botol plastik di rumah.
2. Buka **Kas & Limbah → Tabungan limbah → Catat setoran**.
3. Rumah penyetor terisi otomatis dan terkunci.
4. Isi **Minyak jelantah** dalam ml atau L, dan/atau **Botol plastik** dalam gr atau kg. Keduanya
   dapat dikirim dalam satu formulir.
5. Simpan. Nilai setoran langsung masuk total rumah, tabungan, dan peringkat tanpa menunggu
   verifikasi.

Tidak ada penjemputan: limbah diserahkan ke pengurus dan dijual secara manual. Tidak ada poin;
peringkat dihitung dari nilai rupiah setoran dan hanya menampilkan nomor rumah.

### Melihat kabar
Buka **Kabar**. Empat tab tersedia dan tersimpan pada tautan:

1. **Informasi** — pengumuman resmi; cari atau pilih kategori, lalu **Baca**.
2. **Agenda** — jadwal kegiatan; pilih **Hadir** atau **Tidak bisa**.
3. **Galeri** — dokumentasi kegiatan; klik sampul untuk memperbesar.
4. **Poling** — satu warga satu suara; pilih opsi lalu **Kirim suara**.

### Mencari tetangga
Buka **Warga**. Direktori menampilkan blok yang sudah berisi rumah lebih dulu; blok yang belum
berpenghuni dilipat menjadi satu baris "n blok belum berpenghuni" yang bisa dibuka. Klik sebuah blok
untuk membuka rumah di dalamnya, lalu klik rumah untuk melihat anggota, usia, kendaraan, dan kategori
anak/dewasa/lansia. Bila belum ada rumah sama sekali, direktori menjelaskan bahwa pengurus (atau Anda,
sebagai pengurus) perlu menambah rumah pertama. Gunakan pencarian untuk nama/alamat/plat, atau tombol **Statistik** untuk
jumlah rumah, warga, L/P, dan komposisi usia.

### Profil
Menu **Profil** hanya memuat:

- identitas akun dan rumah tertaut;
- **Data keluarga** — daftar anggota tampil ringkas (nama, tanggal lahir, jenis kelamin,
  hubungan); klik **Ubah** pada satu anggota untuk membuka isiannya, lalu **Simpan** atau **Batal**.
  **Tambah anggota** membuka baris baru, dan menghapus anggota meminta konfirmasi karena langsung
  tersimpan;
- **Kendaraan rumah** — jenis kendaraan dan nomor plat (opsional), berlaku untuk seluruh rumah;
- **Ubah kata sandi** minimal 8 karakter;
- kartu **Uji peran** pada mode preview.

## Untuk pengurus/admin

### Menjadi admin
Admin ditetapkan melalui fungsi internal `profiles:grantAdminByEmail` (bootstrap) atau melalui
**Profil → Tambah user pengurus** untuk akun yang sudah mendaftar. Pendaftar pertama **tidak**
otomatis menjadi admin.

### Mengelola direktori rumah
**Warga → Tambah rumah**. Pengurus hanya mengisi **blok** dan **nomor**; alamat dibentuk otomatis
(mis. Blok E No. 02). Data penghuni diisi warga setelah pengajuan disetujui.

Pengajuan tiap akun muncul pada kartu **Pengajuan rumah warga**:

- **Setujui** menautkan akun tersebut ke rumah dan mengaktifkan data keluarga;
- tombol silang menolak akun itu. Rumah kembali menjadi belum dihuni hanya bila tidak ada
  pengajuan tersisa dan rumah belum terverifikasi; akun lain di rumah yang sama tetap tertaut.

Satu rumah dapat memiliki beberapa akun. Menghapus rumah hanya boleh bila tidak ada akun yang
tertaut dan tidak ada riwayat setoran.

### Mencatat kas
**Kas & Limbah → Kas warga → Catat transaksi**. Untuk pemasukan iuran, **pilih rumah pembayar** — ini
wajib. Pengeluaran tidak memerlukan rumah. Isi keterangan, kategori, nominal, dan referensi bukti.
Transaksi yang dicatat pengurus langsung terverifikasi; hapus hanya dengan konfirmasi.

**Transaksi sebelum aplikasi dipakai:** isi **Tanggal** dengan tanggal asli (boleh lampau).
Transaksi muncul pada bulan tersebut dan ikut dihitung pada saldo. Untuk iuran, bulan mengikuti
tanggal sehingga pembayaran lama menandai bulan itu lunas; sistem menolak iuran kedua untuk rumah
+ bulan yang sama. Untuk saldo awal, catat satu pemasukan bertanggal sebelum transaksi pertama
dengan kategori bebas, misalnya **Saldo Awal**, lalu isi nominalnya.

### Memverifikasi iuran
**Kas & Limbah → Kas warga**: panel **Menunggu verifikasi iuran** menampilkan pembayaran dari portal.
Centang untuk menyetujui atau silang untuk menolak.

**Kas & Limbah → Tabungan limbah**: setoran warga langsung tercatat pada total rumah dan peringkat;
tidak ada antrean verifikasi. Pengurus dapat menghapus setoran yang salah melalui koreksi data.

### Mencatat penjualan limbah
**Kas & Limbah → Tabungan limbah → Jual limbah**. Pilih submenu **Minyak jelantah** atau **Botol
plastik**, isi jumlah, dan nominal terhitung otomatis dari harga pengaturan. Pemasukan tercatat
pada kas warga.

### Menetapkan iuran, harga, dan ikon
Buka **Setelan** (menu khusus pengurus):

- **Iuran per rumah / bulan**;
- **Harga minyak jelantah / liter**;
- **Harga botol plastik / kg**;
- **Blok rumah** — daftar blok aktif (default A–K). Tambah blok baru atau hapus blok yang tidak
  dipakai; rumah yang sudah ada tetap tampil pada bloknya.
- **Ikon aplikasi** — unggah PNG/JPG/WebP (maks. 1,5 MB), dipotong persegi 256×256. Ikon dipakai
  pada header dan favicon. **Hapus ikon** mengembalikan ikon bunga camellia hijau.

Nilai baru berlaku untuk pembayaran dan setoran berikutnya. Simpan dengan **Simpan pengaturan**.

### Menerbitkan informasi
**Kabar → Informasi → Tulis informasi**. Ringkasan tampil di daftar, isi lengkap pada modal baca.
Gunakan sematan untuk pengumuman utama.

### Menjadwalkan agenda
**Kabar → Agenda → Jadwalkan agenda**. Warga dapat RSVP setelah agenda tampil.

### Mengelola galeri
**Kabar → Galeri → Tambah album**. Tanpa tautan foto, album memakai sampul kategori. Tautan harus
diawali `http://` atau `https://`. Unggahan berkas langsung belum tersedia.

### Membuat dan menutup poling
**Kabar → Poling → Buat poling**. Isi pertanyaan, deskripsi, 2–6 opsi unik, dan batas waktu
opsional. **Tutup** menghentikan suara baru; **Buka** mengaktifkan kembali.

## Pemulihan kesalahan

| Gejala | Tindakan |
| --- | --- |
| “Aksi ini hanya dapat dilakukan pengurus cluster” | Anda masuk sebagai warga; minta pengurus melakukan aksi. |
| “Pilih rumah pembayar…” saat mencatat kas masuk | Pilih rumah pada isian **Rumah pembayar**. |
| “Akun Anda belum terhubung ke rumah” | Ajukan rumah di Profil dan tunggu persetujuan pengurus. |
| “Pembayaran bulan ini sedang menunggu verifikasi” | Iuran bulan tersebut sudah dikirim; tunggu pengurus. |
| Nilai setoran belum muncul | Pastikan rumah penyetor sudah dipilih dan setoran tersimpan. |
| Tombol kirim suara nonaktif | Pilih satu opsi terlebih dahulu. |
| Ikon aplikasi tidak berubah | Simpan pengaturan setelah memilih gambar; ukuran maksimal 1,5 MB. |
| Data demo kembali semula | Mode preview menyimpan data di memori. |
| Sesi berakhir / diminta login | Masuk kembali; hubungi pengelola bila berulang. |

## Batasan yang perlu diketahui

- Alur pendaftaran + pilih rumah pada backend nyata belum diuji (deployment belum tersedia).
- Tidak ada notifikasi push, chat warga, atau penjemputan limbah.
- PWA tidak menyinkronkan transaksi saat offline.
- Foto galeri berasal dari tautan eksternal.
