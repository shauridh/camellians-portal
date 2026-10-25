# Changelog

Format mengikuti Keep a Changelog; versi mengikuti SemVer.

## [Unreleased]

### Ditambahkan (mode warga/pengurus)

- **Akun yang ditugaskan menjadi pengurus bisa berpindah mode** dari menu avatar: *Warga* atau
  *Pengurus*. Pilihan tersimpan di perangkat per akun (`camellian:view-mode:<id>`) dan tidak mengubah
  peran akun di database. `user.role` mengikuti mode, sehingga navigasi Setelan, tombol pengelolaan,
  dan seluruh gerbang izin yang sudah ada ikut berpindah tanpa aturan ganda.
- **Pemisahan tugas mengikuti mode**: di mode pengurus hanya ada pencatatan kas, verifikasi, catat
  setoran, dan jual limbah — kartu *Bayar iuran* serta tombol setor mandiri disembunyikan. Di mode
  warga, akun itu kembali mendapat bayar iuran dan setor limbah untuk rumahnya sendiri.
- **Cakupan data mengikuti mode**: `kas:list` dan `waste:deposits` menerima argumen opsional
  `asWarga` yang hanya mempersempit, sehingga pengurus di mode warga melihat mutasi dan setoran
  rumahnya sendiri seperti warga biasa.
- **Pembayaran iuran oleh akun pengurus**: `kas:pay` tidak lagi menolak peran admin; rumah yang
  tertaut ke akun dipakai, dan akun tanpa rumah tetap ditolak.
- **Umur tidak lagi ditampilkan pada ucapan ulang tahun**: beranda, panel notifikasi, dan daftar
  ulang tahun di halaman Warga hanya menyebut nama, alamat, dan waktunya.

### Ditambahkan

- **Antrean tulis offline**: mutasi produksi yang gagal karena koneksi (atau dipanggil saat offline)
  tidak lagi hilang. `writeQueue` menyimpannya di `localStorage` (`camellians.write-queue.v1`) dan
  memutarnya ulang berurutan saat browser melaporkan online, lewat aksi mentah agar auth dan validasi
  server tetap berlaku. Bar `role="status"` menampilkan jumlahnya (“3 perubahan menunggu dikirim”)
  dengan tombol **Kirim sekarang** saat tersedia. Hanya kegagalan jaringan yang diantrekan: penolakan
  validasi/izin tetap sampai ke form, dan `signOut`, `signInAs`, `changePassword` tidak pernah masuk
  antrean agar kata sandi tidak tersimpan di perangkat.
- **Kunci idempotensi untuk setiap tulisan yang diantrekan**: setiap panggilan mutasi
  produksi membawa `clientKey` (`crypto.randomUUID`) sejak percobaan pertama, dan kunci yang sama
  ikut tersimpan bila panggilan itu gagal karena jaringan. Sembilan mutation yang membuat data baru
  (`kas.create`, `kas.pay`, `waste.createDeposit`, `waste.recordSale`, `info.create`, `agenda.create`,
  `gallery.create`, `polls.create`, `households.save`) mencatat kunci di tabel `clientWrites` dalam
  transaksi yang sama dengan insert-nya; kiriman ulang dengan kunci yang sudah tercatat berhenti tanpa
  membuat baris kedua. Kunci lama dibersihkan setelah 7 hari.
- **Gerbang rilis backend-dulu**: `scripts/check-backend-release.mjs` membaca function spec dari
  deployment dan memastikan sembilan mutation menerima `clientKey` sebelum frontend dibangun
  (`npm run release:check-backend`, `--prod`, atau `--spec <file>` untuk CI offline). Perintah baru:
  `backend:push`, `backend:push:prod`, `release:frontend` (gerbang + build). Deployment preview
  diperiksa dengan `--deployment <nama>`; kunci preview tanpa target ditolak karena `function-spec`
  akan membaca dev dan memberi lulus palsu. Urutan rilis, migrasi tanpa backfill, dan urutan rollback
  dicatat di `docs/RELEASE.md` §7.
- **Keadaan offline yang jujur**: `OfflineNotice` memakai hook `useOnlineStatus` (navigator.onLine +
  event `online`/`offline`) dan tampil sebagai bar `role="status"` di atas konten setiap halaman serta
  di dalam kartu login. Salinannya berbeda: produksi menyatakan perubahan belum terkirim ke server,
  mode preview menyatakan data contoh tetap berjalan dari perangkat. Di produksi, semua mutasi lewat
  `assertOnline()` sehingga form menampilkan pesan koneksi yang bersih, bukan "Failed to fetch".
- **Notice sesi berakhir** di layar login produksi: `AuthGate` mengingat pernah masuk, lalu membedakan
  token kedaluwarsa dari tombol **Keluar** yang ditekan sendiri (`markSignOutRequested`). Predikatnya
  unit-tested.
- **"Lewati ke konten"** di shell portal: stop pertama Tab, tinggi 44px, baru terlihat saat difokuskan,
  dan langsung memfokuskan `<main id="main">` (`tabIndex={-1}`) sehingga enam item navigasi tidak
  perlu dilewati di setiap halaman.
- **Alat ukur kontras berbasis piksel** di `qa/contrast/`: `collect-viewport.js` mencatat kotak teks
  lalu menyembunyikan glyph, dan `sample.mjs` mendekode PNG tanpa dependensi untuk mengomposit tinta
  semi-transparan di atas latar kaca/aurora lalu menghitung rasio WCAG. Dipakai untuk menghasilkan
  laporan 48 label.

### Diubah (tampilan login)

- **Layar masuk dirombak jadi satu panel merek dan satu permukaan form.** Panel kiri memakai
  eyebrow, judul 46px, satu paragraf 15px, tiga poin berikon (kas, limbah, data rumah), dan baris
  kepercayaan; latar hijau dengan bunga camellia sebagai watermark 7% yang tidak menabrak teks.
  Panel kanan memuat eyebrow “Akun warga”, judul tunggal, lalu kartu form. Sebelumnya ada tiga judul
  bersaing (“Akses warga…”, “Masuk ke portal”, “Sign in to Camellians”) dan kartu di dalam kartu.
- **Clerk memakai bahasa Indonesia** lewat `@clerk/localizations` (`idID`) ditambah empat placeholder
  field yang belum ada di locale itu, jadi tombol dan pesan galat tidak lagi campur bahasa.
- **Kartu Clerk dipadatkan**: header bawaan disembunyikan (judul portal yang jadi H2 tunggal), kartu
  dan footer-nya disatukan oleh satu wrapper bersudut 20px, dan tombol/input 44px mengikuti token
  radius serta gradien tombol utama portal.
- **Kontras diperbaiki**: teks bantuan 12–14px memakai `--text-secondary` (7,5:1) alih-alih muted
  (4,05:1), dan pesan galat Clerk diberi merah `#b3261e` (6,4:1) menggantikan `#ef4444` (3,8:1).
- **Responsif**: dua kolom sampai 1024px, lalu satu kolom dengan panel merek ringkas (judul 28px,
  poin disembunyikan, baris kepercayaan tetap); kartu form menjadi selebar layar dengan padding 16px.
- Potret layar baru: `qa/login-desktop.png`, `qa/login-mobile.png`, `qa/login-error-desktop.png`, `qa/login-production.png`.
- **Catatan rilis**: Vercel production sementara kembali memakai kunci Clerk development karena
  `pk_live_…` menunjuk ke `clerk.camellians.vercel.app` yang tidak dapat diarahkan lewat DNS
  (subdomain `vercel.app` milik Vercel). Instans Clerk production menunggu domain kustom.

### Ditambahkan (login Clerk)

- **Login dipindahkan ke Clerk**: portal memakai `@clerk/react` + `ConvexProviderWithClerk`, dan backend
  memverifikasi JWT Clerk (`convex/auth.config.ts`, `CLERK_JWT_ISSUER_DOMAIN`). Tabel `users`,
  `profiles`, dan seluruh modul domain tetap memakai kunci `userId` lama; identitas Clerk dipetakan
  lewat tabel `clerkUsers` (`subject` → `users`), sehingga riwayat kas, limbah, dan rumah tidak hilang.
  `@convex-dev/auth` beserta route HTTP-nya dihapus.
- **Alur warga: daftar → pilih rumah → pengurus memvalidasi.** Layar pilih rumah muncul tepat setelah
  login pertama, menyebut bahwa pengurus memverifikasi tiap akun, dan berubah menjadi keadaan
  *Menunggu persetujuan pengurus* (dengan tautan "Lihat portal dulu") setelah pengajuan terkirim.
  Query baru `households:myClaim` mencegah warga mengajukan dua kali setelah memuat ulang halaman.
- **Pengurus mengundang warga menjadi pengurus**: halaman Warga menampilkan daftar akun terdaftar dan
  tombol **Jadikan pengurus**; pengajuan rumah tampil di daftar yang sama untuk disetujui/ditolak.
- **Username bebas diubah dan tidak mengikuti email**: kartu Username di Profil menyimpan nama
  tampilan lewat `profiles:updateUsername`, terpisah dari email Clerk dan kata sandi.
- **Kartu akun Clerk di Profil**: tombol **Kelola akun & kata sandi** membuka `userProfile` Clerk,
  jadi ganti kata sandi dan verifikasi email dikelola Clerk, bukan form buatan sendiri.

### Diperbaiki (login Clerk)

- **Portal warga tidak lagi kosong untuk akun non-pengurus**: `profiles:accounts` hanya boleh dipanggil
  pengurus, dan sebelumnya query itu ikut dijalankan untuk semua akun sehingga seluruh portal gagal
  dengan `Aksi ini hanya dapat dilakukan pengurus/admin RW`. Sekarang query di-`skip` untuk warga dan
  tidak menahan layar loading.
- **Profil tanpa email diperbaiki otomatis**: token Clerk perlu klaim `email`/`name` (template `convex`).
  Akun yang profilnya telanjur kosong diisi ulang oleh `profiles:ensure` saat login berikutnya, tanpa
  menimpa nama yang sudah diubah warga.
- **Bottom nav tidak lagi transparan**: bilah navigasi bawah memakai latar solid `#f7fbf6` dengan garis
  atas, tanpa `backdrop-filter`, sehingga konten tidak lagi tembus di belakang ikon dan label.

### Diubah

- **Data panjang tidak lagi menjebol tata letak**: di bawah 760px grid Kabar memakai
  `minmax(0, 1fr)` (bukan `1fr`) dan kartu `min-width: 0`, sehingga satu kartu dengan nama/tautan
  panjang tidak lagi melebarkan seluruh halaman (sebelumnya 538px di 390px, halaman bergeser 173px).
  Nama tanpa spasi membungkus di dalam kartu (`overflow-wrap: anywhere` pada nama anggota), nama di
  topbar dipotong satu baris dengan elipsis 22ch (topbar turun dari 96px ke 77px), dan nama penulis
  kabar berelipsis.
- **Kontras label 12px dibuktikan dan diperbaiki**: tinta sekunder di atas papan (17 deklarasi,
  0,62–0,8 alpha) disatukan ke 0,86 lewat `--papan-muted`, dan `--kertas-muted` menjadi `#6a5d43`.
  Sebelumnya dua label papan gagal (4,21:1 dan 4,28:1); sesudahnya 48/48 label 12px lulus 4,5:1 di
  Kas 1440, Beranda 1440, Beranda 390, dan Limbah 390, terendah 4,92:1.
- **`.stat-row` ringkasan kas memakai `role="group"`** sehingga `aria-label`-nya sah (menghapus satu
  `aria-prohibited-attr` yang tersisa di audit axe).
- **Baris transaksi bisa diketuk**: seluruh baris "Rincian transaksi" di Kas dan baris mutasi rumah
  membuka sheet rincian, bukan hanya ikon mata. Tombol rincian menjadi 44×44 dan tetap `<button>` asli
  (Tab/Enter), dengan lapisan ketuk yang merentang ke seluruh baris; tombol hapus tetap di atasnya dan
  membuka konfirmasi hapus. Di mobile ikon mutasi yang dulu disembunyikan kembali tampil di pojok kartu.
  Kontrol di bawah 32px pada layar Kas turun dari 16 menjadi 1.

- **Sistem visual — tiga bahan sebagai varian `Card`**: `material="kaca" | "kertas" | "papan"`
  (default `kaca`) menghasilkan `.card--<bahan>`. Setiap bahan punya satu blok token di
  `styles-glass.css` (`--kaca-*`, `--kertas-*`, `--papan-*`), sehingga kartu berhenti berubah bahan
  berdasarkan kelas halaman. 20 kartu/panel di Beranda, Kas, dan Limbah kini memilih bahannya sendiri,
  termasuk papan warga dan slip saldo.
- **Skala radius dan huruf dikunci** di `:root`: radius 4 · 8 · 12 · 16 · 20 · 24 · pill dan huruf
  12 · 13 · 14 · 15 · 16 · 18 · 20 · 24 · 28 · 34 · 44 (lantai 12px). Definisi radius yang dulu ditimpa
  per lapisan dihapus. Seluruh 411 deklarasi `font-size` dan 174 `border-radius` memakai token; tidak
  ada nilai px lepas selain `clamp()` judul hero, `50%`, dan sudut `0`.

### Diubah (lanjutan)

- **Grid desktop Beranda tanpa kolom kosong**: kartu "Transaksi terbaru" memakai lebar penuh
  (`.dash-span-3`) sehingga Beranda 1440px terdiri atas tiga baris terisi — grafik + peringkat, buku
  transaksi, lalu Kabar/Agenda/Suara warga. Di bawah 1180px grid dua kolom disusun agar empat
  barisnya penuh, dan satu poling yang tersisa di tab Poling kini selebar kartu (dulu setengah dengan
  ruang kosong di kanan) dengan paragraf dibatasi `62ch`.

- **Angka Warga & Beranda memakai desimal koma dan menyebut satuannya**: `formatNumber` menerima
  jumlah desimal tetap, sehingga rasio "L : P" tampil **1,09** dan rata-rata kependudukan **2,3
  warga / rumah**. KPI "Anak & lansia" dipecah menjadi **7 anak** + **3 lansia**, ringkasan direktori
  menulis **2 rumah kosong**, dan strip Beranda menulis **n iuran menunggu** — tidak ada lagi angka
  tanpa satuan di kedua halaman.

- **Direktori Warga tidak pernah dibuka oleh blok kosong**: blok berisi rumah tampil lebih dulu
  (urut jumlah rumah, lalu abjad), dan blok tanpa rumah dilipat menjadi satu baris lipat
  "n blok belum berpenghuni" yang tetap bisa dibuka untuk menambah rumah. Bila cluster belum punya
  rumah sama sekali, direktori menampilkan keadaan kosong "Belum ada rumah di direktori" dengan
  langkah berikutnya untuk pengurus maupun warga.

- **Satu nama per tujuan**: "Pengaturan"/"Setelan" menjadi **Setelan** di sidebar, topbar, crumb, dan
  judul halaman; halaman **Tabungan** menjadi **Kas & Limbah** dengan rute `/kas-limbah`. Rute lama
  `/tabungan` dan `/pengaturan` tetap bekerja sebagai pengalihan yang mempertahankan query string.
  Label bottom nav memakai "Kas" karena satu tab hanya 63px pada 390px dengan enam tab, sedangkan
  "Kas & Limbah" butuh 76px dan "Pengaturan" 66px.
- Komponen halaman ikut bernama sama: `KasLimbahPage.tsx` dan `SetelanPage.tsx`.
- README, USER-GUIDE, dan UX tidak lagi menjanjikan kartu saldo yang bisa dibalik; teks demo dan
  rujukan antar-halaman memakai nama baru.

### Dihapus

- **CSS mati**: 253 aturan dan 55 bagian selektor yang tidak mungkin cocok lagi (keluarga `flip-*`,
  `hero-*`, `trust-*`, `sheet-*`, `family-*`, `kpi-*`, `pickup-*`, `week-*`, `account-*`, sisa direktori
  lama). Tiga lapisan CSS turun 13.248 → 11.409 baris (−14%); 0 aturan tak terpakai tersisa.
- Token yang tidak pernah dipakai (`--glass`, `--glass-strong`) dan `--font-serif` yang ternyata
  merujuk ke font yang sama.

## [0.4.0] — 23 Oktober 2026

Revisi tampilan dan alur limbah. Masih kandidat preview; backend sudah diuji pada Convex Cloud
development, production belum.

### Ditambahkan

- Dependensi font `@fontsource-variable/plus-jakarta-sans`, dimuat lokal agar PWA tetap
  berfungsi offline.
- **Blok rumah A–K**: pengurus dapat menambah/menghapus blok di Pengaturan; form rumah dan
  direktori memakai daftar blok yang sama.
- **Beberapa akun per rumah**: satu rumah dapat diajukan beberapa akun (mis. pasangan atau anak
  dewasa); pengurus menyetujui tiap akun tanpa melepas akun lain. Rumah terverifikasi tetap dapat
  dipilih dari Profil.
- **Pencatatan kas historis**: tanggal lampau didukung; iuran memakai periode dari tanggal
  transaksi sehingga bulan lama ikut tertutup dan tidak bisa dicatat ganda.
- **Jual limbah** dengan submenu minyak/botol dan nominal otomatis dari harga pengaturan.
- Tombol **kosongkan (X)** yang konsisten pada input teks/angka, muncul saat fokus/hover.

### Diubah

- **Sistem visual 0.5 — glassmorphism**: tipografi Plus Jakarta Sans untuk UI dan judul; latar
  aurora hijau-zaitun, sidebar/topbar/kartu/modal berupa kaca frosted dengan tepi cahaya dan
  bayangan lembut, radius 10–22 px, serta kontrol 38–40 px dengan focus ring yang jelas.
  Browser tanpa `backdrop-filter` memakai permukaan nyaris opak.
- **Beranda** menyapa warga lewat judul tebal (kicker dihapus), panel saldo tetap terbaca di
  atas hijau tua, dan strip statistik memakai pemisah garis, bukan kartu pastel terpisah.
- **Hub Kabar/Tabungan** memakai segmented tab yang lebih tenang; **direktori Warga** menjadi
  satu daftar blok berkelompok; kartu pengajuan kosong lebih ringkas.
- **Login** memakai komposisi dua panel dengan wordmark, judul tebal, dan form tanpa badge
  lingkungan production.
- Nama aplikasi menjadi **Camellians**; seluruh palet, gradien, logo, favicon, dan ikon PNG
  menjadi hijau camellia.
- Halaman **Warga** menjadi akordeon minimalis: hanya blok yang tampil, klik blok membuka rumah,
  klik rumah membuka anggota; statistik kependudukan dipindah ke modal.
- Setoran limbah **langsung tercatat**; filter/kolom/aksi verifikasi dihapus dari halaman dan
  kontrak portal.
- Rincian transaksi kas menjadi hero nominal + chip + meta dua kolom.
- Badge kategori informasi menjadi blok warna solid; badge “Utama” terpisah.
- Data keluarga memakai kartu ringkas: nama, lahir/kelamin/hubungan, kendaraan di disclosure.

### Diperbaiki

- **Pendaftaran akun pertama** tidak lagi berakhir dengan layar kosong: query domain baru
  dipasang setelah profil warga selesai dibuat.
- **Pesan error Convex** dibersihkan sebelum tampil di form, tanpa header request atau stack trace.
- Typecheck Convex lolos (narrowing `householdId` di `waste:deposits`, tipe Node untuk auth).
- Ikon pencarian tertutup wrapper input pada toolbar.
- Tombol aksi halaman menumpuk selebar layar di mobile; kini dua kolom.
- Cache service worker dinaikkan ke `camellians-v2` agar favicon/manifest baru dipakai.

### Catatan

- Backend dimigrasikan dari deployment anonim lokal ke **Convex Cloud development**
  (`camellians` / `sensible-turtle-303`). Schema dan auth di-push ulang; data dimulai bersih.
- Production deployment belum dibuat. `SITE_URL` dev masih origin lokal.

## [0.3.0] — 23 Oktober 2026

Revisi produk dan rebrand menjadi **Camellian**. Masih kandidat preview; backend Convex belum
diuji pada deployment nyata.

### Ditambahkan

- **Pengaturan cluster** (khusus pengurus) untuk nominal iuran bulanan, tarif minyak jelantah per
  liter, tarif botol per kilogram, dan pilihan ikon aplikasi.
- **Pendaftaran rumah mandiri:** pengurus menambahkan rumah dengan blok + nomor; warga memilih
  rumahnya saat daftar, lalu pengurus menyetujui di halaman Warga atau Profil.
- **Bayar iuran dari portal:** warga mencatat pembayaran, pengurus memverifikasi; transaksi kas
  tercatat otomatis saat disetujui.
- Setoran limbah menerima **minyak jelantah (ml/L)** dan **botol (gr/kg)** dalam satu catatan,
  dengan total kilogram gabungan dan filter jenis.

### Diubah

- Merek dan ikon aplikasi menjadi **Camellian** (bunga camellia) pada header, login, manifest, dan
  favicon.
- Nama pemilik rumah tidak lagi tampil pada peringkat limbah; hanya blok/nomor rumah.
- Mutasi kas dibatasi per rumah untuk akun warga; data keuangan rumah lain tidak dikirim ke klien.
- Profil warga dan pengurus diringkas: kartu kontribusi/statistik yang tidak terpakai dihapus.
- Form kas memakai mata uang tanpa desimal dan referensi bukti yang lebih jelas.

### Dihapus

- Jadwal penjemputan limbah beserta CRUD-nya.
- Kartu kontribusi dan ringkasan ganda pada halaman Profil.

### Diperbaiki

- Layout mobile 390 px: tab Kabar/Tabungan dapat digulir, tabel tidak memotong kolom, tombol aksi
  tidak meluber, dan kartu profil tidak lagi terpotong.
- Form data personal pada Profil kini mengikuti akun aktif saat peran diganti di mode preview;
  sebelumnya isian masih menampilkan data akun warga.

## [0.2.0] — 22 Oktober 2026

Restrukturisasi navigasi dan model data warga. Masih kandidat preview; backend belum diuji.

### Diubah

- Navigasi disederhanakan menjadi **Beranda, Kabar, Tabungan, Warga, Profil** (sidebar dan
  bottom navigation). Menu lama diarahkan ulang ke tab yang sesuai.
- **Kas dan Limbah digabung** ke halaman Tabungan dengan tab; Informasi, Agenda, Galeri, dan
  Poling digabung ke halaman Kabar dengan tab yang tersimpan di URL.
- Semua setoran — kas maupun limbah — kini melekat pada **rumah**, bukan individu. Kas masuk
  wajib memilih rumah pembayar; setoran limbah memakai rumah penyetor.
- Poin limbah dihapus. Rumah diperingkat dari total kilogram setoran terverifikasi.

### Ditambahkan

- **Modul Warga:** direktori rumah yang dapat dicari, kartu anggota keluarga dengan tanggal
  lahir/usia/kategori, statistik rumah, jumlah warga, L/P, anak, dewasa, dan lansia.
- Form pengurus untuk menambah/mengubah rumah beserta anggota, termasuk validasi tanggal lahir.
- **Ucapan ulang tahun otomatis** di beranda serta ringkasan ulang tahun pekan ini.
- **Kartu saldo flip** dengan animasi 3D untuk berganti antara kas RW dan tabungan limbah rumah,
  lengkap dengan peringkat dan perbandingan terhadap rumah tertinggi.
- Statistik kependudukan ringkas pada beranda pengurus.
- Halaman Profil berisi data rumah, kontribusi kas/limbah, peringkat, ulang tahun berikutnya,
  serta uji peran pada mode preview.
- Backend Convex: tabel `households`, `profiles.householdId`, `kas.householdId`, setoran per
  rumah, query direktori, dan CRUD rumah khusus admin.
- Unit test baru untuk usia, statistik kependudukan, ulang tahun lintas tahun, pencarian rumah,
  dan peringkat per rumah.

### Dihapus

- Modul poin limbah (`points.ts`), tarif poin per kilogram, dan tampilan poin pada setoran.
- Menu terpisah Kas, Limbah, Informasi, Agenda, Galeri, dan Poling.

### Catatan

- Backend nyata belum di-deploy; penautan akun warga ke rumah masih manual pada dokumen
  `profiles`.

## [0.1.0] — 22 Oktober 2026

Rilis awal kandidat preview Portal Warga RW 07. Belum di-deploy ke production.

### Ditambahkan

- Shell aplikasi responsif dengan sidebar glass, top bar, bottom navigation, dan panel akun.
- **Transparansi kas:** ringkasan saldo/masuk/keluar, filter bulan/jenis/pencarian, tabel
  transaksi dengan referensi bukti, rincian kategori, grafik arus kas enam bulan, serta form
  catat/hapus transaksi khusus admin.
- **Pengumpulan limbah mandiri:** pencatatan setoran per jenis, poin dihitung server setelah
  verifikasi, tabungan sampah warga, filter status, verifikasi/penolakan admin, jadwal
  penjemputan mingguan yang dapat dikelola admin, dan tarif poin per kg.
- **Informasi:** kategori, sematan, pencarian, modal baca, serta CRUD khusus admin.
- **Agenda:** pemisahan mendatang/lampau, RSVP satu per warga, rekap kehadiran dan pendamping,
  serta CRUD admin.
- **Galeri kegiatan:** filter kategori, sampul gradien atau tautan foto, lightbox, CRUD admin.
- **Poling:** pembuatan 2–6 opsi, satu suara per warga, hasil persentase, batas waktu, buka/tutup
  manual, penghapusan beserta suaranya.
- **Autentikasi:** Convex Auth Password untuk production; quick login Warga/Admin untuk preview.
- **Backend Convex:** schema + index, validasi argumen, otorisasi per peran, isolasi setoran
  warga, admin pertama melalui `internalMutation`, serta penegakan satu suara per poling.
- **PWA:** manifest, service worker shell, ikon 192/512, favicon SVG, fallback SPA.
- **Konfigurasi deploy:** `vercel.json`, `netlify.toml`, `.env.example`.
- **Dokumentasi:** README, indeks docs, PRD, arsitektur, UX, rencana, status, QA, release,
  keputusan, panduan pengguna.
- **Tes:** 18 unit test untuk kas, poin limbah (frontend/backend), poling, dan akses.

### Diperbaiki selama pengembangan

- Service worker tidak terdaftar bila event `load` sudah terjadi sebelum modul selesai dimuat.
- Kartu ringkasan meregang mengikuti tinggi grafik pada grid beranda.
- Spasi ganda pada nominal mata uang.
- Validasi suara poling di dalam updater state demo.

### Keamanan

- Peran dan kepemilikan diperiksa pada setiap fungsi Convex; klien tidak dipercaya.
- Tidak ada secret atau kredensial di source; `CONVEX_DEPLOY_KEY` hanya untuk hosting/CI.

### Belum termasuk / diketahui

- Backend belum di-deploy dan belum diuji end-to-end; lihat `docs/QA.md`.
- Unggah foto langsung, notifikasi, chat warga, dan sinkronisasi offline transaksi belum ada.
- Data contoh dibatasi dua record per tabel.
