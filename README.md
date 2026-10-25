# Camellians — Portal warga Cluster Camellia

Portal warga dengan lima ruang utama: **Beranda, Kabar, Kas & Limbah, Warga, dan Profil**
(pengurus mendapat tambahan **Setelan**). Frontend React + TypeScript + Vite, backend Convex, siap
dipasang sebagai PWA. Identitas hijau dengan ikon bunga camellia.

## Fitur

- **Beranda** — ringkasan rumah, papan warga dengan aksi bayar/setor dan ringkasan kas & limbah,
  slip saldo, strip status "Hari ini", sapaan ulang tahun otomatis, statistik kependudukan untuk
  pengurus, arus kas, peringkat limbah, transaksi terbaru, kabar, dan agenda.
- **Kabar** — satu tempat untuk **Informasi**, **Agenda + RSVP**, **Galeri kegiatan**, dan
  **Poling**. Tab tersimpan pada URL (`/kabar?tab=agenda`) sehingga bisa dibagikan.
- **Kas & Limbah** — **Kas warga** dan **Tabungan limbah** dalam satu halaman:
  - Warga membayar iuran dari portal; pengurus memverifikasi sebelum masuk saldo. Mutasi kas
    sebuah rumah hanya terlihat oleh rumah itu dan pengurus.
  - Limbah terdiri dari dua jenis: **minyak jelantah** (ml/L) dan **botol plastik** (gr/kg).
    Keduanya dapat disetor dalam satu formulir; rumah penyetor terisi otomatis dan nilainya
    langsung masuk tabungan tanpa menunggu verifikasi.
  - **Jual limbah** memakai submenu minyak/botol; nominal dihitung otomatis dari harga pengurus.
  - Peringkat rumah memakai nilai setoran, menampilkan **nomor rumah** saja.
- **Warga** — direktori minimalis per blok (A–K): klik blok untuk membuka daftar rumah, klik
  rumah untuk melihat anggota. Pencarian mencakup alamat, blok, nama anggota, atau nomor plat.
  Statistik rumah/warga/usia dibuka lewat tombol **Statistik**. Pengurus mendaftarkan rumah
  sebagai blok + nomor, lalu menyetujui pengajuan rumah dari warga.
- **Profil** — warga mengelola data keluarga (termasuk jenis kendaraan dan nomor plat opsional),
  memilih rumah, dan mengubah kata sandi. Pengurus mengelola data personal dan menambah akun
  pengurus lain.
- **Setelan (pengurus)** — nominal iuran bulanan, harga minyak per liter, harga botol per kg,
  daftar blok rumah (default A–K, dapat ditambah/dihapus), serta ikon aplikasi yang dapat diunggah.
- **Ulang tahun otomatis** — tanggal lahir anggota menjadi dasar ucapan di beranda pada hari-H,
  plus penanda ulang tahun pekan ini.
- **Peran** — Admin/Pengurus mengelola data; Warga membaca dan berpartisipasi. Otorisasi
  ditegakkan di backend Convex, bukan hanya dengan menyembunyikan menu.
- **PWA** — manifest, service worker, ikon, dan shell offline (bukan sinkronisasi transaksi).

Navigasi lama tetap bekerja: `/tabungan` → `/kas-limbah`, `/pengaturan` → `/setelan`, `/kas` →
`/kas-limbah?tab=kas`, `/limbah` → `/kas-limbah?tab=limbah`, serta `/informasi`, `/agenda`,
`/galeri`, `/poling` → tab yang sesuai di `/kabar`.

## Quickstart (mode preview, tanpa backend)

```sh
npm install
npm run dev
```

Buka `http://localhost:5173`. Mode default adalah **preview**: seluruh data contoh disimpan di
memori browser, perubahan hilang saat halaman dimuat ulang. Buka **Profil** untuk berpindah
antara **Warga** dan **Pengurus/Admin**.

Perintah lain:

```sh
npm run typecheck   # TypeScript frontend
npm test            # Vitest (kas, limbah per rumah, usia/ulang tahun, poling, akses)
npm run build       # build frontend; memakai mode preview bila VITE_APP_MODE tidak disetel
npm run build:demo  # build statis demo/preview
```

## Mode produksi (Convex + auth)

Prasyarat: akun Convex dan Node 22+.

1. Salin environment: `cp .env.example .env.local`.
2. Inisialisasi backend pertama kali: `npx convex dev`. Ikuti login Convex; perintah ini membuat
   deployment development dan menulis `convex/_generated` serta `VITE_CONVEX_URL`.
3. Siapkan Clerk sebagai penyedia login:
   ```sh
   npx clerk@latest init
   ```
   Perintah ini menulis `VITE_CLERK_PUBLISHABLE_KEY` dan `CLERK_SECRET_KEY` ke `.env.local`.
   Lalu setel issuer Clerk pada backend dan buat template JWT bernama `convex`:
   ```sh
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<app>.clerk.accounts.dev
   ```
   Template `convex` memakai claims `{"aud":"convex","email":"{{user.primary_email_address}}",
   "name":"{{user.full_name}}"}`. Tanpa klaim `email`, profil warga dibuat tanpa email dan
   promosi pengurus lewat email tidak menemukan akunnya.
4. Jalankan backend dan frontend bersamaan (dua terminal):
   ```sh
   npx convex dev
   npm run dev
   ```
5. Setel `.env.local`:
   ```
   VITE_APP_MODE=production
   VITE_CONVEX_URL=https://<deployment>.convex.cloud
   VITE_CLERK_PUBLISHABLE_KEY=pk_test_…
   ```
6. Daftar akun pertama lewat halaman Clerk, lalu promosikan admin melalui fungsi internal:
   ```sh
   npx convex run profiles:grantAdminByEmail '{"email":"admin@contoh.id"}'
   ```
   Alternatif: Convex Dashboard → Functions → `profiles:grantAdminByEmail`.
7. Login sebagai admin → **Warga → Tambah rumah** untuk mendaftarkan blok + nomor setiap rumah,
   lalu **Setelan** untuk menetapkan iuran dan harga limbah. Data contoh produksi tidak
   di-seed otomatis.
8. Warga mendaftar melalui form login dan memilih rumahnya (opsional saat daftar, atau lewat
   **Profil** setelah masuk). Pengurus menyetujui pengajuan di **Warga → Pengajuan rumah warga**;
   setelah disetujui, warga dapat mengisi data keluarga dan membayar iuran.

> Kode di `convex/_generated` dibuat oleh tooling Convex. Jangan mengarang isinya; jalankan
> `npx convex dev` untuk generate.

## Deployment

Frontend di Vercel atau Netlify, backend tetap di Convex.

- Set secret `CONVEX_DEPLOY_KEY` pada hosting (jangan commit, jangan berprefix `VITE_`).
- `vercel.json` dan `netlify.toml` sudah memakai:
  ```sh
  npx convex deploy --cmd 'npm run build' --cmd-url-env-var-name VITE_CONVEX_URL
  ```
- Set `VITE_APP_MODE=production` (sudah diatur pada `vercel.json`/`netlify.toml`).
- Fallback SPA diarahkan ke `index.html` tanpa mengubah aset, manifest, atau service worker.
- **Production berjalan di Vercel:** https://camellians.vercel.app (backend Convex
  `kindred-impala-102`). Jalur deploy dan promosi pengurus pertama ada di `docs/RELEASE.md` §7.5.
- `VITE_APP_MODE=production` diatur `.env.production`, sehingga `npm run build` selalu menghasilkan
  bundel produksi; bundel data contoh hanya lewat `npm run build:demo`.
- Deploy preview dan branch deploy Netlify dimatikan (`ignore = "exit 0"`) karena build mereka
  akan memakai `CONVEX_DEPLOY_KEY` production dan bisa menimpa backend produksi. Rilis dari `main`.
- Netlify tidak dipakai: akunnya menolak semua pembuatan deploy (`403`), lihat §7.6.
- Login memakai Clerk. Di Vercel setel `VITE_CLERK_PUBLISHABLE_KEY` (publishable, aman di build) dan
  `CONVEX_DEPLOY_KEY` (secret). Instans Clerk production (`clerk deploy`) diperlukan sebelum rilis
  publik; kunci development hanya untuk uji.
- Backend memverifikasi JWT Clerk lewat `CLERK_JWT_ISSUER_DOMAIN` pada deployment Convex
  (dev dan production diatur terpisah).

Build produksi tidak memuat modul demo maupun Quick Login: entry preview/produksi dipilih
saat build sehingga kode yang tidak terpakai di-eliminasi.

## Struktur

```
src/
  app/          # shell, routing, kontrak PortalContext, login
  components/   # UI primitives, modal, toast, chart
  demo/         # adapter memori + data contoh rumah, anggota, kas, limbah
  domain/       # aturan murni: kas, limbah/peringkat, rumah/usia/ulang tahun, poling, akses
  pages/        # Beranda, Kabar, Kas & Limbah, Warga, Profil, Setelan + tab konten
  prod/         # adapter Convex (query/mutation) untuk mode production
  main.preview.tsx / main.prod.tsx / main.tsx
convex/
  schema.ts     # tabel profiles, households, kas, deposits, agenda, dll.
  lib/          # akses, validasi
  profiles.ts households.ts kas.ts waste.ts settings.ts info.ts agenda.ts gallery.ts polls.ts
public/         # manifest, service worker, ikon PNG/SVG
scripts/        # generator ikon
docs/           # dokumentasi proyek (mulai dari docs/INDEX.md)
```

## Batasan yang diketahui

- Backend terhubung ke **Convex Cloud development** (`camellians` / `sensible-turtle-303`) dan
  sudah diuji: daftar/login, klaim + persetujuan rumah, iuran, isolasi mutasi privat rumah, dan
  realtime dua sesi. Production deployment, origin HTTPS, dan data nyata belum diuji. Lihat
  [docs/QA.md](docs/QA.md).
- Galeri menerima **tautan** foto publik, belum unggah berkas ke Convex storage.
- PWA hanya menyimpan shell/aset; mutasi tidak diantrikan offline.
- Mode preview bukan bukti keamanan production; otorisasi sesungguhnya ada di fungsi Convex.
- Data contoh disimpan di memori dan kembali ke kondisi awal saat halaman dimuat ulang.

## Dokumentasi

Lihat [docs/INDEX.md](docs/INDEX.md) untuk peta dokumen, status, dan keputusan teknis.
