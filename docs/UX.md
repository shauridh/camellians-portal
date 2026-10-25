# UX / UI — Camellians

Terakhir diperbarui: 23 Oktober 2026 · Pemilik: UX/UI Designer

## 1. Prinsip

- **Data dulu, hiasan kemudian.** Warga datang untuk memeriksa angka kas dan status setoran.
  Nominal, status, dan tabel tetap terbaca di atas kaca; kontrol input memakai permukaan lebih
  pekat agar teks tidak tenggelam ke latar.
- **Kaca sebagai material utama.** Latar memakai aurora hijau-zaitun yang lembut; sidebar,
  topbar, kartu, tab, dan modal berupa permukaan frosted translusen dengan garis cahaya 1px.
  Blur hanya pada panel, bukan pada setiap baris tabel agar tetap ringan.
- **Satu sumber arti warna.** Hijau camellia = brand/aksi, hijau tua = positif/lunas, amber =
  menunggu, merah = risiko/tolak, abu = netral. Status selalu disertai teks, bukan warna saja.
- **Aksi destruktif selalu dikonfirmasi** dan hanya muncul untuk admin.

## 2. Peta halaman

| Halaman | Tugas utama | Elemen kunci |
| --- | --- | --- |
| Beranda `/` | Menilai kondisi rumah & cluster dalam 10 detik | Papan warga (aksi bayar/setor + ringkasan kas & limbah), slip saldo, strip "Hari ini", banner iuran bulan ini, ucapan ulang tahun, statistik kependudukan admin, arus kas, peringkat, transaksi terbaru |
| Kabar `/kabar` | Membaca semua kabar warga | Tab Informasi, Agenda, Galeri, Poling dengan hitungan dan URL `?tab=` |
| Kas & Limbah `/kas-limbah` | Memeriksa kas & limbah per rumah | Tab Kas warga dan Tabungan limbah; bayar iuran, mutasi privat, setoran minyak/botol, peringkat |
| Warga `/warga` | Mencari tetangga & mengelola rumah | Ringkasan rumah/warga/blok, pencarian, akordeon blok A–K, baris rumah ringkas, detail anggota, statistik via modal, CRUD admin |
| Profil `/profil` | Mengelola akun & keluarga | Identitas, kartu anggota keluarga dalam mode baca (baris ringkas + **Ubah** per anggota, formulir hanya saat mengedit), kendaraan rumah, pilih rumah, kata sandi, uji peran preview; pengurus: data personal, tambah pengurus |
| Setelan `/setelan` | Menetapkan acuan cluster (pengurus) | Iuran bulanan, harga minyak/liter, harga botol/kg, daftar blok, ikon aplikasi |

## 3. Alur utama

### Warga memeriksa kas
Beranda → buka **Kas & Limbah → Kas warga** → pilih bulan/jenis → baca nominal,
rumah pembayar, dan bukti. Tidak ada kontrol ubah untuk warga.

### Warga membayar iuran
**Kas & Limbah → Kas warga** → kartu iuran bulan ini → **Bayar iuran** → pilih bulan & metode, catatan
opsional → **Kirim pembayaran**. Status **Menunggu verifikasi** sampai pengurus menyetujui.
Mutasi rumah tampil pada kartu “Mutasi kas rumah saya” dan hanya terlihat oleh rumah tersebut.

Tombol **Bayar iuran** di Beranda (dan aksi cepat di ponsel) membuka formulir yang sama langsung,
tanpa singgah ke halaman kas: tautannya membawa `?bayar=1`, lalu bulan diisi otomatis dengan
bulan belum dibayar paling awal. Parameter dibersihkan setelah formulir terbuka, jadi muat ulang
tidak membukanya lagi.

### Warga menyetor limbah
**Kas & Limbah → Tabungan limbah → Catat setoran** → rumah terisi otomatis dan terkunci → isi minyak
(ml/L) dan/atau botol (gr/kg) dalam satu formulir, catatan opsional → simpan. Nilai setoran
langsung masuk total rumah, tabungan, dan peringkat. Tidak ada verifikasi, poin, atau penjemputan.

Tombol **Setor limbah** di Beranda memakai pintasan yang sama (`?setor=1`) dan langsung membuka
formulir setoran; pengurus yang menekannya tetap memilih rumah penyetor.

### Admin memverifikasi iuran & menjual limbah
Masuk sebagai admin → Kas & Limbah → panel **Menunggu verifikasi iuran** → centang/silang. Untuk
limbah, buka **Jual limbah** → pilih submenu minyak/botol → isi jumlah; nominal terhitung
otomatis dari harga pengaturan.

### Warga mencari tetangga
Nav **Warga** → blok berisi rumah tampil lebih dulu (urut jumlah rumah) → klik blok untuk membuka
rumah → klik rumah untuk melihat anggota, usia, dan kategori. Blok tanpa rumah dilipat menjadi satu
baris "n blok belum berpenghuni"; bila cluster belum punya rumah sama sekali, direktori menampilkan
keadaan kosong beserta langkah berikutnya. Pencarian nama/alamat/plat membuka blok yang cocok
otomatis; tombol **Statistik** membuka ringkasan rumah/warga/L-P/usia.

### Warga baru memilih rumah
Halaman masuk → **Warga baru, belum punya rumah** (preview) atau form daftar production dengan
pilihan rumah → **Profil → Pilih rumah Anda → Ajukan rumah ini**. Semua rumah terdaftar dapat
dipilih, termasuk yang sudah dihuni — mis. pasangan atau anak dewasa yang memakai akun sendiri.
Rumah kosong menjadi **Menunggu**; rumah terverifikasi tetap terverifikasi sambil menunggu
persetujuan akun tambahan.

### Admin menambah & menyetujui rumah
Warga → **Tambah rumah** → pilih blok dan isi nomor (alamat dibentuk otomatis). Pengajuan tiap
akun muncul pada kartu **Pengajuan rumah warga** → **Setujui** atau tolak. Menolak satu akun tidak
melepas akun lain di rumah yang sama. Setelah disetujui, akun tersebut dapat mengisi data keluarga
di Profil.

### Pengurus mencatat kas lama
**Kas & Limbah → Kas warga → Catat transaksi** → isi **Tanggal** dengan tanggal asli (boleh lampau),
lalu jenis, kategori, nominal, dan rumah bila iuran. Transaksi langsung terverifikasi dan muncul
pada bulan tanggal tersebut. Untuk saldo awal, catat satu pemasukan bertanggal sebelum transaksi
pertama dengan kategori bebas, mis. **Saldo Awal**.

### Admin menetapkan iuran, harga & ikon
**Setelan** → isi nominal iuran, harga minyak/liter, harga botol/kg → unggah ikon persegi bila
perlu → **Simpan pengaturan**. Ikon langsung dipakai pada header dan favicon.

### Warga memberi suara
**Kabar → Poling** → pilih opsi → “Kirim suara”. Hasil persentase menggantikan opsi dan pilihan
ditandai “pilihan Anda”. Suara tidak dapat diubah.

### Admin menerbitkan konten
Kabar → tab terkait (Informasi/Agenda/Galeri/Poling) → tombol tambah → isi form → simpan.

### Login
Preview: halaman masuk menyediakan pilihan warga, pengurus, dan warga baru; peran juga dapat
diganti dari **Profil**. Production: email + kata sandi; akun baru berperan warga dan memilih
rumah (saat daftar atau dari Profil) untuk disetujui pengurus.

## 4. Token desain

| Token | Nilai | Penerapan |
| --- | --- | --- |
| Canvas | `#e4eee1` + aurora hijau/zaitun | latar aplikasi |
| Surface | `rgba(255,255,255,.5–.72)` | kartu, panel, tabel |
| Surface muted | `rgba(255,255,255,.32–.5)` | header tabel, kontrol sekunder |
| Border | `rgba(38,66,49,.13)`; tepi kaca `rgba(255,255,255,.72)` | garis struktural & pantulan tepi |
| Text / secondary / muted | `#1a241d` / `#48544b` / `#4f5d52` | hierarki teks |
| Brand / strong / soft | `#2f6b4f` / `#1d4b36` / `#e8f0e7` | aksi utama, navigasi aktif |
| Accent | `#5f7f45` | limbah & aksen hijau zaitun |
| Success / warning / danger | `#196b45` / `#8f520e` / `#a12b2b` | status dengan teks |
| Ikon | hijau solid + kelopak `#dff3e6`/`#c4e6d1` | brand mark & ikon aplikasi |
| Radius | 10px kontrol, 16px kartu, 20–22px modal/login | konsisten |
| Backdrop blur | 18–26px panel, 30px modal, saturate 140–160% | efek frosted |
| Font | Plus Jakarta Sans (variabel) untuk UI dan judul | keterbacaan & konsistensi |

Skala jarak 4/6/8/10/14/16/18/20/28px. Kartu memakai garis cahaya 1px dengan bayangan
hijau lembut; modal dan toast mendapat bayangan lebih dalam. Angka nominal memakai varian
tabular.

## 5. State UI

- **Loading**: skeleton splash saat sesi/data production dimuat; spinner pada tombol submit.
- **Empty**: ikon, judul, penjelasan, serta aksi relevan (mis. “Catat setoran”).
- **Error**: pesan di dalam form (`role="alert"`) dan toast; tidak menampilkan detail internal.
- **Success**: toast hijau, dialog tertutup, daftar langsung berubah.
- **Disabled**: tombol kirim suara nonaktif sampai opsi dipilih; tombol hapus nonaktif saat proses.
- **Konfirmasi**: dialog untuk hapus transaksi, agenda, poling, album, dan rumah.

## 6. Responsif

- ≥1180px: sidebar tetap + grid 3 kolom pada beranda.
- 1024–1180px: sidebar tetap, grid konten menyesuaikan, KPI 2 kolom.
- <1024px: sidebar diganti top bar ringkas + bottom navigation (5 tab warga, 6 tab pengurus
  termasuk Setelan).
- <760px: tab Kabar/Kas & Limbah menjadi grid penuh (2×2 atau dua baris), kartu statistik dua kolom,
  tabel menjadi satu kartu per transaksi (tanggal + status + nominal, keterangan, lalu detail),
  form satu kolom, modal menjadi bottom sheet, target sentuh ±44px, padding bawah menghormati
  `env(safe-area-inset-bottom)`.
- Animasi dinonaktifkan pada `prefers-reduced-motion`.

## 7. Aksesibilitas

- Landmark `aside`, `header`, `nav`, `main`; heading berurutan.
- Semua input memiliki `<label>`; ikon-only memakai `aria-label`/`title`.
- Dialog: `role="dialog"`, `aria-modal`, fokus awal dipindah, fokus terkunci Tab, Escape menutup,
  fokus kembali ke pemicu.
- Perubahan status diumumkan lewat live region toast.
- Kontras teks utama dan tombol diperiksa pada pasangan warna nyata; teks hero memakai putih
  di kaca hijau tua, dan permukaan yang memuat teks panjang dibuat lebih pekat.
- Progress bar memiliki `aria-valuenow` dan label; grafik memiliki alternatif label teks/aria.
- Navigasi dapat dioperasikan keyboard; `:focus-visible` terlihat.

## 8. Copy dan istilah

- “Pengurus/Admin”, “Warga”, “Rumah”, “Setoran”, “Terverifikasi”, “Menunggu”, “Ditolak”,
  “Peringkat”, “Kepala Keluarga”.
- Nominal memakai format `id-ID` (Rp1.234.000); tanggal `22 Okt 2026`.
- Tidak ada klaim fiktif seperti “100% aman” atau testimoni. Bukti transparansi dijelaskan secara
  faktual sesuai data yang tersedia.

## 9. Batasan visual yang disadari

- Grafik arus kas hanya menampilkan enam bulan dan tanpa label nilai per batang; nilai tersedia
  via tooltip dan tabel rincian.
- Galeri tanpa tautan foto memakai sampul gradien berkategori.
- Mode preview menampilkan badge “Mode Preview” agar tidak disangka data nyata.
- Blur kaca dapat membebani perangkat kelas bawah; browser tanpa `backdrop-filter` mendapat
  permukaan nyaris opak, dan grafik/baris tabel tidak memakai blur tambahan.
