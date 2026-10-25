# QA Report — Camellians

Tanggal: 23 Oktober 2026
Lingkungan: demo preview (`VITE_APP_MODE=preview`), Chromium via agent-browser
Viewport: 1280×900 dan 390×844
Akun/peran: warga (Andi), pengurus (Ratna), warga baru (Nadia)

## Ringkasan

Alur utama warga dan pengurus berjalan. Tidak ada error konsol atau request 4xx/5xx
selama pengujian. Tidak ada overflow horizontal pada 1280×900 maupun 390×844.

Ditemukan **9 temuan**: 1 P1, 5 P2, 3 P3. Semua temuan berasal dari pengujian UI/data
demo; backend Convex production dan uji dua perangkat nyata belum dijalankan pada sesi ini.

| Prioritas | Jumlah | Tema |
| --- | --- | --- |
| P1 | 1 | Label form hilang pada unggah ikon |
| P2 | 5 | Input desimal, bulan terbayar terpilih, catatan status, format periode, tolak tanpa konfirmasi |
| P3 | 3 | Lokalisasi input native, kepadatan tabel, ARIA pada chip group |

## Yang lolos

### Pemeriksaan otomatis
- `npm run typecheck`: lulus.
- `npm test`: 25/25 lulus.
- Console browser bersih; tidak ada request 4xx/5xx selama sesi.

### Warga
- Masuk sebagai warga, warga baru, dan pengurus dari layar login.
- Beranda, kartu saldo, strip iuran, agenda, kabar, dan navigasi bawah.
- Bayar iuran bulan Agustus: berhasil, status **Menunggu**, saldo belum berubah.
- Pembayaran bulan yang sudah lunas ditolak dengan pesan yang jelas.
- Catat setoran limbah dengan angka bulat; total minyak, botol, dan nilai tabungan langsung berubah.
- Validasi setoran kosong menampilkan pesan yang benar.
- Kabar: modal informasi, RSVP hadir/tidak hadir, album galeri, dan kirim suara poling.
- Direktori: pencarian plat otomatis membuka blok yang tepat, detail rumah, statistik kependudukan.
- Profil: identitas dan form keluarga tampil; pemilihan rumah untuk warga baru mengirim pengajuan.
- Mobile 390×844: beranda, Kabar, Warga, Profil, Tabungan, dan bottom sheet pembayaran tidak overflow;
  bottom nav setinggi 50 px.

### Pengurus
- Navigasi pengurus dan blokir rute: warga yang membuka `/pengaturan` langsung diarahkan ke beranda.
- Antrean verifikasi iuran: verifikasi menambah saldo dan jumlah transaksi; tolak mengubah status ke **Ditolak**.
- Jual limbah: total otomatis (10 kg × Rp2.500 = Rp25.000), tersimpan sebagai pemasukan kas terverifikasi.
- Tambah rumah: duplikat blok+nomor ditolak; rumah baru berhasil ditambahkan.
- Persetujuan pengajuan warga baru: pengajuan Nadia untuk Blok E No. 01 disetujui dan hilang dari antrean.
- Kabar: form tulis informasi terbuka; hapus informasi memakai dialog konfirmasi.
- Pengaturan: iuran/harga, blok, dan ikon tampil; simpan tersedia.
- Audit axe pada Beranda, Tabungan, Warga, Profil, dan Pengaturan: hanya Pengaturan yang memiliki
  pelanggaran WCAG A/AA (lihat ISSUE-001). Halaman lain 0 violation.

## Temuan

### ISSUE-001 — P1 — Input unggah ikon tidak punya label

**Dampak:** pembaca layar tidak dapat mengetahui fungsi input file; axe menandainya
`label` (critical).

**Reproduksi**
1. Masuk sebagai pengurus → **Pengaturan**.
2. Jalankan audit aksesibilitas atau navigasi dengan pembaca layar ke bagian **Ikon aplikasi**.
3. Input `<input type="file" class="file-input">` tidak memiliki label, `aria-label`,
   maupun `aria-labelledby`. Tombol visual “Pilih gambar” bukan label untuk input tersebut.

**Bukti:** [a11y-pengaturan-admin.json](a11y-pengaturan-admin.json),
[27-admin-pengaturan.png](screenshots/27-admin-pengaturan.png)

**Saran:** bungkus input dengan `<label>`, atau tambahkan
`aria-label="Pilih ikon aplikasi"` pada input file dan hubungkan tombol visualnya.

---

### ISSUE-002 — P2 — Nilai desimal liter/kg tidak bisa disimpan

**Dampak:** pengguna tidak dapat mencatat jumlah umum seperti 0,75 L minyak atau 1,2 kg botol.
Input memakai `step="1"`, sehingga browser menolak nilai desimal; aplikasi tidak menampilkan
pesan yang menjelaskan kesalahannya, hanya pesan lama “Isi minimal salah satu…”.

**Reproduksi**
1. Masuk sebagai warga → **Tabungan** → **Tabungan limbah** → **Catat setoran**.
2. Isi minyak `0.75`, ubah satuan menjadi **liter**.
3. Isi botol `1.2`, ubah satuan menjadi **kg**.
4. Klik **Simpan setoran**. Dialog tetap terbuka; browser menampilkan
   “Please enter a valid value. The two nearest valid values are 0 and 1.”

**Bukti:** [08b-after-save.png](screenshots/08b-after-save.png) (pesan native terlihat)
dan [07-warga-setor-modal.png](screenshots/07-warga-setor-modal.png).

**Saran:** gunakan `step="any"` atau `0.01` saat satuan liter/kg, validasi eksplisit
dengan pesan Indonesia, dan konversi nilai saat satuan diganti (mis. 750 ml → 0,75 L),
bukan membiarkan angka yang sama berubah arti.

---

### ISSUE-003 — P2 — Modal pembayaran memilih bulan yang sudah lunas

**Dampak:** pengguna membuka “Bayar bulan lain”, tetapi bulan default adalah
**September 2026 · Terverifikasi**. Menekan “Kirim pembayaran” hanya menghasilkan error
“Iuran bulan ini sudah tercatat lunas.” Bulan yang belum dibayar (Agustus) harus dicari manual.

**Reproduksi**
1. Masuk sebagai warga → **Tabungan** → **Bayar bulan lain**.
2. Perhatikan nilai awal **Bulan iuran**: September 2026 · Terverifikasi.
3. Klik **Kirim pembayaran** → muncul alert “Iuran bulan ini sudah tercatat lunas.”

**Bukti:** [03-warga-bayar-modal.png](screenshots/03-warga-bayar-modal.png),
[04-duplicate-payment.png](screenshots/04-duplicate-payment.png).

**Saran:** pilih otomatis bulan belum dibayar paling awal; nonaktifkan atau tandai
“Lunas” pada opsi yang sudah terverifikasi.

---

### ISSUE-004 — P2 — Catatan transaksi tetap “menunggu verifikasi” setelah status berubah

**Dampak:** setelah pengurus memverifikasi atau menolak pembayaran, kolom keterangan
tetap berbunyi “Dibayar melalui portal, menunggu verifikasi”. Status dan catatan saling
bertentangan, sehingga warga/pengurus bisa salah membaca keadaan pembayaran.

**Reproduksi**
1. Masuk sebagai pengurus → **Tabungan**.
2. Verifikasi pembayaran Blok A No. 12.
3. Baris berubah menjadi **Terverifikasi**, tetapi catatan masih “menunggu verifikasi”.
4. Ulangi dengan **Tolak**: status menjadi **Ditolak**, catatan tetap sama.

**Bukti:** [39-admin-verified-note.png](screenshots/39-admin-verified-note.png),
[38-admin-reject-no-confirm.png](screenshots/38-admin-reject-no-confirm.png).

**Saran:** perbarui/hapus catatan sistem saat status berubah, atau simpan catatan pengguna
terpisah dari pesan status otomatis.

---

### ISSUE-005 — P2 — Periode mentah `2026-10` tampil di keterangan dan label

**Dampak:** teks seperti “Iuran 2026-10 Blok A No. 12” muncul di tabel, kartu mutasi,
dashboard, dan nama tombol aksesibilitas. Halaman lain memakai format manusia
“Iuran Agustus 2026”, jadi istilahnya tidak konsisten dan lebih sulit dipindai.

**Reproduksi**
1. Buka **Tabungan → Kas warga** sebagai warga atau pengurus.
2. Lihat baris Iuran Oktober dan tombol **Rincian**.
3. Ulangi di Beranda bagian **Transaksi terbaru**.

**Bukti:** [02-warga-tabungan.png](screenshots/02-warga-tabungan.png),
[22-admin-tabungan.png](screenshots/22-admin-tabungan.png),
[28-admin-dashboard.png](screenshots/28-admin-dashboard.png).

**Saran:** format `period` menjadi nama bulan + tahun di satu helper dan gunakan
helper itu untuk deskripsi, label tombol, serta data demo.

---

### ISSUE-006 — P2 — Tolak pembayaran langsung dieksekusi tanpa konfirmasi

**Dampak:** ikon silang pada kartu verifikasi langsung menolak pembayaran warga
dan mengubah status permanen. Tidak ada dialog konfirmasi atau undo; risiko salah klik
terutama pada tombol kecil di layar sentuh.

**Reproduksi**
1. Masuk sebagai pengurus → **Tabungan**.
2. Pada **Menunggu verifikasi iuran**, klik ikon **×** di sebelah tombol centang.
3. Status langsung berubah menjadi **Ditolak**; toast “Pembayaran ditolak.” muncul.

**Bukti:** [38-admin-reject-no-confirm.png](screenshots/38-admin-reject-no-confirm.png).

**Saran:** minta konfirmasi sebelum menolak (nama rumah, periode, nominal), atau sediakan
toast dengan tombol **Urungkan** selama beberapa detik.

---

### ISSUE-007 — P3 — Input tanggal dan pesan validasi mengikuti locale Inggris/US

**Dampak:** pada mesin QA, input tanggal menampilkan `10/23/2026`, `05/12/1990`,
dan `Month/Day/Year`, sementara seluruh UI berbahasa Indonesia. Tanggal `05/12` bisa
dibaca sebagai 5 Desember atau 12 Mei. Pesan validasi native juga berbahasa Inggris.

**Reproduksi**
1. **Tabungan → Tabungan limbah → Catat setoran** atau **Jual limbah** sebagai pengurus.
2. Perhatikan urutan tanggal pada input native.
3. Masukkan nilai desimal yang ditolak pada ISSUE-002 untuk melihat pesan Inggris.

**Bukti:** [08b-after-save.png](screenshots/08b-after-save.png),
[24b-admin-jual-limbah-settled.png](screenshots/24b-admin-jual-limbah-settled.png),
[34-warga-mobile-profil.png](screenshots/34-warga-mobile-profil.png).

**Saran:** tambahkan teks tanggal terformat (`23 Okt 2026`) di samping input, atau gunakan
date picker kustom berbahasa Indonesia; tangani pesan validasi dengan pesan sendiri.

---

### ISSUE-008 — P3 — Tabel kas terlalu padat pada lebar desktop

**Dampak:** pada 1280 px, tujuh kolom membuat kolom keterangan hanya selebar ±100 px;
“Iuran 2026-10 Blok A No. 12” membungkus menjadi 3–4 baris dan baris tabel menjadi sangat tinggi.
Pemindaian nominal/status menjadi lambat.

**Reproduksi**
1. Buka **Tabungan → Kas warga** pada 1280×900 sebagai pengurus.
2. Amati kolom **Keterangan** dan **Rumah**.

**Bukti:** [39-admin-verified-note.png](screenshots/39-admin-verified-note.png).

**Saran:** ringkas keterangan (mis. “Iuran Oktober · Blok A No. 12”), gabungkan kategori
ke badge, atau beri lebar minimum pada kolom keterangan dan sembunyikan kolom sekunder
pada layar menengah.

---

### ISSUE-009 — P3 — `aria-label` pada elemen tanpa role

**Dampak:** axe menandai `div.chip-row[aria-label="Blok rumah aktif"]` dengan
`aria-prohibited-attr` (serious, incomplete). Nama grup tidak diumumkan secara konsisten
oleh pembaca layar.

**Reproduksi**
1. Masuk sebagai pengurus → **Pengaturan**.
2. Audit aksesibilitas halaman; lihat elemen `.chip-row`.

**Bukti:** [a11y-pengaturan-admin.json](a11y-pengaturan-admin.json).

**Saran:** ubah menjadi `role="group"` dengan `aria-label`, atau gunakan elemen semantik
(`fieldset`/`legend`) untuk kumpulan blok.

## Keterbatasan pengujian

- Sesi ini memakai **demo preview** (data di memori). Reset halaman/role mengembalikan data
  ke seed; uji multi-pengguna realtime dan backend Convex production tidak dijalankan di sini.
- Kredensial akun Convex Cloud tidak tersedia, jadi alur login production, isolasi data
  antar-rumah, dan realtime tidak diuji ulang pada sesi ini.
- Axe melaporkan 53 node **color-contrast incomplete** pada Pengaturan karena latar gradien
  kaca; ini bukan pelanggaran otomatis, tetapi perlu audit kontras manual pada glassmorphism.
- Perangkat fisik, keyboard mobile, dan pembaca layar nyata belum diuji.
- Role switch demo mengembalikan data ke seed; ini perilaku preview yang sudah didokumentasikan,
  bukan bug production.

## Rekomendasi langkah berikutnya

1. **Perbaiki input desimal limbah** (P2, cepat): `step` desimal untuk liter/kg, konversi saat
   satuan berganti, dan pesan validasi Indonesia. Tambahkan unit test untuk 0,75 L dan 1,2 kg.
2. **Normalisasi label periode** (P2): satu formatter `Oktober 2026` untuk deskripsi transaksi,
   tombol rincian, dashboard, dan data demo.
3. **Perbaiki modal pembayaran** (P2): pilih bulan belum dibayar, nonaktifkan bulan lunas.
4. **Rapikan siklus status pembayaran** (P2): perbarui catatan saat verifikasi/tolak dan
   tambahkan konfirmasi/undo untuk penolakan.
5. **Tutup temuan aksesibilitas** (P1/P3): label input ikon, role pada chip group, target
   sentuh tolak minimal 44 px, lalu jalankan axe ulang dan audit kontras manual pada kaca.
6. **Uji production Convex** setelah perbaikan: login/daftar, verifikasi lintas akun,
   isolasi mutasi, dan realtime dengan dua sesi.
7. **Tambahkan smoke test otomatis** untuk alur warga (bayar, setor) dan pengurus
   (verifikasi/tolak, jual limbah, setujui pengajuan) agar regresi UI berikutnya cepat tertangkap.
