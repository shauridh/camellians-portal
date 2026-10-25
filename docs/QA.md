# QA — Camellians

Terakhir diperbarui: 25 Oktober 2026 (waktu lokal mesin) · Pemilik: QA
Kandidat: working tree tanpa commit; build preview & production terakhir lulus.

> **QA ulang glassmorphism (23 Okt 2026):** alur warga, pengurus, dan warga baru diuji di
demo preview pada 1280×900 dan 390×844. Hasil: 9 temuan (1 P1, 5 P2, 3 P3), tanpa error
konsol. Detail, bukti, dan rekomendasi ada di [laporan QA](../qa/report.md). Tabel di bawah
adalah baseline sebelum lapisan glassmorphism dan tetap dipertahankan sebagai riwayat.

> Pemeriksaan mandiri oleh implementer. Backend diuji pada **Convex Cloud development**
> (`camellians` / `sensible-turtle-303`, tim `ridhoshaumil`) dan sebelumnya pada deployment lokal
> anonim. Production deployment, origin HTTPS, dan data nyata belum diuji.

## 1. Ringkasan

| Area | Hasil |
| --- | --- |
| Typecheck & unit test | pass (50/50) |
| Typecheck Convex | pass |
| Build preview & production | pass |
| Alur utama UI (demo) | pass |
| Backend Convex lokal | pass — daftar, login, klaim rumah, iuran lampau |
| Convex Cloud development | pass — daftar, login, klaim + persetujuan, realtime, isolasi mutasi |
| Layout mobile 390×844 | pass (tinjauan visual + DOM) |
| Kontras label 12px | pass — 48/48 ≥4,5:1 diukur dari piksel (TC-36) |
| Keyboard & ARIA | pass — skip link stop pertama, `.stat-row` ber-`role` (TC-36) |
| Offline, sesi habis, data panjang | pass sebagian — UI offline & data panjang diuji di peramban; sesi habis & pengiriman ulang antrean hanya unit test (TC-37…40) |
| PWA | pass — SW `camellians-v2`, manifest & ikon baru |
| Convex Cloud production | not_run |

## 2. Test case

| TC | Skenario | Metode | Hasil |
| --- | --- | --- | --- |
| TC-01 | Typecheck frontend | `npm run typecheck` | **pass** |
| TC-02 | Unit test domain | `npm test` | **pass** (50/50) |
| TC-03 | Build preview | `npm run build:demo` | **pass** |
| TC-04 | Build production | `VITE_APP_MODE=production npm run build` | **pass** — hanya `main.prod` |
| TC-05 | Nama & palet hijau | judul, header, tombol, hero | **pass** — Camellians, `--brand #2f7d5b`, tanpa maroon |
| TC-06 | Ikon hijau | favicon, PNG 192/512, manifest | **pass** — kamelia hijau, tema `#1f6044` |
| TC-07 | Smoke rute | `/`, `/kabar`, `/kas-limbah`, `/warga`, `/profil` | **pass** — tanpa error konsol |
| TC-08 | Blok default A–K | buka `/warga` | **pass** — 5 blok berisi rumah tampil lebih dulu, 6 blok kosong dilipat jadi satu baris; rumah pertama terlihat tanpa menggulir di 390px |
| TC-09 | Tambah blok | Setelan → Tambah blok L → Simpan | **pass** — direktori menjadi 12 blok |
| TC-10 | Akordeon blok → rumah → anggota | klik Blok A lalu rumah | **pass** — 2 rumah, anggota dan usia tampil |
| TC-11 | Pencarian direktori | ketik “Siti” | **pass** — hanya Blok A, 1 rumah, blok terbuka otomatis |
| TC-12 | Statistik kependudukan | tombol Statistik | **pass** — modal rumah/warga/L-P/usia |
| TC-13 | Setoran langsung tercatat | 1 L minyak | **pass** — total 4 L → 5 L, nilai Rp 6.000 |
| TC-14 | Tanpa verifikasi limbah | tabel & toolbar | **pass** — tidak ada kolom/filter/aksi verifikasi |
| TC-15 | Jual limbah minyak | 2 L | **pass** — nominal otomatis Rp 12.000 |
| TC-16 | Jual limbah botol | 3,5 kg | **pass** — nominal otomatis Rp 8.750 |
| TC-17 | Penjualan masuk kas | simpan penjualan | **pass** — kas bertambah Rp 8.750, terverifikasi |
| TC-18 | Tombol kosongkan input | fokus isian teks/angka | **pass** — X mengosongkan nilai; spinner native disembunyikan |
| TC-19 | Rincian transaksi | ikon “Rincian” | **pass** — hero nominal, chip, meta ringkas |
| TC-20 | Badge kategori informasi | tab Informasi + Baca | **pass** — badge blok solid, “Utama” terpisah |
| TC-21 | Data keluarga ringkas | Profil warga | **pass** — kartu ±223 px, kendaraan di disclosure |
| TC-22 | Layout mobile 390×844 | resize + tinjauan | **pass** — tanpa overflow; tombol 2 kolom; blok/rumah rapi |
| TC-23 | PWA | `vite preview` :4173 + curl | **pass** — manifest/SW/ikon 200, cache `camellians-v2` |
| TC-24 | Login/daftar production | Convex Cloud dev + Vite `VITE_APP_MODE=production` | **pass** — daftar, keluar, masuk ulang berhasil; sesi bertahan |
| TC-25 | Auto-claim & persetujuan rumah | daftar memilih Blok A No. 01 → pengurus menyetujui | **pass** — pengajuan muncul, disetujui, profil menampilkan rumah |
| TC-26 | Isolasi data antarpengguna | Blok A membayar iuran; akun Blok B membuka mutasi | **pass** — mutasi privat Blok B tetap 0 catatan; ringkasan kas global menampilkan Rp 80.000 |
| TC-27 | Realtime dua sesi | tab admin memverifikasi iuran; tab warga dibiarkan terbuka | **pass** — saldo dan status warga berubah ke Rp 80.000/“Terverifikasi” tanpa reload |
| TC-28 | Beberapa akun satu rumah | dua akun mendaftar dan memilih Blok A No. 01 | **pass** — keduanya punya `householdId` sama; data rumah tetap satu |
| TC-29 | Iuran bertanggal lampau | iuran 15 Juni 2026, nominal lama Rp 85.000 | **pass** — tersimpan dengan `period: 2026-06`; warga melihatnya; iuran Juni kedua ditolak backend |
| TC-30 | Pesan error backend | ulangi iuran Juni | **pass** — form hanya menampilkan pesan bersih, tanpa header/stack Convex |
| TC-31 | Pendaftaran akun pertama | akun baru tanpa profil | **pass** — gerbang profil mencegah query domain berjalan sebelum `profiles.ensure` selesai |
| TC-32 | Production deployment | `npx convex deploy`, origin HTTPS, `SITE_URL` production | **not_run** — butuh otorisasi & akun hosting |
| TC-33 | Angka & satuan Warga/Beranda | buka statistik Warga dan rekap Beranda (pengurus) di 390×844 | **pass** — rasio "1,09", rata-rata "2,3 warga / rumah", "7 anak" + "3 lansia", "2 rumah kosong", "3 iuran menunggu"; `toFixed` di luar `format.ts` = 0; tanpa overflow |
| TC-34 | Grid desktop Beranda & Poling | ukur kotak kartu di 1440, 1366, 1180, 1024, 820, 390 | **pass** — Beranda: 728+16+356px / 1100px / 356×3px (0 sel kosong), ≤1180px empat baris penuh; poling tunggal 542 → 1100px; tanpa overflow horizontal |
| TC-35 | Baris transaksi dapat diketuk | ketuk kolom tanggal/keterangan/nominal di Kas (1440 & 390), Tab+Enter pada baris, dan tombol hapus sebagai pengurus | **pass** — baris membuka sheet rincian di kedua lebar; target 44×44; ikon mutasi tampil 44×44 di mobile; hapus membuka konfirmasi hapus; kontrol <32px 16 → 1 (avatar header); tanpa overflow |
| TC-36 | Kontras label terkecil, role ringkasan, skip link | sampel 12 label 12px per permukaan (Kas 1440, Beranda 1440, Beranda 390, Limbah 390) dari piksel; Tab dari awal halaman; periksa `role` `.stat-row` | **pass** — 48/48 ≥4,5:1 (terendah 4,92:1); sebelum perbaikan 2 label papan gagal (4,21 dan 4,28); `.stat-row` = `role="group"`, `aria-prohibited-attr` 0; skip link 44px stop Tab pertama dan Enter memfokuskan `<main>` |
| TC-37 | Keadaan offline | matikan koneksi pada 390 & 1440, jelajahi 10 rute, buka login, lalu pulihkan; cek catatan produksi dan pesan simpan | **pass** — bar status `role="status"` muncul di semua rute (390: 351×62 di y=69), teks berbeda untuk preview/produksi, hilang saat `online`; salinan produksi "Perubahan belum terkirim ke server" terverifikasi di bundle production (login dengan `VITE_CONVEX_URL` uji); `assertOnline` menolak mutasi offline dengan pesan bersih (unit test) |
| TC-38 | Sesi berakhir | unit test `shouldAnnounceSessionEnd` + `consumeSignOutRequested`; jalur login production dirender | **parsial** — 6 unit test baru (43 total); login production tampil tanpa notice saat kunjungan pertama. Notice "Sesi Anda berakhir" belum terlihat di peramban karena butuh deployment auth sungguhan (TC-32) |
| TC-39 | Data panjang | isi nama anggota 56 karakter tanpa spasi, nama pengurus 59 karakter, pengumuman (judul 118 + URL 96), agenda (judul + alamat), poling (pertanyaan + opsi), kas (deskripsi + catatan + bukti URL) lalu ukur 10 rute di 390 dan 1440 | **pass** — 0 overflow horizontal di 20 kombinasi rute×lebar; 3 bug diperbaiki: kartu Kabar melebar 538px (grid `1fr` → `minmax(0,1fr)` + `min-width: 0`), nama tanpa spasi terpotong (wrap `anywhere`), topbar naik ke 96px karena nama panjang (ellipsis 22ch) |
| TC-40 | Antrean tulis offline | 7 unit test antrean (simpan ke localStorage, urutan, berhenti saat jaringan putus, buang penolakan server, tanpa runner) + render bar dengan 3 tugas pra-seed di 390 & 1440 | **parsial** — unit test lulus 50/50; bar "3 perubahan menunggu dikirim" 351×62 (390) / 1100×43 (1440), kontras 6,8:1, tanpa overflow; tombol **Kirim sekarang** hanya dirender bila runner produksi terdaftar; pengiriman ulang ke Convex sungguhan belum diuji (butuh production) |
| TC-41 | Kunci idempotensi antrean | 6 unit test klien (kunci sama pada percobaan pertama dan replay, penolakan bisnis tidak diantrekan, `changePassword` tidak pernah diantrekan, panggilan offline diantrekan sebelum jaringan, tugas lama tanpa kunci diberi kunci saat dimuat) + 4 unit test `claimWriteKey` (replay ditolak, kunci per akun, kunci kosong dicatat tidak, pemangkasan 7 hari) | **parsial** — 60/60 unit test lulus; sembilan mutation membuat data menerima `clientKey` dan memanggil `claimWriteKey` sebelum validasi (klaim ikut rollback bila mutation gagal); replay ke Convex sungguhan belum dijalankan (butuh TC-32) |
| TC-42 | Gerbang rilis backend-dulu | `npm run backend:push` lalu `npm run release:check-backend` terhadap Cloud dev; deploy preview dengan kunci preview lalu gate `--deployment`; jalur gagal dilihat sebelum push dan dengan spec sintetis | **pass** — sebelum push gate menolak `sensible-turtle-303` (9/9 "tidak menerima clientKey", exit 1) dan `release:frontend` berhenti sebelum build; setelah `convex dev --once` gate lulus 9/9 (exit 0, tanpa warning); preview `clever-tapir-676` juga lulus 9/9 dengan `--deployment`; gate menolak (exit 2) bila ada kunci preview tanpa `--deployment` karena akan membaca dev; `npx convex data clientWrites` mengembalikan tabel kosong yang baru dibuat; spec minus `kas:pay` tetap gagal tepat satu baris |

Ringkasan: **38 pass, 3 parsial, 1 not_run, 0 fail** dari 42. Backend yang diuji adalah Convex Cloud
**development**; production deployment belum dibuat dan belum diuji.

## 3. Catatan teknis

- Data demo: 10 rumah, 23 anggota, setoran limbah minyak & botol, kas dengan satu iuran menunggu.
- Backend lokal sebelumnya: 1 rumah (Blok A No. 01), 3 profil (1 admin, 2 warga), 1 iuran Juni
  2026. Setelah migrasi, Cloud dev dimulai bersih: 2 rumah (Blok A No. 01, Blok B No. 02),
  3 akun (`qa.admin`, `qa.warga1`, `qa.warga2`), 1 iuran September 2026 Rp 80.000 terverifikasi.
- Pengajuan rumah disimpan per akun di `households.claims[]`; satu rumah dapat memiliki beberapa
  pengajuan dan beberapa akun tertaut. Antrean admin memakai `householdClaimRequests()`.
- Kas lampau: `period` iuran dibentuk dari `date.slice(0, 7)`; mutation admin menolak iuran kedua
  untuk rumah + bulan yang sama.
- Error Convex dibersihkan di adapter (`cleanErrorMessage`) sebelum masuk ke state form.
- Setoran limbah dibuat dengan status `terverifikasi` di adapter demo dan mutation Convex;
  `setDepositStatus` tidak lagi diekspos pada kontrak portal.
- Blok disimpan di dokumen `settings.blocks` (default A–K), dinormalisasi kapital 1–2 huruf,
  unik, minimal satu blok. Form rumah dan direktori membaca daftar yang sama.
- Penjualan limbah: satu jenis per transaksi (minyak liter atau botol kg); nominal = jumlah ×
  harga pengaturan, dihitung di klien dan divalidasi positif di server.
- Input memakai wrapper `.input-shell`; tombol X hanya terlihat saat hover/fokus dan bekerja
  pada input terkontrol lewat event `input`.
- Peringkat memakai nilai rupiah setoran; nama pemilik tidak ditampilkan.
- Layout mobile: tabel menjadi kartu, tab hub 2×2, tombol aksi halaman dua kolom, kartu anggota
  keluarga satu kolom dengan field inti tiga baris.

## 4. Keterbatasan

- Convex Cloud yang diuji adalah **development** (`SITE_URL=http://localhost:5199`), bukan
  production. Origin HTTPS, kunci production, dan data nyata belum dibuktikan.
- Isolasi diuji lewat UI dan query privat per rumah, belum audit server menyeluruh atas semua
  mutation lintas rumah.
- Dua pengajuan **bersamaan** pada satu rumah belum diuji lewat UI; alur berurutan akun kedua pada
  rumah terisi sudah lolos (TC-28), dan penggabungan beberapa pengajuan diuji unit.
- Tinjauan visual dilakukan pada Chromium viewport 390×844; perangkat fisik belum diuji.
- Kontras diukur dari piksel pada 12 label terkecil per permukaan (48 sampel). Label di atas 12px,
  sheet modal, dan rendering Windows High Contrast belum disampel; pembaca layar nyata belum dipakai.
  Harness tidak memegang fokus jendela, jadi tampilan skip link saat fokus diukur lewat transform
  reveal, bukan lewat Tab yang benar-benar memfokuskan jendela.
- Keadaan offline disimulasikan lewat `navigator.onLine` + event `offline`/`online` (persis yang dipakai
  peramban), bukan dengan memutus antarmuka jaringan; antrean tulis saat offline (offline queue) belum
  ada — mutasi ditolak dengan pesan jelas dan harus diulang manual setelah terhubung.
- Antrean tulis menyimpan argumen mutasi (termasuk email/telepon profil) di localStorage, tetapi tidak
  pernah menyimpan kata sandi: `signOut`, `signInAs`, dan `changePassword` dikecualikan. Pengiriman
  ulang belum diuji ke backend sungguhan; saat gagal karena jaringan, form tetap tampil berhasil dan
  kebenaran barunya dijaga oleh bar antrean.
- Sesi habis belum diuji ujung-ke-ujung: butuh Convex production + token kedaluwarsa. Yang terbukti
  baru predikatnya (unit test) dan bundel production-nya (login tampil normal).
- Data panjang diuji dengan string buatan, bukan data warga sungguhan, dan hanya pada Chromium.
- Belum ada unggah berkas galeri, notifikasi push, atau antrean offline transaksi.
