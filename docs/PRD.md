# PRD — Camellians, Portal warga Cluster Camellia

Status: disetujui untuk implementasi · Pemilik: Product Manager (peran dijalankan Lead)
Terakhir diperbarui: 23 Oktober 2026

## 1. Masalah

Pengurus cluster mengelola kas, setoran limbah, data rumah, pengumuman, agenda, dan keputusan
warga melalui grup chat dan spreadsheet. Warga sulit memeriksa rincian kas, riwayat pembayaran
iuran rumahnya, serta nilai setoran limbah; informasi penting tenggelam; dan partisipasi tidak
terukur.

## 2. Pengguna

- **Warga** — membayar iuran dari portal, menyetor minyak jelantah dan botol plastik, memilih
  rumah saat mendaftar, mengelola data keluarga (termasuk kendaraan/nomor plat), membaca kas,
  kabar, agenda, galeri, dan direktori, serta memberi suara pada poling.
- **Pengurus/Admin** — seluruh akses warga ditambah memverifikasi iuran, mendaftarkan rumah
  (blok + nomor) dan blok baru, menyetujui pengajuan rumah, menetapkan iuran & harga limbah,
  mengganti ikon aplikasi, mencatat penjualan limbah, dan mengelola konten.

## 3. Tujuan

1. Membuat setiap rupiah kas dapat ditelusuri warga tanpa meminta laporan.
2. Memberi warga jalur mandiri untuk membayar iuran (diverifikasi pengurus) dan menyetor dua
   jenis limbah per rumah yang langsung tercatat.
3. Menjaga mutasi kas tetap privat bagi rumah yang bersangkutan.
4. Menyatukan informasi, agenda, galeri, dan poling dalam tab Kabar, serta kas dan limbah dalam
   tab Kas & Limbah.
5. Menyediakan direktori rumah/kependudukan dan alur pengajuan rumah yang disetujui pengurus.
6. Menyediakan identitas aplikasi yang dapat disesuaikan pengurus (nama Camellians, ikon
   camellia, iuran, dan harga limbah).

Non-tujuan: pembayaran online gateway, chat warga, notifikasi push, unggah foto langsung,
absensi QR, penjemputan limbah, dan skema poin.

## 4. Kebutuhan dan kriteria penerimaan

| ID | Kebutuhan | Prioritas | Acceptance criteria |
| --- | --- | --- | --- |
| REQ-01 | Warga melihat saldo, pemasukan, pengeluaran, dan rincian transaksi | Wajib | AC-01: saldo = pemasukan − pengeluaran terverifikasi. AC-02: filter bulan/jenis/pencarian mengubah daftar dan total. AC-03: transaksi menampilkan kategori, rumah, pencatat, dan status. |
| REQ-02 | Warga membayar iuran dari portal | Wajib | AC-04: nominal mengikuti pengaturan pengurus, bulan dapat dipilih. AC-05: pembayaran berstatus Menunggu sampai diverifikasi; bulan yang sama tidak dapat dibayar dua kali. AC-06: pembayaran tercatat atas nama rumah, bukan individu. |
| REQ-03 | Mutasi kas per rumah bersifat privat | Wajib | AC-07: warga hanya melihat mutasi rumahnya; pengurus melihat semua. AC-08: query backend memfilter `householdId` dari sesi, bukan argumen klien. |
| REQ-04 | Pengurus mencatat & menghapus transaksi kas | Wajib | AC-09: pemasukan iuran wajib memilih rumah; pengeluaran tidak. AC-10: nominal > 0 dan keterangan wajib. AC-11: penghapusan meminta konfirmasi dan hanya untuk pengurus. |
| REQ-05 | Dua jenis limbah: minyak & botol | Wajib | AC-12: minyak memakai ml/L, botol memakai gr/kg; satu formulir dapat mengisi keduanya. AC-13: rumah penyetor terisi otomatis dan terkunci untuk warga. AC-14: setoran baru langsung tercatat dan menambah nilai tabungan. |
| REQ-06 | Setoran limbah tanpa verifikasi pengurus | Wajib | AC-15: setoran baru langsung dihitung pada total dan peringkat. AC-16: tidak ada aksi verifikasi/tolak pada antarmuka maupun kontrak portal. |
| REQ-07 | Peringkat rumah tanpa identitas pemilik | Wajib | AC-17: peringkat dihitung dari nilai rupiah setoran. AC-18: yang ditampilkan hanya nomor rumah (blok + nomor). AC-19: tidak ada poin. |
| REQ-08 | Pengurus menetapkan iuran & harga limbah | Wajib | AC-20: nominal iuran, harga minyak per liter, dan harga botol per kg dapat diubah pengurus. AC-21: nilai baru dipakai untuk pembayaran dan setoran berikutnya. |
| REQ-09 | Pengurus mengganti ikon aplikasi | Wajib | AC-22: unggah PNG/JPG/WebP dipotong persegi 256×256. AC-23: ikon tampil pada header dan favicon; dapat dihapus untuk kembali ke ikon camellia. AC-24: hanya pengurus dapat mengubah. |
| REQ-10 | Rumah didaftarkan pengurus sebagai blok + nomor | Wajib | AC-25: form rumah hanya meminta blok dan nomor (alamat dibentuk otomatis). AC-26: duplikat blok+nomor ditolak. AC-27: rumah baru berstatus belum dihuni. |
| REQ-11 | Warga memilih rumah saat mendaftar; pengurus menyetujui | Wajib | AC-28: warga baru dapat memilih rumah kosong saat daftar (opsional) atau melalui Profil. AC-29: pengajuan berstatus Menunggu dan tampil di halaman Warga pengurus. AC-30: persetujuan menautkan akun ke rumah; penolakan mengembalikan rumah ke belum dihuni. |
| REQ-12 | Profil warga hanya untuk keluarga & keamanan | Wajib | AC-31: warga dapat CRUD anggota keluarga (nama, tanggal lahir, jenis kelamin, hubungan). AC-32: jenis kendaraan dan nomor plat opsional. AC-33: ubah kata sandi minimal 8 karakter. AC-34: tidak ada kartu iuran rumah, limbah rumah, peringkat, ulang tahun, atau ringkasan kontribusi pada Profil. |
| REQ-13 | Profil pengurus untuk data personal & akun pengurus | Wajib | AC-35: pengurus mengubah nama, email, telepon, dan kata sandi. AC-36: pengurus menambah akun pengurus lain dari akun yang sudah terdaftar. AC-37: daftar pengurus aktif tampil. |
| REQ-14 | Informasi, agenda, galeri, poling | Wajib | AC-38: tab tersimpan di URL. AC-39: agenda mendukung RSVP satu per warga. AC-40: poling 2–6 opsi, satu suara per warga, hasil persentase. |
| REQ-15 | Direktori rumah & kependudukan | Wajib | AC-41: pencarian alamat, blok, nama anggota, atau nomor plat. AC-42: statistik rumah, warga, L/P, anak/dewasa/lansia. AC-43: hanya pengurus yang dapat mengubah/menghapus rumah. |
| REQ-16 | Ucapan ulang tahun otomatis | Wajib | AC-44: anggota berulang tahun hari ini diucapkan di beranda. AC-45: penanda ulang tahun pekan ini; perhitungan benar lintas tahun. |
| REQ-17 | Navigasi & identitas aplikasi | Wajib | AC-46: Beranda, Kabar, Kas & Limbah, Warga, Profil; pengurus mendapat Setelan. AC-47: rute lama diarahkan ke tab baru. AC-48: nama Camellians, caption “Portal warga Cluster Camellia”, dan ikon bunga camellia. |
| REQ-18 | Responsif, PWA, dan kualitas | Wajib | AC-49: tanpa overflow horizontal pada 390 px; tabel menjadi kartu, tab hub 2×2, input memiliki tombol kosongkan yang konsisten. AC-50: manifest, service worker, ikon. AC-51: typecheck, unit test, build preview, dan build production lulus. |
| REQ-19 | Blok rumah A–K dapat dikelola pengurus | Wajib | AC-52: direktori menampilkan blok saja; klik blok membuka daftar rumah, klik rumah membuka anggota. AC-53: blok default A–K; pengurus dapat menambah/menghapus blok. AC-54: form rumah memakai daftar blok aktif. |
| REQ-20 | Penjualan limbah dengan nominal otomatis | Wajib | AC-55: submenu minyak/botol pada form jual. AC-56: nominal dihitung dari harga pengaturan dan tidak dapat diedit. AC-57: hasil masuk kas sebagai pemasukan. |

## 5. Asumsi

- Skala cluster (puluhan–ratusan rumah); data dibaca tanpa pagination lanjutan namun dibatasi
  `take()` per query.
- Setoran limbah diserahkan warga di rumah; pengurus menjual hasilnya secara manual dan mencatat
  pemasukan ke kas. Tidak ada penjemputan.
- Bukti kas berupa teks referensi (nomor kuitansi/nota/tautan arsip), bukan unggahan berkas.
- Galeri memakai tautan gambar publik; unggahan langsung menjadi pekerjaan lanjutan.
- Persetujuan rumah dilakukan pengurus setelah warga memilih rumah.

## 6. Risiko produk

- Data contoh terbatas membuat grafik terlihat sepi; empty state menjelaskan cara mengisi data.
- Warga tanpa smartphone tetap membutuhkan jalur manual di sekretariat.
- Poling tanpa verifikasi identitas kuat selain sesi dapat dimanipulasi lewat banyak akun; admin
  perlu mengendalikan pendaftaran untuk keputusan formal.
- Ikon aplikasi berupa data URL menambah ukuran dokumen pengaturan; dibatasi 400 kB.
