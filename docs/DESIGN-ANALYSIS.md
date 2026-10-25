# Analisis Desain — Camellians

RYUX **Analyze** (apa yang ada) + **Critique** (apa yang harus diubah lebih dulu).
Tanggal: 24 Oktober 2026 · Lingkup: seluruh portal (6 rute, 12 permukaan) · Sifat: analisis baca-saja; C-02 dan C-03 sudah dikerjakan 25 Oktober 2026 (lihat §11).

## 0. Konteks (dari DESIGN.md)

DESIGN.md baru terisi 4 dari 9 kolom. Yang bisa dipakai sebagai frame:

| Kolom | Isi | Dampak pada penilaian |
| --- | --- | --- |
| Product | *(kosong)* | Tujuan per layar diambil dari kode, README, dan UI |
| Current work | A redesign | Temuan dinilai sebagai arah redesign, bukan audit rilis |
| Audience | Consumers | Bahasa dan kepadatan dinilai untuk warga umum, bukan operator terlatih |
| Market and locale | Indonesia (id-ID, IDR) | Format uang, tanggal, desimal, dan istilah dinilai terhadap id-ID |
| Constraints | Web and mobile | 1440×900 dan 390×844 sama-sama dianggap permukaan utama |
| Design intent | Understand their status at a glance | Kriteria #1: status rumah harus terbaca sekali lihat |
| UX direction | Fast for people who use it often | Kriteria #2: tugas berulang (bayar iuran, setor limbah) harus sedikit langkah |
| UI direction / Motion | *(kosong)* | Karakter visual disimpulkan dari hasil render; dicatat sebagai asumsi |

Assumptions (tertulis, bukan fakta): mayoritas warga memakai ponsel; pengurus memakai desktop; "status" yang dimaksud adalah iuran bulan ini + saldo kas + nilai limbah rumah.
Unknown yang memengaruhi keputusan: apakah "Tabungan" dipilih sebagai payung karena alasan produk, apakah lansia (3 dari 23 warga di data contoh) benar-benar memakai aplikasi, dan seberapa sering tiap warga membuka portal.

## 1. Bagaimana ini diambil

- Render Chromium 1440×900 dan 390×844 lewat `agent-browser` terhadap dev server `localhost:5202` (mode preview).
- Permukaan yang ditangkap: Beranda, Kabar (Informasi, Agenda, Galeri, Poling), Tabungan (Kas, Limbah), Warga (+ modal Statistik), Profil (warga, pengurus), Pengaturan (pengurus), layar masuk, modal Catat setoran.
- axe-core 4.10.2 disuntik ke halaman untuk audit otomatis (tag WCAG 2.0/2.1/2.2 A+AA, plus aturan best-practice di desktop).
- Nilai tipografi, ukuran target sentuh, overflow, dan jumlah kelas CSS diukur dari DOM/CSS, bukan diperkirakan.
- Tidak diuji: hover/focus secara visual, pembaca layar nyata, perangkat fisik, Safari/Firefox, mode produksi (Convex + auth), data nyata.

## 2. Inventaris

**Struktur.** Sidebar 252px + topbar di ≥1024px; bottom nav 5 tab (6 untuk pengurus) di bawah itu. Satu `<h1>` per halaman ada di topbar; konten memakai `<h2>/<h3>`. Lebar konten terukur 1160px. Tiap halaman adalah tumpukan kartu vertikal (`stack`), bukan grid dashboard.

**Navigasi.** Beranda · Kabar · Tabungan · Warga · Profil (+ Pengaturan untuk pengurus). Enam rute lama tetap hidup sebagai redirect (`/kas`, `/limbah`, `/informasi`, `/agenda`, `/galeri`, `/poling`).

**Komponen (±20 primitif).** Button (3 varian × 2 ukuran), IconButton, Badge (5 tone), Card + CardHead, EmptyState, Field, Input, Select, Textarea, Progress, Avatar, Segmented, Modal (punya focus trap, Escape, restore focus, `aria-modal`), DateTile, Toast, ConfirmDialog, NotificationBell, BrandMark, CashFlowChart.

**State yang terlihat.** Kosong (≥10 pesan "Belum ada…"), terisi, disabled, loading pada tombol simpan, error inline pada form, dialog konfirmasi untuk hapus/tolak, bottom-sheet modal statistik di 390px, dan sheet transaksi. Yang tidak ada di seluruh aplikasi: undo setelah hapus, mode gelap, dan status "offline"/kegagalan jaringan selain pesan error generik.

**Tipografi (terukur).**
- `--font` dan `--font-display` = **Plus Jakarta Sans Variable** (di-bundle lokal lewat `@fontsource-variable/plus-jakarta-sans`), jatuh ke `ui-sans-serif`/`system-ui`. Identitas huruf portabel; `styles.css` masih menyebut Segoe lebih dulu tetapi ditimpa lapisan modern.
- Base body 15px/24, weight 450, `letter-spacing: -0.09px`. Topbar `h1` 23px/700, judul kartu 18,5px/650, KPI 24px/650, hero 44px (desktop) dan 31px (390px).
- Beranda desktop memakai **17 ukuran huruf berbeda**; **72 dari 134 simpul teks (54%) ≤11,5px**. Di 390px angkanya **83 dari 134 (62%)**, termasuk 19 label 9,5px dan 8 label 10px.
- Skala yang dipakai mengandung pecahan setengah piksel (9,5 · 10,5 · 11,5 · 12,5 · 13,5 · 18,5), bukan langkah token.
- Ada token `--font-serif` yang nilainya `var(--font)` — permukaan kertas tidak pernah mendapat suara serif.

**Warna dan permukaan (terukur).** Tiga bahan, didefinisikan di komentar CSS: `papan` (hijau pekat, gradien #1f6044→#194530), `kertas` (#fbf7ee, garis #78623e@18%, tinta #24301f), `kaca` (putih 42–74% + `backdrop-filter: blur(22–26px)`). Aksen amber #d9a441 dan terakota untuk peringatan/pengeluaran. Latar halaman: aurora hijau-krem dengan empat radial-gradient `background-attachment: fixed`.

**Radius, bayangan, breakpoint, gerak (terukur).** 12 nilai radius berbeda (5,6,7,8,9,10,11,12,16,18,20,999) padahal token hanya menyediakan 5 — dan nilai tokennya sendiri didefinisikan ulang per lapisan (6/8/12/16/22 di `styles.css`, 4/6/10/12/16 di `styles-modern.css`). **20 breakpoint** berbeda (termasuk 359, 380, 460, 520, 560, 640, 780, 900, 980, 1160, 1180, 1280, 1400) dengan tiga yang dominan (420×8, 760×11, 1024×8). 10 `@keyframes`, 45 transisi dengan durasi 0,12–0,66 detik tanpa token durasi; `prefers-reduced-motion` ditangani di 5 tempat.

**Ukuran sistem (terukur).** 13.200 baris CSS di tiga lapisan (`styles.css` 7.788 → `styles-modern.css` 1.813 → `styles-glass.css` 3.599, dimuat berurutan). 211 selektor didefinisikan di lebih dari satu file (`.sidebar`, `.brand`, `.nav-item` masing-masing tiga kali). **±150 kelas CSS tidak dipakai** di TSX, termasuk seluruh keluarga `flip-*`, `hero-balance*`, `trust-*`, `sheet-*`, `family-*`, `cover-*`.

**Aksesibilitas (terukur).** axe: **0 pelanggaran** WCAG A/AA di Beranda, Kabar, Tabungan (kas & limbah), Warga, Profil pada 390px, dan 0 pelanggaran best-practice pada 1440px kecuali satu `aria-prohibited-attr` (`.stat-row` diberi `aria-label` tanpa `role`). Namun **55–144 simpul teks per halaman masuk kategori `incomplete` untuk kontras** karena latarnya gradien/transparan — "0 violation" di sini bukan bukti kontras aman. Saat itu belum ada tautan "lewati ke konten" dan `.stat-row` memakai `aria-label` tanpa `role`; keduanya diperbaiki 25 Oktober (C-09/C-10). Target sentuh tombol rincian 30×30px dan **16 kontrol di bawah 32px** dari 41 di layar kas 390px juga sudah dinaikkan (C-09).

**Responsif (terukur).** Tidak ada overflow horizontal di 390px pada 9 permukaan yang diuji (selisih `scrollWidth − clientWidth` = 0). Tabel kas berubah menjadi kartu bertumpuk; modal statistik menjadi bottom sheet; bottom nav pengurus memuat 6 tab dalam 390px tanpa terpotong.

## 3. Bahasa desain yang terbaca

1. **Buku besar warga**: kicker huruf kapital kecil (`PAPAN WARGA`, `BUKU KAS`, `BUKU LIMBAH`), judul tebal rapat, garis tipis seperti kertas buku, angka rata kanan. Muncul di Beranda dan Tabungan — ini yang paling khas.
2. **Tiga bahan**: papan hijau untuk "status besar", kertas krem untuk isi, kaca untuk shell. Konsepnya konsisten secara niat, tetapi diterapkan lewat kelas halaman (`.home`, `.ledger-page`), sehingga `Card` yang sama bisa kertas di Kabar dan kaca di Profil.
3. **Miniatur**: label, meta, dan keterangan hampir seluruhnya 9,5–12,5px. Kesan rapi dan padat di desktop, tetapi menjadi beban baca di ponsel.
4. **Aksen hangat**: amber untuk titik kicker, ulang tahun, dan peringkat; terakota untuk pengeluaran. Satu-satunya tempat warna keluar dari hijau-krem, dan dipakai konsisten.
5. **Gerak tenang**: transisi 0,14–0,18 detik, tanpa animasi dekoratif; hanya hover, buka-tutup, dan modal.

## 4. Design Read

| Dimensi | Nilai | Alasan (satu kalimat) |
| --- | --- | --- |
| Clarity | Adequate | Beranda jelas "rumah saya", tetapi Tabungan memayungi dua model uang berbeda (kas bersama vs tabungan pribadi). |
| Hierarchy | Adequate | Hero papan kuat, lalu datar: 17 ukuran huruf dan strip status yang langsung diulang baris KPI di bawahnya. |
| Coherence | Weak | Tiga bahan dipakai tidak merata; kartu identitas Profil kaca putih berdiri di samping kartu kertas, input-nya masih putih polos, dan tujuan yang sama bernama "Pengaturan" di sidebar tapi "Setelan" di bottom nav. |
| Density | Weak | Di 390px halaman Kas menjadi satu gulungan ±7.000px dengan 15 baris transaksi terbuka; di desktop kepadatannya justru pas. |
| Confidence | Strong | Nominal, status verifikasi, harga, dan asal angka ditulis eksplisit; ada bagian "Prinsip transparansi" dan bukti catatan. |
| Efficiency | Adequate | Navigasi pendek, tetapi CTA utama tidak membuka tugasnya, dan tidak ada default bulan/pilihan terakhir. |
| Specificity | Strong | Metafora buku besar, ikon kamelia, peringkat limbah per rumah — swap test ke aplikasi lain gagal. |
| Recoverability | Adequate | Konfirmasi hapus/tolak ada, Escape dan focus trap bekerja, tetapi tidak ada undo. |
| Accessibility | Adequate | axe bersih dan modal tertata; kontras belum terbukti pada latar transparan, target 30px, tanpa skip link. |

**Verdict:** identitas dan kejujuran angkanya kuat, tetapi prinsip "paham status sekali lihat" kalah oleh pengulangan fakta dan huruf miniatur, dan prinsip "cepat untuk pengguna rutin" kalah karena CTA utama hanya membawa ke halaman, bukan ke tugasnya.

## 5. Temuan

### C-01 · severity 3 · Product/UX · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** CTA utama berbunyi kerja ("Bayar iuran", "Setor limbah") tetapi hanya berpindah halaman.
**Bukti:** `Dashboard.tsx:157` dan `:889` menuju `/tabungan?tab=kas` / `?tab=limbah`; `KasPage` tidak membaca query apa pun, jadi sheet pembayaran tidak terbuka. Di 390px tombol bayar berada dua layar ke bawah.
**Dampak:** tugas bulanan yang paling sering diulang butuh 2–3 ketukan tambahan setelah pengguna merasa sudah menekan "Bayar".
**Rekomendasi:** dukung `?bayar=iuran` dan `?setor=limbah` untuk membuka sheet saat tiba (atau buka sheet langsung dari Beranda); pertahankan tombol yang sama di halaman tujuan.
**Verifikasi:** satu ketukan dari Beranda → sheet pembayaran/setoran terlihat; tidak perlu menggulir.

### C-02 · severity 3 · UX · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** fakta status yang sama muncul dua kali berturut-turut dalam satu layar.
**Bukti:** Beranda desktop menampilkan strip "Hari ini" (iuran lunas Rp 80.000 · setoran limbah 4 L / 3,4 kg · agenda 28 Okt), lalu tepat di bawahnya baris empat kartu KPI yang mengulang keempat fakta itu (Iuran Oktober 2026 Lunas Rp 80.000 · Minyak 18 L · Botol 26 kg · Agenda 1 kegiatan). Saldo juga muncul dua kali: di kartu "Saldo kas warga" dan di catatan kaki grafik ("Saldo saat ini Rp 602.000 dari 14 transaksi terverifikasi"). Di Kas, total masuk/keluar muncul di bar "Arus kas" dan lagi di kepala "Rincian transaksi" ("masuk Rp1.737.000 · keluar Rp1.135.000").
**Dampak:** "status sekali lihat" gagal — pengguna harus memutuskan baris mana yang berlaku, dan layar jadi lebih panjang dari yang diperlukan.
**Rekomendasi:** satu permukaan status per fakta. Gabungkan strip "Hari ini" dan baris KPI menjadi satu strip empat kolom; buang catatan saldo di kaki grafik (grafiknya sudah punya judul dan legenda), dan sisakan total masuk/keluar di satu tempat.
**Verifikasi:** saldo hanya muncul sekali di Beranda (`Rp 602.000` = 1), baris KPI hilang, dan tidak ada item strip yang terpotong.

### C-03 · severity 3 · UI/Tipografi · Confidence High · Measured · **sudah diperbaiki**
**Temuan:** hampir seluruh teks sekunder berukuran 9,5–12,5px; tidak ada skala.
**Bukti:** 17 ukuran di Beranda desktop, 54% simpul ≤11,5px; di 390px 62% (83/134), 19 di antaranya 9,5px. Di CSS, ukuran 11,5px muncul 63 kali, 12,5px 60 kali, 10,5px 53 kali.
**Dampak:** label status, meta rumah, dan satuan limbah sulit dibaca di ponsel, terutama di luar ruangan dan oleh warga lansia (3 dari 23 di data contoh).
**Rekomendasi:** satu skala 7 langkah (12 · 13 · 15 · 18 · 22 · 30 · 44) dengan lantai 12px untuk label; naikkan body kecil ke 13px dan jarak barisnya; sesuaikan padding kartu setelahnya.
**Verifikasi:** ukur ulang: tidak ada teks <12px, ukuran berbeda per layar ≤8.

### C-04 · severity 2 · UX/Forms · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** kartu "Anggota keluarga" selalu berupa formulir edit untuk semua anggota sekaligus (4 anggota × 3 isian = 12 input terbuka), tanpa mode baca.
**Bukti:** tangkapan 390px dan 1440px; setiap baris berisi isian tanggal, jenis kelamin, hubungan, dan tombol hapus. Tidak ada tombol "Ubah" per anggota.
**Dampak:** memeriksa data keluarga menjadi pekerjaan memindai formulir; salah ketik langsung mengubah state, dan pengguna tidak tahu apakah perubahan sudah tersimpan (satu tombol "Simpan anggota" untuk semuanya).
**Rekomendasi:** pakai pola yang baru dipakai untuk kata sandi — baris baca ringkas + CTA "Ubah" per anggota, formulir hanya saat mengedit, satu simpan per anggota.
**Verifikasi:** tinggi kartu keluarga turun ≥40% dan jumlah input terbuka = 0 pada kondisi awal.

### C-05 · severity 2 · UX/Konten · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** dua nama untuk satu tujuan, dan satu nama untuk dua konsep uang.
**Bukti:** `nav.ts` memberi `label: "Pengaturan"` dan `shortLabel: "Setelan"`; halaman yang sama juga berjudul "Pengaturan". Item "Tabungan" berisi kas bersama (iuran warga) dan tabungan pribadi hasil limbah, dan deskripsinya sendiri harus menyebut tiga hal: "Kas warga, iuran, dan tabungan minyak & botol".
**Dampak:** pengguna yang mendengar "Setelan" dari orang lain tidak menemukannya di sidebar; pengguna baru mengira kas RT adalah tabungan pribadi.
**Rekomendasi:** satu nama per tujuan ("Pengaturan" di kedua tempat), dan beri nama halaman uang sesuai isinya — mis. "Kas & Limbah" dengan tab "Kas warga" / "Tabungan limbah" yang sudah ada.
**Verifikasi:** label sidebar = label bottom nav = judul halaman untuk keenam tujuan.

### C-06 · severity 2 · Design system · Confidence High · Measured · **sudah diperbaiki**
**Temuan:** sistem bahan dan token hanya hidup di CSS, bukan di DESIGN.md, dan sudah mulai menyimpang.
**Bukti:** tiga bahan didefinisikan di komentar `styles-glass.css:618`; DESIGN.md kosong untuk UI/motion. 12 radius vs 5 token; 20 breakpoint; 13.200 baris CSS; 211 selektor ganda; ±150 kelas mati; `--font-serif: var(--font)`; permukaan kertas/hijau dipilih lewat kelas halaman sehingga `Card` yang sama berubah bahan antarhalaman.
**Dampak:** setiap layar baru harus memutuskan ulang bahan dan ukuran; penyimpangan sudah terlihat (identitas Profil kaca putih, input putih polos di dalam kartu kertas).
**Rekomendasi:** angkat tiga bahan menjadi prop/varian `Card` (papan · kertas · kaca), kunci 6 radius dan satu skala huruf di `:root`, hapus keluarga CSS mati, lalu tulis "UI direction" di DESIGN.md dari §3 dokumen ini.
**Verifikasi:** tidak ada warna literal di komponen; jumlah kelas tak terpakai <20; DESIGN.md terisi 9/9.

### C-07 · severity 2 · Konten/lokalisasi · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** beberapa angka dan label keluar dari id-ID atau kehilangan satuannya.
**Bukti:** "Rasio L : P **1.09**" (`WargaPage.tsx:499`, `toFixed`) dan rata-rata "**2.3** warga/rumah" (`Dashboard.tsx:514`) memakai titik desimal, sementara `formatNumber` di seluruh aplikasi memakai koma. "**2 kosong**" (`WargaPage.tsx:190`) menghitung rumah, tetapi diletakkan setelah "11 blok" sehingga terbaca "2 blok kosong". "Anak & lansia **7 / 3**" tidak berlabel. Input tanggal asli menampilkan `10/24/2026` di mesin ini (tergantung locale peramban).
**Dampak:** pembaca Indonesia membaca "1.09" sebagai seribu Sembilan; angka tanpa satuan memaksa menebak.
**Rekomendasi:** pakai `formatNumber` untuk rasio (atau satu desimal), tulis "2 rumah kosong", pecah KPI menjadi "Anak 7" dan "Lansia 3", dan tambahkan petunjuk format tanggal.
**Verifikasi:** cari `.toFixed(` di luar `format.ts` = 0; semua label angka menyebut satuannya.
**Perbaikan (25 Oktober):** `formatNumber(value, fractionDigits?)` kini menerima jumlah desimal tetap sehingga rasio dan rata-rata memakai koma id-ID — "Rasio L : P **1,09**" dan "**2,3** warga / rumah". KPI "Anak & lansia 7 / 3" dipecah menjadi nilai **7 anak** dengan kaki **3 lansia**; ringkasan direktori menulis "**2 rumah kosong**" (bukan "2 kosong" setelah "11 blok"), dan baris "n menunggu" di Beranda menjadi "**n iuran menunggu**". Semua hitungan lain di kedua halaman (klaim, hasil pencarian, blok, anggota, transaksi) lewat `formatNumber` agar pemisah ribuan konsisten. Hasil pencarian: `toFixed(` di luar `format.ts` = **0**; tidak ada label angka tanpa satuan di Warga dan Beranda. Diukur di 390×844: tiga kartu statistik 120–137px, keempatnya satu baris tanpa overflow, "warga / rumah" satu baris (79px, 12px). Input tanggal native (`dd/mm/yyyy` mengikuti locale peramban) tetap di luar lingkup dua halaman ini.

### C-08 · severity 2 · UX/IA · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** direktori Warga menampilkan 11 blok dengan bobot sama, 6 di antaranya kosong.
**Bukti:** akordeon A–K urut abjad; di 390px judul + tombol + 11 baris memakan ±700px sebelum rumah pertama muncul.
**Dampak:** pengguna yang mencari tetangga harus menggulir melewati blok yang tidak berisi siapa pun; statistik "2 kosong" jadi satu-satunya petunjuk.
**Rekomendasi:** urutkan blok berdasarkan jumlah rumah, atau lipat blok kosong ke satu baris "6 blok belum berpenghuni"; alternatifnya tampilkan blok sebagai grid chip.
**Verifikasi:** rumah pertama terlihat tanpa menggulir di 390px.
**Perbaikan (25 Oktober):** blok berisi rumah tampil lebih dulu (urut jumlah rumah, lalu abjad); enam blok kosong dilipat menjadi satu baris lipat "6 blok belum berpenghuni" yang tetap dapat dibuka untuk menambah rumah. Direktori tanpa rumah sama sekali tidak lagi menampilkan 11 baris kosong, melainkan satu keadaan kosong yang menjelaskan siapa yang harus bertindak. Terukur di 390×844: rumah pertama (Blok A, 2 rumah · 7 warga) di y = 322px, tinggi header aplikasi 154px, jadi terlihat tanpa menggulir; 0 blok berisi "0 rumah" di daftar utama; pencarian menyembunyikan baris blok kosong. Keadaan kosong diperiksa dengan seed sementara: judul "Belum ada rumah di direktori" dan salinan khusus pengurus/warga.

### C-09 · severity 2 · Interaction/A11y · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** baris transaksi tidak dapat diketuk; rincian hanya lewat tombol mata 30×30px.
**Bukti:** `KasPage.tsx:598` — `<tr>` tanpa handler; tombol rincian diukur 30×30px pada 390px, dan 16 dari 41 kontrol di layar kas berada di bawah 32px.
**Dampak:** di ponsel, menyentuh baris (perilaku yang diharapkan) tidak terjadi apa-apa; target 30px berada di bawah kenyamanan 44px meski masih lolos minimum WCAG 22px.
**Rekomendasi:** jadikan seluruh baris tombol/link ke sheet rincian, pertahankan ikon sebagai penanda, dan naikkan target ke ≥44px.
**Verifikasi:** ketuk di tengah baris membuka sheet; ukur target ≥44px.
**Perbaikan (25 Oktober):** baris tabel Kas dan baris mutasi rumah memakai `.row-clickable`; tombol
mata menjadi `.row-hit` (44×44) yang tetap `<button>` asli — jadi baris dapat dicapai dengan Tab dan
Enter — dan `::after`-nya direntangkan `inset: 0` terhadap baris yang ber-`position: relative`,
sehingga seluruh baris menjadi target ketuk. Tombol hapus memakai `.row-extra` (`z-index: 2`) agar
tetap di atas lapisan itu dan membuka dialog hapus, bukan rincian. Fokus keyboard menandai baris
lewat `.row-clickable:focus-within` (garis dalam 2px + latar). Di ≤760px ikon aksi tidak lagi 30px
dan ikon mutasi tidak lagi `display: none`; ikon mutasi pindah ke pojok kanan atas kartu dalam grid
`mutation-list` (tanpa tumpang tindih). Terukur di Chromium: kas 1440 tombol 44×44, lapisan menutup
baris 708×152, klik di kolom keterangan/nominal/hapus tepat sasaran; 390 kartu 349×115 seluruhnya
tertahan tombol, mutasi 44×44, tanpa overflow dan tanpa sel bertumpuk. Kontrol di bawah 32px pada
layar kas turun dari 16 menjadi **1** (avatar header 30px, bukan baris transaksi). Diperiksa dengan
peran admin juga: hapus 44×44 membuka konfirmasi hapus, bukan rincian. `npm run typecheck` exit 0,
37/37 tes lulus, `npm run build:demo` sukses (3,9 s), konsol tanpa error.

### C-10 · severity 2 · Accessibility · Confidence High · Terukur · **sudah diperbaiki**
**Temuan:** audit otomatis bersih, tetapi kontras belum benar-benar terbukti.
**Bukti:** 0 pelanggaran WCAG A/AA di 6 permukaan; **55–144 simpul teks per halaman** berstatus `incomplete` untuk `color-contrast` karena latar gradien/transparan. Satu `aria-prohibited-attr`: `<div class="stat-row" aria-label="Ringkasan kas">` tanpa `role`. Tidak ada skip link; `:focus-visible` didefinisikan dua kali di dua file.
**Dampak:** label 9,5–11,5px di atas kaca berisiko gagal 4,5:1 tanpa terdeteksi otomatis; pengguna keyboard harus melewati 6 item navigasi di setiap halaman.
**Rekomendasi:** uji manual kontras label terkecil di atas latar blur (atau beri latar solid pada label), tambahkan `role="group"` pada `.stat-row`, tambahkan "Lewati ke konten", dan satukan definisi focus ring.
**Verifikasi:** laporan kontras manual untuk 10 label terkecil; axe `incomplete` turun <10 per halaman.
**Perbaikan (25 Oktober):** kontras diukur dari piksel, bukan dari `getComputedStyle`. `qa/contrast/`
kini punya tiga bagian: `collect-viewport.js` mencatat kotak setiap simpul teks, lalu menyembunyikan
glyph sehingga tangkapan layar hanya berisi latar hasil komposit (kaca + aurora); `sample.mjs`
mendekode PNG tanpa dependensi, mengambil piksel di pita tengah tiap kotak, mengomposit tinta
semi-transparan (`a·ink + (1−a)·latar`) persis seperti peramban melukisnya, dan menghitung WCAG.
Hasil awal menemukan dua kegagalan pada papan transaksi: "Posisi per 25 Okt 2026" **4,21:1** dan
"18 L minyak · 26 kg botol" **4,28:1** — keduanya 12px bertinta `rgba(236,244,230,0.64)`.
Perbaikan: seluruh tinta sekunder di atas papan (17 deklarasi, 0,62–0,8) disatukan ke **0,86** lewat
token `--papan-muted` + komentar alasan; `--kertas-muted` turun satu langkah `#73654a` → `#6a5d43`
(kartu krem 4,54:1 → 5,14:1). Hierarki di papan tetap dari ukuran, ketebalan, dan letter-spacing,
bukan dari memudarkan teks. Terukur di Chromium setelah perubahan: **48/48 label 12px lulus 4,5:1**
(Kas 1440 12/12, Beranda 1440 12/12, Beranda 390 12/12, Limbah 390 12/12); nilai terendah 4,92:1
("Keluar Rp 1.135.000" di papan 390), tertinggi 12,88:1. `role="group"` ditambahkan ke
`.stat-row` ringkasan kas sehingga `aria-prohibited-attr` hilang. Skip link "Lewati ke konten" kini
stop pertama di `PortalLayout`: 44px, `translateY(-100% − 16px)` sampai difokuskan, `#main` diberi
`tabIndex={-1}`; diuji dengan keyboard — Tab mendarat di tautan, Enter memindahkan fokus ke `<main>`
dan URL menjadi `#main`. (Catatan: dokumen di harness tidak memegang fokus jendela, jadi keadaan
tampil diukur dengan transform reveal diterapkan: 157×44 di (12, 12), elemen teratas di titik itu.)

### C-11 · severity 1 · UI/Layout · Confidence High · Observed · **sudah diperbaiki**
**Temuan:** grid desktop meninggalkan kolom kosong.
**Bukti:** Beranda 1440px: grafik arus kas (2 kolom) + peringkat (1 kolom), lalu baris berikutnya hanya terisi "Agenda mendatang" dan "Suara warga" sehingga kolom ketiga kosong. Di tab Poling, kartu poling hanya selebar setengah dengan ruang kosong besar di kanan.
**Dampak:** halaman terbaca belum selesai dan menggeser keseimbangan visual dari hero yang rapat.
**Rekomendasi:** bentangkan kartu terakhir dua kolom, atau pakai grid 2 kolom di bawah grafik.
**Verifikasi:** tidak ada sel grid kosong pada 1440px di Beranda dan Kabar→Poling.
**Perbaikan (25 Oktober):** kartu **Transaksi terbaru** kini memakai lebar penuh (`.dash-span-3` =
`grid-column: 1 / -1`) sehingga Beranda 1440px menjadi tiga baris penuh: grafik arus kas (2 kolom) +
peringkat (1 kolom), buku transaksi (3 kolom), lalu Kabar, Agenda, dan Suara warga sebagai tiga kolom
sama lebar. Di bawah 1180px grid kembali dua kolom tetapi diatur agar empat barisnya terisi: grafik
menyusut ke satu kolom supaya Peringkat menemaninya, buku transaksi dan kartu terakhir memakai lebar
penuh. Di tab Poling, kartu tunggal (jumlah ganjil) memakai lebar penuh lewat
`.poll-grid > .poll-card:last-child:nth-child(odd)`, dengan `max-width: 62ch` pada paragrafnya agar
barisnya tidak melebar; dua poling tetap tampil dua kolom. Terukur: Beranda 1440 = 728+16+356px
(baris 1), 1100px (baris 2), 356×3px (baris 3), **0 sel kosong**; 1366 sama; 1180/1024/820 = empat
baris penuh (421+421, 857, 421+421, 857); Poling 1440 = kartu 1100px (dulu 542px). Tanpa overflow
horizontal 390–1440px, dan kartu di bawah 760px tidak berubah.

### C-12 · severity 1 · Dokumentasi · Confidence High · Confirmed · **sudah diperbaiki**
**Temuan:** README menjanjikan hal yang sudah tidak ada.
**Bukti:** README menyebut "kartu saldo yang bisa dibalik (kas ↔ limbah) dengan animasi flip"; tidak ada satu pun `flip` di TSX, tetapi ±20 kelas `flip-*` masih ada di CSS. Kartu itu kini berupa tab `papan-summary-tab`.
**Dampak:** kontributor berikutnya mencari komponen yang tidak ada, dan CSS mati menambah beban saat redesign.
**Rekomendasi:** perbarui README dan hapus keluarga `flip-*`.
**Verifikasi:** `grep -r flip src` = 0 di TSX dan CSS.

## 6. Yang bekerja — pertahankan

- **Metafora buku besar** pada papan hero, kicker kapital, angka rata kanan, dan garis kertas: ini yang membuat aplikasi tidak terasa seperti template SaaS.
- **Kejujuran angka**: status verifikasi, asal nominal, harga per liter/kg, dan bagian "Prinsip transparansi" + "Bukti tercatat". Kepercayaan adalah aset produk ini.
- **Modal** yang benar: focus trap, Escape, klik latar, pemulihan fokus, `aria-modal`, dan varian bottom sheet di ponsel.
- **Pola CTA kata sandi** yang baru: satu baris tenang + "Ubah sandi" → formulir. Ini pola yang layak ditiru kartu lain.
- **Kabar sebagai hub** dengan hitungan di tab, dan tab tersimpan di URL.
- **Tidak ada overflow horizontal** di 390px pada 9 permukaan; bottom nav pengurus dengan 6 tab tetap utuh.
- **Empty state** yang spesifik ("Belum ada agenda mendatang"), bukan teks generik.
- **Layar masuk**: tiga jalur peran dengan penjelasan satu baris — jelas dan khas.

## 7. Tidak bisa diverifikasi dari sumber ini

- Kontras label **di atas 12px** dan di atas permukaan lain (mis. sheet modal) belum disampel; yang
diukur adalah label terkecil 12px di empat permukaan (C-10).
- Rendering di Safari/Firefox: huruf sudah di-bundle sehingga metrik stabil, tetapi perilaku layout dan focus ring di sana belum diuji.
- Perilaku pembaca layar pada tabel yang berubah menjadi kartu di 390px.
- Mode produksi (login Convex, isolasi data, realtime) — di luar lingkup desain, sudah dicatat di `docs/QA.md`.
- Apakah pengguna benar-benar memakai "Statistik"/"Ulang tahun" atau hanya pengurus.

## 8. Urutan perbaikan yang disarankan

1. **C-02** hentikan pengulangan fakta di Beranda dan Kas — dampak terbesar pada "status sekali lihat", perubahan paling murah.
2. **C-03** kunci skala huruf dengan lantai 12px; sapu label 9,5–11,5px.
3. **C-01** buat CTA membuka tugasnya (`?bayar=`, `?setor=`) — inti "cepat untuk pengguna rutin".
4. **C-04** ubah kartu keluarga menjadi baca-dulu, ubah-saat-perlu.
5. ~~**C-09** baris transaksi dapat diketuk, target ≥44px~~ — selesai 25 Oktober (§11).
6. ~~**C-10** `role` pada ringkasan, skip link, dan kontras label terkecil di atas kaca~~ — selesai
   25 Oktober (§11); 48/48 label 12px lulus 4,5:1.
7. ~~**C-06** angkat tiga bahan + skala ke token, lalu hapus CSS mati~~ — selesai 25 Oktober (§11).
8. ~~**C-05 / C-07 / C-08 / C-11 / C-12** nama, angka, urutan blok, grid desktop, dokumentasi~~ —
   selesai 25 Oktober (§11). Semua temuan C-01…C-12 tertutup.

## 9. Delivery Gate

```
PRODUCT        PASS  · CTA kini membuka formulirnya (C-01 beres)                   · evidence Strong
UX             PASS  · direktori membuka dengan rumah, blok kosong dilipat (C-08 beres) · evidence Strong
CONTENT        PASS  · desimal koma, satuan tertulis, "2 rumah kosong", "7 anak / 3 lansia" (C-07 beres) · evidence Strong
UI             PASS  · skala huruf terkunci (C-03) dan grid desktop penuh (C-11) · evidence Strong
               point of view: buku besar warga · signature: papan hijau + kertas krem + kicker kapital · illustration style: none
DESIGN SYSTEM  PASS  · tiga bahan = varian Card, skala radius/huruf terkunci, 0 kelas mati · evidence Strong
ACCESSIBILITY  PASS  · 48/48 label 12px ≥4,5:1 diukur dari piksel (C-10), role/aria bersih, skip link · evidence Strong
RESPONSIVE     PASS  · 1440 & 390, 9 permukaan, overflow 0, tabel→kartu, modal→sheet · evidence Strong
EDGE CASES     PASS (offline/data) · bar offline + antrean tulis, 20 kombinasi rute×lebar tanpa overflow · sesi habis: unit test, belum end-to-end
CODE QUALITY   PASS  · typecheck, 43/43 tes, build:demo & build production lulus
VISUAL QA      PASS  · 19 tangkapan Chromium 1440×900 & 390×844 (agent-browser), state terisi + 2 modal
ANTI-SLOP      PASS  · tidak ada angka, orang, atau urgensi palsu; data contoh ditandai "Mode Preview"
FINAL          PASS  · C-01…C-12 selesai; sisa risiko ada di EDGE CASES, bukan di temuan
```

Catatan kejujuran: PASS berarti kriteria yang diperiksa terpenuhi, bukan bahwa desain sudah baik atau sudah diuji ke pengguna. Belum ada uji pengguna; temuan C-01, C-04, dan C-08 adalah yang paling perlu diuji (5 peserta per kelompok cukup).

## 10. Lampiran tangkapan

Desktop 1440×900 (12): `qa/analysis/desk-beranda.png`, `desk-kabar.png`, `desk-kabar_tab_agenda.png`, `desk-kabar_tab_galeri.png`, `desk-kabar_tab_poling.png`, `desk-tabungan_tab_kas.png`, `desk-tabungan_tab_limbah.png`, `desk-warga.png`, `desk-profil.png`, `desk-pengaturan.png`, `desk-login.png`, `desk-setoran-modal.png`.
Mobile 390×844 (7): `qa/analysis/mob-beranda.png`, `mob-kabar.png`, `mob-tabungan-kas.png`, `mob-warga.png`, `mob-profil.png`, `mob-admin-nav.png`, `mob-statistik.png`.

## 11. Tindak lanjut (25 Oktober 2026)

**C-02 — duplikasi fakta di Beranda.** Baris empat kartu KPI dihapus; strip "Hari ini" menjadi satu-satunya permukaan status (status iuran, limbah bulan ini, agenda terdekat, tanggal). Catatan kaki grafik arus kas tidak lagi mengulang saldo, hanya kalimat transparansi. Label item dipendekkan ("Setoran limbah bulan ini" → "Limbah bulan ini") agar tetap satu baris pada ukuran huruf baru. Hasil: `.kpi-grid` = 0 di DOM; `Rp 602.000` muncul 1× di Beranda; tinggi konten 1973 → 1890px (−4%, karena huruf yang naik menambah tinggi di tempat lain). Bukti: `qa/analysis/after/desk-beranda.png` dan `desk-beranda-admin.png` (strip pengurus juga tanpa potongan).

**C-03 — lantai 12px.** 208 deklarasi `font-size` di bawah 12px dinaikkan ke 12px di tiga lapisan CSS, dengan catatan skala di blok token `styles.css`. Komponen yang terpotong akibat kenaikan itu diperbaiki: label strip Beranda dipendekkan, keterangan merek di sidebar kini membungkus dua baris (`text-wrap: balance`). Hasil terukur: Beranda 10 ukuran berbeda (dari 17), **0 simpul teks <12px** di 6 permukaan × 2 lebar, 0 overflow pada 320/390/1440, bottom nav pengurus 6 tab tanpa terpotong. Bukti: `qa/analysis/after/`.

**C-01 — CTA membuka tugasnya.** Tautan "Bayar iuran" (Beranda, banner pembayaran, aksi cepat ponsel) kini membawa `?bayar=1`; `KasPage` membuka formulir pembayaran saat mount, memilih bulan belum dibayar paling awal (bukan bulan yang sudah lunas), lalu membersihkan parameter sehingga muat ulang tidak membuka ulang. "Setor limbah" membawa `?setor=1` dan langsung membuka formulir setoran dengan rumah terisi. CTA pengurus tetap hanya membuka halaman. Terverifikasi di Chromium: formulir terbuka dalam satu ketukan dengan "Agustus 2026 · Belum dibayar" (bulan berjalan sudah lunas), setelah bulan itu dibayar target pindah ke "Juli 2026"; tautan pengurus mendarat di halaman tanpa dialog.

**C-04 — kartu keluarga baca-dulu.** Setiap anggota kini tampil sebagai baris baca (nama, tanggal lahir, jenis kelamin, hubungan) dengan tombol **Ubah**; hanya satu baris dapat diedit pada satu waktu, dan baris lain menonaktifkan Ubah/Tambah sampai **Simpan** atau **Batal**. Batal mengembalikan nilai tersimpan untuk anggota lama dan membuang baris baru. Menghapus anggota memakai dialog konfirmasi karena langsung tersimpan. Hasil terukur: 0 input di kartu saat kondisi baca; tinggi baris 57–75px di 390px (sebelumnya ±160px); axe 0 pelanggaran pada kondisi baca, edit, dan dialog (390 & 1440); tanpa overflow di 320px; tanpa error atau warning konsol.

**C-06 — tiga bahan jadi varian `Card`, skala dikunci, CSS mati dihapus.** `Card` kini punya prop
`material` (`kaca` default, `kertas`, `papan`); 20 kartu/panel di Beranda, Kas, dan Limbah memakainya
eksplisit, termasuk papan warga dan slip saldo yang tadinya `<div>`/`<article>` bergaya sendiri.
Tiap bahan punya satu blok token (`--kaca-*`, `--kertas-*`, `--papan-*`) dan CSS halaman berhenti
menyetel latar/bingkai/bayangan kartu. Skala radius (4 · 8 · 12 · 16 · 20 · 24 · pill) dan skala huruf
(12 · 13 · 14 · 15 · 16 · 18 · 20 · 24 · 28 · 34 · 44) didefinisikan sekali di `:root`; definisi radius
yang dulu ditimpa di `styles-modern.css` dan `styles-glass.css` dihapus. Terukur: **490 deklarasi
`font-size` px → 411 memakai token, 0 tersisa** (kecuali 5 `clamp()` judul hero); **212 `border-radius`
px → 174 memakai token, 0 tersisa** (kecuali `50%` dan sudut `0`). CSS mati: 253 aturan + 55 bagian
selektor yang tak mungkin cocok, sehingga 13.248 → **11.409 baris (−14%)** dan **0 aturan tak terpakai**
dari 1.714 aturan.

Bukti tanpa regresi: potret `getComputedStyle` 19 properti untuk setiap elemen, 11 permukaan × 2 lebar
(22 potret, 6.366 simpul), dibandingkan sebelum/sesudah. Penghapusan CSS mati: **0 properti berubah**.
Migrasi token: hanya `font-size`, `border-radius`, `line-height`/`letter-spacing` turunannya, dan tinta
kertas `#24301f` pada kartu kertas (sebelumnya hanya di Beranda) — 0 overflow baru, axe 0 pelanggaran.
Alat ukur disimpan di `qa/css-inventory.mjs`, `qa/prune-css.mjs`, `qa/diff-styles.mjs`.

**C-05 — satu nama per tujuan.** Tujuan setelan kini bernama **Setelan** di sidebar, topbar, crumb,
dan judul halaman; "Pengaturan" hilang dari antarmuka dan dari teks rujukan lain ("Periksa harga di
Setelan", "blok yang aktif di Setelan", pesan demo). Halaman uang bernama **Kas & Limbah** dengan rute
`/kas-limbah`, sehingga kata "Tabungan" tidak lagi dipakai untuk seluruh halaman — hanya untuk tab
**Tabungan limbah** di dalamnya. Label pendek bottom nav "Kas" dipilih karena `Kas & Limbah` butuh 76px
sementara satu tab hanya 63px pada 390px dengan enam tab; "Pengaturan" (66px) juga tidak muat,
sehingga satu-satunya nama yang bisa dipakai di semua permukaan adalah "Setelan" (44px). Rute lama
tetap hidup: `/tabungan` → `/kas-limbah` dan
`/pengaturan` → `/setelan`, keduanya mempertahankan query string (`?tab=`, `?bayar=`, `?setor=`).
Terverifikasi: 6 label bottom nav 21–48px di dalam 63px, tinggi bar tetap 63px, overflow 0; sidebar =
topbar = crumb = judul halaman pada keenam tujuan; `/tabungan?tab=limbah` mendarat di tab limbah;
`/kas-limbah?tab=kas&bayar=1` tetap membuka formulir pembayaran; `/pengaturan` sebagai pengurus
mendarat di `/setelan`; warga yang membuka `/setelan` tetap diarahkan ke Beranda.

**C-12 — README yang sudah tidak benar.** Kalimat "kartu saldo yang bisa dibalik … animasi flip"
diganti dengan keadaan sekarang (papan warga, slip saldo, strip "Hari ini"); komentar CSS terakhir
yang menyebut "flip balance" juga dibersihkan, dan `docs/USER-GUIDE.md` tidak lagi menjelaskan kartu
terbalik. `grep -ri flip src` = **0** di TSX, TS, dan CSS.

**C-08 — direktori tidak pernah tampil kosong.** Direktori kini membuka dengan blok yang berisi rumah
(urut jumlah rumah, lalu abjad), bukan dinding blok kosong. Blok tanpa rumah dilipat menjadi satu baris
lipat "6 blok belum berpenghuni" yang tetap dapat dibuka, dan setiap blok di dalamnya menyediakan
"Tambah rumah" bagi pengurus. Bila cluster belum punya rumah sama sekali, 11 baris blok diganti satu
keadaan kosong: "Belum ada rumah di direktori" — pengurus diminta menambah rumah pertama, warga diminta
meminta pengurus mendaftarkan rumahnya. Terukur di 390×844: baris "Blok A · 2 rumah · 7 warga" mulai di
y = 322px (header 154px), jadi rumah pertama terlihat tanpa menggulir; 5 blok berisi rumah + 1 baris
lipat, 0 blok berisi "0 rumah" di daftar utama; pencarian menyembunyikan baris blok kosong ("1 rumah
ditemukan"). Keadaan kosong diperiksa dengan mengosongkan seed sementara, lalu seed dikembalikan.

**C-07 — desimal koma dan satuan tertulis.** `formatNumber` menerima jumlah desimal tetap, jadi
angka pecahan memakai koma seperti bagian aplikasi lain: "Rasio L : P 1,09" (dulu `1.09`) dan
"2,3 warga / rumah" (dulu `2.3`, label "Rata-rata / rumah"). Kartu "Anak & lansia" tidak lagi
menampilkan pasangan "7 / 3" tanpa label: nilainya **7 anak** dan kakinya **3 lansia**. Ringkasan
direktori menulis "2 **rumah** kosong" sehingga tidak lagi terbaca sebagai "2 blok kosong" tepat
setelah "11 blok"; "3 menunggu" di strip Beranda menjadi "3 **iuran** menunggu". Hitungan lain di
kedua halaman (klaim, hasil pencarian, blok, anggota rumah, transaksi) memakai `formatNumber`.
Hasil: `grep toFixed` di luar `format.ts` = 0; 0 label angka tanpa satuan. Di 390×844 keempat kartu
statistik setinggi 120–137px tanpa overflow dan "warga / rumah" tetap satu baris 12px.

**C-09 — baris transaksi bisa diketuk.** Seluruh baris tabel "Rincian transaksi" dan baris "Mutasi
kas rumah saya" kini membuka sheet rincian. Tombol mata menjadi `.row-hit` 44×44 yang tetap `<button>`
asli, sehingga baris tercapai lewat Tab/Enter, sementara `::after`-nya direntangkan ke seluruh baris
(`.row-clickable` ber-`position: relative`) agar ketukan di kolom tanggal, keterangan, atau nominal ikut
membuka rincian. Tombol hapus memakai `.row-extra` (`z-index: 2`) sehingga tetap membuka konfirmasi
hapus, bukan rincian. Fokus keyboard ditandai garis dalam 2px pada baris. Di ≤760px ikon aksi 30px
menjadi 44px dan ikon mutasi yang dulu `display: none` tampil di pojok kanan atas kartu (grid
`mutation-list`, tanpa tumpang tindih). Terukur di Chromium: kas 1440 tombol 44×44 dengan lapisan
708×152; 390 kartu 349×115 seluruhnya tertahan tombol; tanpa overflow di kedua lebar; kontrol di bawah
32px pada layar kas 16 → 1 (avatar header, bukan baris transaksi). Peran admin diuji: hapus 44×44
membuka konfirmasi hapus.

**C-11 — grid desktop tanpa kolom kosong.** Kartu **Transaksi terbaru** kini selebar tiga kolom
(`.dash-span-3` menggantikan `dash-span-2`), jadi Beranda 1440px tidak lagi menyisakan sel kosong: baris
pertama grafik + peringkat, baris kedua buku transaksi penuh, baris ketiga tiga kartu sama lebar. Di
bawah 1180px grid dua kolom disusun ulang agar tetap penuh tanpa memindahkan urutan kartu: grafik
menyusut ke satu kolom (Peringkat menemaninya), buku transaksi dan kartu terakhir memakai lebar penuh.
Di tab Poling, satu kartu yang tersisa memakai lebar penuh dan paragrafnya dibatasi `62ch`; dua poling
tetap dua kolom. Terukur di Chromium: 1440 (0 sel kosong), 1366, 1180, 1024, 820; Poling 1440 kartu
542 → 1100px; tanpa overflow horizontal di 390–1440px; `npm run typecheck` exit 0, 37/37 tes lulus,
`npm run build:demo` sukses, konsol tanpa error.

**C-10 — kontras terbukti, role, dan skip link.** Kontras diukur dari piksel: glyph disembunyikan, latar
hasil komposit kaca + aurora disampel di pita tengah setiap kotak teks, tinta semi-transparan
dikompositkan lebih dulu. Dua label papan gagal sebelum perbaikan (4,21:1 dan 4,28:1 pada 12px), jadi
0,86 menjadi lantai tinta sekunder di atas papan (17 deklarasi disatukan) dan `--kertas-muted` turun ke
`#6a5d43`. Setelah perbaikan **48/48** label 12px lulus 4,5:1 di Kas 1440, Beranda 1440, Beranda 390,
dan Limbah 390; terendah 4,92:1. `.stat-row` ringkasan kas kini `role="group"` (0 `aria-prohibited-attr`),
dan "Lewati ke konten" menjadi stop Tab pertama (44px, langsung memfokuskan `<main>`).

**EDGE CASES — offline, sesi habis, data panjang.** Offline kini punya satu suara di seluruh aplikasi:
bar `role="status"` di atas konten (dan di dalam kartu login) yang muncul dari `navigator.onLine` +
event `online`/`offline`, dengan salinan berbeda untuk preview dan produksi; di produksi semua mutasi
melewati `assertOnline()` dan kegagalan jaringan masuk antrean, sehingga tidak ada isian yang hilang
dan tidak ada pesan "Failed to fetch" yang membingungkan.
Sesi yang hilang dibedakan dari tombol **Keluar** yang ditekan sendiri dan menghasilkan notice di
layar login produksi. Mutasi yang gagal karena koneksi masuk antrean tulis di perangkat dan diputar
ulang saat online (bar biru “n perubahan menunggu dikirim”, 351×62 di 390 dan 1100×43 di 1440),
sehingga isian warga tidak hilang saat sinyal putus. Data panjang diuji dengan nama 56 karakter tanpa spasi, nama pengurus 59
karakter, pengumuman berjudul 118 karakter ditambah URL 96 karakter, agenda, poling, dan kas: 20
kombinasi rute × lebar (390/1440) tanpa overflow horizontal setelah tiga perbaikan — grid Kabar
memakai `minmax(0, 1fr)` + `min-width: 0` (dulu kartu melebar 538px sehingga halaman bergeser 173px
di 390px), nama tanpa spasi membungkus (`overflow-wrap: anywhere`), dan nama di topbar berelipsis
22ch (topbar 96px → 77px).

**Belum dikerjakan:** tidak ada dari daftar C-01…C-12. Yang belum tercakup: notice sesi berakhir belum
dilihat di peramban (butuh Convex production + token kedaluwarsa), pembaca layar nyata, dan rendering
Safari/Firefox.
