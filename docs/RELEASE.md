# Release runbook — Camellians

Terakhir diperbarui: 25 Oktober 2026 · Pemilik: Release Engineer
Status rilis: **not_ready** · Otorisasi deployment: belum ada.

## 1. Kandidat

| Item | Nilai |
| --- | --- |
| Versi | `0.4.0` (lihat `package.json`, `CHANGELOG.md`) |
| Commit | belum ada — workspace bukan repositori git |
| Build frontend | `npm run build` (production) / `npm run build:demo` (preview) |
| Backend | `convex/` ter-push ke **Cloud dev** `sensible-turtle-303` (project `camellians`); production belum |
| Schema version | belum ada riwayat migrasi; 0.4.0 menambah tabel `clientWrites` (tanpa backfill) |
| URL staging | belum ada (backend dev: `https://sensible-turtle-303.convex.cloud`, frontend lokal) |
| Bukti QA | `docs/QA.md` — 38 pass, 3 parsial, 1 not_run, 0 fail |

Kandidat ini hanya untuk review internal/preview. Cloud dev sudah lulus smoke test termasuk
isolasi mutasi rumah dan realtime; yang belum ada adalah production deployment, origin HTTPS,
dan pengujian perangkat fisik. Jangan dipromosikan ke production sebelum itu lulus.

## 2. Konfigurasi yang diperlukan

| Lokasi | Nama | Rahasia | Nilai/asal |
| --- | --- | --- | --- |
| Hosting frontend | `VITE_APP_MODE` | tidak | `production` |
| Hosting frontend | `VITE_CONVEX_URL` | tidak | disuntikkan `convex deploy --cmd-url-env-var-name` |
| CI/hosting | `CONVEX_DEPLOY_KEY` | **ya** | dashboard Convex; jangan commit |
| Convex | `SITE_URL` | tidak | origin production (HTTPS) |
| Convex | `JWT_PRIVATE_KEY`, `JWKS` | **ya** | `npx @convex-dev/auth` |
| Convex | `AUTH_*` tambahan | ya | hanya bila provider dikonfigurasi |

Environment development memakai `.env.local` (diabaikan git) dan origin loopback. Jangan
menyalin kredensial production ke preview branch atau ke build PR yang tidak dipercaya.

## 3. Langkah rilis (setelah otorisasi)

1. Pastikan backend development lulus QA dan schema final. Schema 0.4.0 menambah `blocks` pada
   `settings` dan `claims[]` opsional pada `households`; dokumen lama otomatis memakai blok
   default A–K dan tetap terbaca sebagai pengajuan tunggal. Deploy pertama tidak memerlukan
   migrasi data.
2. Siapkan backup: export data Convex yang ada (bila sudah ada produksi) sebelum perubahan schema.
   Untuk rilis pertama, tidak ada data produksi.
3. Deploy backend: `npx convex deploy` dari akun pengelola. Catat nama deployment dan waktu.
4. Set environment hosting lalu deploy frontend:
   - Vercel: `vercel --prod` dengan `CONVEX_DEPLOY_KEY` terpasang.
   - Netlify: `netlify deploy --prod` dengan secret yang sama.
   Build command sudah menjalankan `npx convex deploy --cmd 'npm run build'`.
5. Daftarkan satu akun pengurus, promosikan dengan
   `npx convex run profiles:grantAdminByEmail '{"email":"..."}'` pada deployment production.
   Atur nominal iuran dan tarif limbah di **Setelan** sebelum warga mendaftar.
6. Jalankan smoke test (bagian 5) pada URL production.
7. Catat URL, versi, waktu, hasil smoke test, dan status monitoring di STATUS.

## 4. Rollback dan pemulihan

- **Frontend:** promosikan deployment sebelumnya di Vercel/Netlify (instant rollback). Ini tidak
  membatalkan perubahan backend/schema.
- **Backend/schema:** rollback kode Convex tidak otomatis mengembalikan data. Perubahan schema
  harus kompatibel bertahap; hapus field/tabel hanya setelah frontend lama tidak dipakai.
- **Data:** untuk rilis pertama belum ada data produksi. Setelah ada data, siapkan ekspor
  terjadwal dan uji restore pada deployment terpisah sebelum perubahan besar.
- **Auth:** bila kunci JWT dirotasi, semua sesi lama berakhir; siapkan komunikasi login ulang.
- **Insiden SITE_URL/auth:** perbaiki variabel dan redeploy; jangan menonaktifkan pemeriksaan
  origin/issuer.

## 5. Smoke test pascarilis (non-destruktif)

1. Buka `/` dan pastikan tidak ada error konsol/jaringan; badge mode tidak menampilkan “Preview”.
2. Daftar sebagai warga uji, pilih rumah, setujui dari akun pengurus (halaman Warga atau Profil);
   buka `/kas-limbah?tab=kas`, catat saldo awal.
3. Buka `/kas-limbah?tab=limbah`; buat setoran uji kecil; pastikan rumah benar, nilai tabungan dan
   peringkat langsung berubah tanpa antrean verifikasi.
4. Masuk admin uji; verifikasi satu pembayaran iuran; catat penjualan limbah (minyak/botol) dan
   pastikan nominal otomatis serta kas bertambah; tambah rumah uji di `/warga`.
5. Buka `/kabar?tab=informasi`, `?tab=agenda`, `?tab=galeri`, `?tab=poling`; lakukan satu RSVP
   dan satu suara; pastikan suara kedua ditolak.
6. Cek deep link `/kas-limbah?tab=kas`, `/kabar?tab=agenda`, dan manifest/SW pada HTTPS.
7. Akses URL API/fungsi tanpa sesi dari tab incognito; pastikan data tidak bocor, dan pastikan akun
   warga tidak dapat mengubah transaksi rumah lain.
8. Periksa log Convex untuk error; jangan mencatat token atau data pribadi ke tiket.

## 6. Kondisi batal

Batalkan promosi bila: build gagal, smoke test gagal, akses anonim mengembalikan data, admin
terbuka untuk publik, error schema merusak data, atau tidak ada cara memulihkan frontend.

## 7. Rilis 0.4.0 — urutan backend-dulu (kunci idempotensi)

Frontend 0.4.0 mengirim argumen `clientKey` pada sembilan mutation. Convex menolak field yang
tidak dideklarasikan, jadi **frontend baru di atas backend lama berarti setiap simpan gagal**
("Unexpected field `clientKey`"), bukan sekadar kehilangan proteksi duplikat. Backend baru tetap
kompatibel dengan frontend lama karena `clientKey` opsional.

| Kombinasi | Hasil |
| --- | --- |
| Backend baru + frontend lama | aman — argumen opsional, frontend lama tidak mengirimnya |
| Backend baru + frontend baru | aman — ini target rilis |
| Backend lama + frontend baru | **rusak** — semua mutation yang membuat data ditolak |

### 7.1 Migrasi data

Tidak ada backfill. Schema menambah satu tabel kosong `clientWrites` (kunci per akun, dipangkas
otomatis setelah 7 hari) dan field opsional `clientKey` pada argumen mutation; dokumen lama tidak
berubah dan tetap terbaca. Tidak ada kolom baru pada tabel data, jadi rollback backend tidak
merusak data.

### 7.2 Urutan eksekusi

1. **Backend dulu.** Dev: `npm run backend:push` (alias `npx convex dev --once`). Production:
   `npm run backend:push:prod` (alias `npx convex deploy`, butuh `CONVEX_DEPLOY_KEY` + otorisasi).
   Tunggu sampai perintah selesai; jangan lanjut bila ada error schema.
2. **Gerbang.** `npm run release:check-backend` (dev) atau `npm run release:check-backend:prod`.
   Skrip membaca function spec dari deployment dan memastikan sembilan mutation menerima
   `clientKey`. Exit `0` = boleh lanjut; `1` = backend belum siap (daftar fungsi dicetak);
   `2` = deployment tidak terbaca (login/nama deployment). Untuk CI tanpa jaringan deployment,
   simpan spec lebih dulu lalu pakai `--spec <file>`.
3. **Frontend.** `npm run release:frontend` menjalankan gerbang lalu `npm run build`, sehingga
   build yang dikirim tidak mungkin mendahului backend. Deploy hosting tetap manual
   (Vercel/Netlify) dan tetap menunggu otorisasi.
4. **Smoke test** satu simpan per alur (iuran, setoran limbah, pengumuman) dan pastikan tidak ada
   error argumen di log Convex.

### 7.3 Rollback

Urutannya terbalik dari rilis: **frontend dulu**, baru backend. Mengembalikan backend ke versi lama
saat frontend baru masih aktif akan mematikan semua penyimpanan. Frontend lama tetap aman di atas
backend baru, jadi rollback frontend saja sudah cukup untuk berhenti mengirim `clientKey`.

### 7.4 Status

**Dev sudah dikerjakan; production belum.**

| Deployment | Push backend | Gerbang | Kapan |
| --- | --- | --- | --- |
| Cloud dev `sensible-turtle-303` | `npm run backend:push` selesai ("Convex functions ready") | **lulus** — 9/9 menerima `clientKey` | 25 Okt 2026 |
| Preview `clever-tapir-676` | `convex deploy --preview-name release-0-4-0` dengan kunci preview | **lulus** — 9/9 (`--deployment clever-tapir-676`) | 25 Okt 2026 |
| Production | belum | belum dijalankan | — |

Deployment preview **wajib disebut namanya**. `convex function-spec` mengabaikan kunci preview dan
membaca dev yang sedang login, jadi `CONVEX_DEPLOY_KEY=preview:… npm run release:check-backend`
saja akan memeriksa dev lalu memberi lulus palsu untuk preview. Gate sekarang menolak kombinasi itu
(exit 2) dan menyuruh menyebut deployment:

```bash
CONVEX_DEPLOY_KEY='preview:…' npx convex deploy --preview-name release-0-4-0
CONVEX_DEPLOY_KEY='preview:…' npm run release:check-backend -- --deployment clever-tapir-676
```

Preview lahir tanpa environment variable. Untuk `clever-tapir-676` sudah diset lewat CLI resmi
(`npx @convex-dev/auth --deployment-name clever-tapir-676 --web-server-url http://localhost:5199`):
`JWT_PRIVATE_KEY`, `JWKS`, dan `SITE_URL=http://localhost:5199`. Skrip itu tidak mengubah berkas
(`convex/auth.ts`, `auth.config.ts`, `http.ts`, `tsconfig.json` sudah sesuai).

Login diuji langsung ke preview lewat HTTP API: sign-up mengembalikan token, `profiles:me` tanpa
profil menjawab `null`, `profiles:ensure` membuat profil, lalu `profiles:me` mengembalikan user
`role: "warga"` — artinya JWT ditandatangani dan diverifikasi dengan kunci preview itu.

Menguji login di peramban terhadap preview (frontend lokal, origin sama dengan `SITE_URL`):

```bash
VITE_APP_MODE=production VITE_CONVEX_URL=https://clever-tapir-676.convex.cloud npx vite build
npx vite preview --port 5199
```

Bila frontend preview nanti punya origin lain, ubah `SITE_URL` ke origin itu (hanya env, tanpa
mendeploy ulang) sebelum login dari sana. Dua akun QA `qa.preview.<timestamp>@camellians.test`
tertinggal di data preview dari pengujian ini.

Urutan yang terbukti di dev: sebelum push, gerbang menolak dengan 9/9 "tidak menerima `clientKey`"
(exit 1) sehingga `release:frontend` berhenti sebelum build; setelah `convex dev --once`, gerbang
lulus (exit 0). `npx convex data clientWrites` juga membuktikan tabel baru sudah ada di deployment
dan masih kosong — schema ter-push tanpa menyentuh dokumen lama.

Untuk production, langkah 1 dan 2 tetap wajib dijalankan berurutan sebelum hosting menerima build
0.4.0. Jangan membangun frontend final untuk production tanpa gerbang `--prod` yang lulus.

## 8. Catatan otorisasi

Belum ada permintaan/izin eksplisit untuk mempublikasikan aplikasi ke internet. Semua deployment
dan pembuatan situs harus menunggu keputusan pengguna. Kandidat saat ini dapat direview secara
lokal melalui `npm run dev` (mode preview) atau `npm run build:demo && npx vite preview`.
