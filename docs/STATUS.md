# Status proyek — Camellians

Terakhir diperbarui: 25 Oktober 2026 (waktu lokal mesin)
Branch/commit: bukan repositori git pada workspace ini. Tidak ada commit.
Status rilis: **not_ready** (kandidat preview siap direview; backend Cloud dev sudah diuji,
production belum).

## Fase aktif

Revisi 0.4.0 selesai di mode preview:

- nama aplikasi menjadi **Camellians** dengan palet hijau dan ikon camellia hijau;
- direktori warga minimalis: daftar blok A–K, klik blok membuka rumah, klik rumah membuka
  anggota; statistik kependudukan dipindahkan ke modal;
- blok dapat ditambah/dihapus pengurus dari **Setelan**;
- setoran limbah langsung tercatat (tanpa verifikasi); filter/kolom verifikasi dihapus;
- **Jual limbah** memakai submenu minyak/botol dan nominal otomatis dari harga pengaturan;
- input teks/angka memiliki tombol kosongkan (X) yang konsisten; spinner dan tombol bawaan
  browser disembunyikan;
- rincian transaksi, badge kategori informasi, dan data keluarga dibuat lebih ringkas;
- **beberapa akun per rumah**: rumah terverifikasi dapat diajukan anggota keluarga lain dan
  setiap akun disetujui terpisah oleh pengurus;
- **kas historis**: transaksi bertanggal lampau didukung; iuran memakai periode dari tanggal dan
  tidak dapat tercatat ganda.

Backend sudah **dimigrasikan ke Convex Cloud development** milik akun `ridhoshaumil`:
project `camellians`, dev deployment `sensible-turtle-303` (`https://sensible-turtle-303.convex.cloud`).
Schema dan fungsi ter-push, JWT auth disetel ulang, dan `SITE_URL` menunjuk frontend production
lokal `http://localhost:5199`. Data Cloud dimulai bersih (tanpa impor data QA lokal).

QA Cloud dev lulus untuk: daftar/login, pembuatan rumah oleh pengurus, klaim rumah + persetujuan,
iuran periode September 2026, isolasi mutasi privat antar-rumah, dan realtime (verifikasi di tab
admin langsung mengubah saldo/status di tab warga tanpa reload). Dua bug produksi yang ditemukan
lebih awal tetap diperbaiki: query domain berjalan sebelum profil dibuat dan pesan error Convex
menampilkan header request + stack. Fase berikutnya adalah **produksi**: backend production
`kindred-impala-102` sudah ter-push dan lolos gerbang, tinggal auth production (`SITE_URL` ke origin
Netlify) dan publikasi frontend.

## Progres berbukti

| Area | Status | Bukti |
| --- | --- | --- |
| Identitas Camellians | selesai | judul, manifest, favicon, ikon PNG 192/512, header, palet `--brand: #2f7d5b` |
| Tema hijau konsisten | selesai | token CSS + gradien hero/login/sidebar; tidak ada hex maroon tersisa |
| Direktori blok A–K | selesai | blok berisi rumah dulu; blok kosong dilipat jadi satu baris; keadaan kosong dijelaskan |
| Kelola blok | selesai (demo) | tambah blok L di Setelan → blok baru masuk baris lipat "belum berpenghuni" |
| Statistik kependudukan | selesai | modal dari tombol **Statistik**; usia, L/P, anak/lansia |
| Angka & satuan Warga/Beranda | selesai | rasio 1,09 · rata-rata 2,3 warga / rumah · 7 anak + 3 lansia · 2 rumah kosong |
| Grid desktop Beranda & Poling | selesai | 3 baris penuh di 1440px (buku transaksi 1100px), 4 baris penuh ≤1180px, poling tunggal selebar penuh; 0 sel kosong, tanpa overflow |
| Baris transaksi bisa diketuk | selesai | baris Kas & mutasi membuka rincian (juga lewat Tab/Enter); target 44×44; hapus tetap terpisah; tanpa overflow 390–1440 |
| Setoran limbah tanpa verifikasi | selesai | setoran 1 L → total 4 L menjadi 5 L dan baris bernilai Rp 6.000 |
| Jual limbah minyak/botol | selesai | 2 L → Rp 12.000; 3,5 kg → Rp 8.750; tersimpan ke kas |
| Input kosongkan (X) | selesai | tombol muncul saat fokus/isi, mengosongkan nilai terkontrol |
| Kontras label 12px | selesai | 48/48 ≥4,5:1 dari piksel (`qa/contrast/sample.mjs`); papan & kertas diturunkan/dinaikkan tintanya |
| Skip link & role ringkasan | selesai | "Lewati ke konten" 44px stop Tab pertama → `<main>`; `.stat-row` `role="group"` |
| Keadaan offline | selesai | bar `role="status"` di shell & login, teks beda preview/produksi; mutasi produksi ditolak dengan pesan koneksi, bukan "Failed to fetch" |
| Sesi berakhir | selesai (parsial) | notice di login produksi + unit test predikat; belum dilihat di peramban (butuh Convex prod) |
| Data panjang | selesai | 20 kombinasi rute×lebar tanpa overflow; 3 bug CSS (grid Kabar 538px, nama tanpa spasi, topbar 96px) diperbaiki |
| Antrean tulis offline | selesai (parsial) | mutasi yang gagal karena koneksi masuk `camellians.write-queue.v1`, diputar ulang saat online; 7 unit test; bar antrean tampil 351×62 (390) / 1100×43 (1440) |
| Gerbang rilis backend-dulu | selesai | dev `sensible-turtle-303` dan preview `clever-tapir-676` sama-sama **lulus** 9/9; sebelum push gerbang menolak (exit 1); kunci preview tanpa `--deployment` ditolak (exit 2) agar tidak membaca dev; production belum |
| Auth preview `clever-tapir-676` | selesai | `JWT_PRIVATE_KEY`, `JWKS`, `SITE_URL=http://localhost:5199` diset; sign-up lewat HTTP API memberi token dan `profiles:ensure` + `profiles:me` mengembalikan user `warga`; JWKS publik 1 kunci ES256 |
| Kunci idempotensi antrean | selesai (parsial) | `clientKey` dibuat sebelum percobaan pertama dan dipakai lagi saat replay; 9 mutation mencatatnya di `clientWrites` (transaksi yang sama, dibersihkan setelah 7 hari); tabel `clientWrites` sudah ada di dev (kosong); 10 unit test — replay ke Convex sungguhan belum dijalankan (butuh sesi login) |
| Rincian transaksi ringkas | selesai | hero nominal + chip kategori/tanggal/metode + meta dua kolom |
| Badge kategori informasi | selesai | blok warna solid per kategori + badge “Utama” terpisah |
| Data keluarga ringkas | selesai | kartu anggota ±223 px di 390 px, kendaraan di disclosure |
| Beberapa akun per rumah | selesai (demo) | Nadia mengajukan Blok C No. 04 yang sudah dihuni Andi; pengurus menyetujui → keduanya tertaut |
| Kas historis & periode iuran | selesai (demo) | iuran 15 Juni 2026 muncul di bulan Juni; percobaan kedua ditolak; saldo awal 5 Januari menambah saldo |
| Unit test | 60/60 pass | `npm test` (domain, antrean tulis, kunci idempotensi, guard produksi, smoke demo) |
| Typecheck frontend | pass | `npm run typecheck` |
| Build preview | pass | `npm run build:demo` |
| Build production | pass | hanya `main.prod` saat `VITE_APP_MODE=production` |
| Backend Convex lokal | riwayat (dihentikan) | dulu `127.0.0.1:3210`; digantikan Cloud dev |
| Daftar & login production lokal | pass | 3 akun uji; sesi bertahan setelah keluar/masuk |
| Dua akun satu rumah | pass (lokal) | dua akun uji lokal berbagi `householdId` Blok A No. 01 |
| Iuran bertanggal lampau | pass | 15 Juni 2026 → `period: 2026-06`, Rp 85.000; duplikat ditolak |
| Gate profil pendaftaran | pass | akun baru tidak lagi menabrak query sebelum profil siap |
| Pesan error backend | pass | hanya pesan bisnis yang tampil di form |
| PWA | pass | manifest 200, SW cache `camellians-v2`, ikon 200 |
| Mobile 390×844 | pass (tinjauan visual + DOM) | tanpa overflow; tombol halaman 2 kolom; blok/rumah/keluarga rapi |
| Convex Cloud dev | berjalan | `sensible-turtle-303`; daftar/login/klaim/iuran diuji ulang di Cloud |
| Isolasi mutasi rumah | pass | Blok B tidak melihat mutasi privat Blok A; ringkasan global tetap Rp 80.000 |
| Realtime dua sesi | pass | verifikasi admin → saldo warga 0 → Rp 80.000 tanpa reload |
| Convex Cloud production | backend ter-push | `kindred-impala-102` (`https://kindred-impala-102.convex.cloud`); `npm run release:check-backend:prod` lulus 9/9; `users`/`settings` masih kosong |
| Auth | Clerk | login frontend memakai `@clerk/react`; backend memverifikasi JWT Clerk (`CLERK_JWT_ISSUER_DOMAIN`) di dev dan production. Template `convex` memuat klaim `email`/`name` |
| Akun master | selesai (dev) | `wargacamellia@gmail.com` (kata sandi `Camellia123!`) berperan `admin`; akun dibuat lewat Clerk lalu dipromosikan `profiles:grantAdminByEmail` |
| Alur warga | pass (lokal) | daftar Clerk → pilih rumah → layar “Menunggu persetujuan pengurus” → pengurus menyetujui di Warga → rumah tertaut |
| Login production (Clerk) | pass | `https://camellians.vercel.app` menampilkan SignIn Clerk; sesi master diterima backend `kindred-impala-102` dan portal terbuka |
| Auto-deploy Git → Vercel | pass | push `e149868` memicu build Production dan selesai `Ready` 21 s |
| Username mandiri | pass (lokal) | diubah di Profil tanpa mengubah email Clerk (`budi.santoso` diuji pada akun uji) |
| **Live production** | **selesai** | `https://camellians.vercel.app` — project Vercel `camellians`; `/`, `/sw.js`, `/manifest.webmanifest`, deep link `/kabar?tab=agenda`, dan aset JS menjawab 200 dengan content-type benar |
| Login production di origin nyata | pass | dari `https://camellians.vercel.app`, kredensial salah menampilkan “Email atau kata sandi tidak cocok” — round-trip auth ke `kindred-impala-102` berjalan, bukan error origin/CORS |
| Build tidak bisa lagi jatuh ke mode demo | selesai | `.env.production` menyetel `VITE_APP_MODE=production`; `npm run build` tanpa env hanya menghasilkan `main.prod`, `npm run build:demo` tetap `main.preview` |
| Auto-deploy Git → Vercel | terpasang, belum diuji | repo `shauridh/camellians-portal` terhubung; `CONVEX_DEPLOY_KEY` Secret di scope Production; git author repo `ridhoshaumil@gmail.com`; menunggu push pertama |
| Netlify | ditinggalkan | situs dibuat tetapi `createSiteDeploy` selalu `403`; hosting pindah ke Vercel (`RELEASE.md` §7.6) |

Test wajib yang belum dijalankan: production deployment, origin/HTTPS production, dan audit
otorisasi server menyeluruh. Lihat `QA.md`.

## Blocker

1. **Production baru punya akun master, belum ada rumah/data.** `wargacamellia@gmail.com` sudah
   berperan `admin` di `https://camellians.vercel.app`; berikutnya tambahkan rumah (Warga → Tambah
   rumah) dan atur nominal iuran/tarif limbah di **Setelan**. Akun master production masih memakai
   instans Clerk development, jadi sebelum rilis publik jalankan `npx clerk@latest deploy` dan tukar
   `VITE_CLERK_PUBLISHABLE_KEY` ke kunci production.
2. **Smoke test production (TC-32) belum dijalankan** di URL publik — baru login/asset/header yang
   diperiksa. Alur iuran, setoran limbah, dan realtime dua sesi masih perlu bukti di produksi.
3. `SITE_URL` dev masih `http://localhost:5199`; itu disengaja untuk dev dan tidak memengaruhi
   production (`https://camellians.vercel.app`).
4. **Auto-deploy dari Git sudah dikonfigurasi tetapi belum dibuktikan.** Repo terhubung ke project
   Vercel, kunci `prod:` (`vercel-ci`) terpasang di scope Production, dan identitas git repo sudah
   `ridhoshaumil@gmail.com`. Belum ada push sejak itu, jadi build Git pertama tetap perlu diperiksa
   (§7.8). Push yang hanya membawa commit lama `b76a590` (author `warcame`) masih bisa diblokir,
   dan build di branch/PR memang akan gagal karena kunci sengaja hanya ada di Production.
5. Data uji backend masih minim (satu rumah di dev), sehingga isolasi antarrumah belum diuji penuh.

## Perintah validasi terakhir

| Perintah | Hasil |
| --- | --- |
| `npm run typecheck` | exit 0 |
| `npm test` | 60 tes lulus |
| `npx tsc -p convex/tsconfig.json --noEmit` | exit 0 |
| `npx convex dev --once` | functions ready; `convex/_generated` dibuat |
| `npm run build:demo` | sukses (3,3 s) |
| `VITE_APP_MODE=production VITE_CONVEX_URL=… npm run build` | sukses; login production dirender dengan `vite preview` + bar offline salinan produksi |
| `node qa/contrast/sample.mjs …` | 48/48 label 12px lulus 4,5:1 (Kas 1440, Beranda 1440, Beranda 390, Limbah 390) |
| `VITE_APP_MODE=production npm run build` | sukses, hanya `main.prod` (522 kB / 149 kB gzip) |
| `curl` `/`, manifest, SW, ikon | 200; SW `camellians-v2` |
| Pemeriksaan 390×844 | tanpa overflow horizontal; blok, rincian, keluarga dirapikan |

## File terkait

- Kontrak & shell: `src/app/portal.tsx`, `PortalLayout.tsx`, `nav.ts`, `PortalApp.tsx`.
- Aturan domain: `src/domain/{kas,waste,households,polls,access}.ts`.
- Halaman: `src/pages/{Dashboard,KabarPage,KasLimbahPage,WargaPage,ProfilPage,SetelanPage}.tsx`.
- Backend: `convex/schema.ts`, `convex/lib/*`, `convex/{households,kas,waste,settings,...}.ts`.
- Ikon: `src/components/BrandMark.tsx`, `public/favicon.svg`, `scripts/generate-icons.mjs`.
- Dokumentasi: `docs/INDEX.md`, `docs/QA.md`, `docs/DECISIONS.md`, `docs/RELEASE.md`.

## Langkah berikutnya

1. Hubungkan deployment Convex Cloud (`npx convex login`, `npx convex dev --configure`), setel
   origin HTTPS + kunci auth cloud, lalu ulangi smoke test login/daftar/klaim.
2. Tambah rumah kedua dan uji isolasi kas/limbah antarrumah serta realtime dua sesi pada cloud.
3. Uji PWA dan layout pada perangkat nyata, lalu siapkan rilis preview sesuai otorisasi pengguna.
