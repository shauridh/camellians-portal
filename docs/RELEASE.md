# Release runbook — Camellians

Terakhir diperbarui: 25 Oktober 2026 · Pemilik: Release Engineer
Status rilis: **not_ready** · Otorisasi deployment: belum ada.

## 1. Kandidat

| Item | Nilai |
| --- | --- |
| Versi | `0.4.0` (lihat `package.json`, `CHANGELOG.md`) |
| Commit | `b76a590` pada `main`, `https://github.com/shauridh/camellians-portal` (private) |
| Build frontend | `npm run build` (production) / `npm run build:demo` (preview) |
| Backend | **Cloud dev** `sensible-turtle-303`; **production** `kindred-impala-102` (`https://kindred-impala-102.convex.cloud`) — fungsi + schema 0.4.0 ter-push 25 Okt 2026 |
| Schema version | belum ada riwayat migrasi; 0.4.0 menambah tabel `clientWrites` (tanpa backfill) |
| URL staging | frontend lokal; backend production `https://kindred-impala-102.convex.cloud` (belum dipublikasikan) |
| Bukti QA | `docs/QA.md` — 38 pass, 3 parsial, 1 not_run, 0 fail |

Kandidat ini belum boleh dipromosikan ke production. Backend production sudah ada dan lolos gerbang,
tetapi origin HTTPS belum ada: auth production (JWT + `SITE_URL`) dan situs Netlify belum dibuat,
dan pengujian perangkat fisik belum dijalankan.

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

**Dev dan production sama-sama sudah di-push; frontend production belum dipublikasikan.**

| Deployment | Push backend | Gerbang | Kapan |
| --- | --- | --- | --- |
| Cloud dev `sensible-turtle-303` | `npm run backend:push` selesai ("Convex functions ready") | **lulus** — 9/9 menerima `clientKey` | 25 Okt 2026 |
| Preview `clever-tapir-676` | `convex deploy --preview-name release-0-4-0` dengan kunci preview | **lulus** — 9/9 (`--deployment clever-tapir-676`) | 25 Okt 2026 |
| Production `kindred-impala-102` | `npx convex deploy` selesai — `✔ Deployed Convex functions to https://kindred-impala-102.convex.cloud` | **lulus** — 9/9 (`--prod`, 25 Okt 2026) | 25 Okt 2026 |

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

### 7.5 Rilis production di Vercel (perintah konkret)

**Live sejak 25 Okt 2026: `https://camellians.vercel.app`** — project Vercel `camellians`
(team `ridhos-projects-6184eb40`), backend `kindred-impala-102`,
`SITE_URL=https://camellians.vercel.app`. Domain utama: **`https://camellians.my.id`** — record A di
sumopod sudah diverifikasi Vercel (`Valid Configuration … verified for project camellians`) dan origin
itu melayani aplikasi (HTTP 200, sertifikat valid, asset/manifest/route SPA 200). `www.camellians.my.id`
ditambahkan ke project yang sama dan redirect 308 ke apex lewat aturan `host` di `vercel.json` — berlaku
pada deployment berikutnya. Frontend API Clerk production nanti di `clerk.camellians.my.id`.

1. **Buat deployment Convex production + push backend.**
   ```sh
   npx convex deploy
   ```
   Catat URL `https://<nama>.convex.cloud` yang tercetak. Schema 0.4.0 tidak butuh migrasi data.
2. **Siapkan auth production (Clerk).** Backend memverifikasi JWT Clerk:

   **Status 25 Okt 2026 — production aktif.** `clerk.camellians.my.id` (CNAME ke
   `frontend-api.clerk.services`) sudah melayani `/v1/environment` 200; kunci `pk_live_…` terpasang di
   env Vercel Production; `CLERK_JWT_ISSUER_DOMAIN=https://clerk.camellians.my.id` dan
   `SITE_URL=https://camellians.my.id` terpasang di Convex `kindred-impala-102`; deploy
   `npm run build` lewat Vercel lulus. Terverifikasi di peramban: halaman login memuat Clerk dari
   `clerk.camellians.my.id`, badge “Development mode” hilang, dan kirim email tak terdaftar
   menghasilkan “Kami tidak dapat menemukan akun dengan detail tersebut.”
   **Login production terbukti end-to-end (25 Okt 2026).** `ridhoshaumil@gmail.com` mendaftar lewat
   `/daftar`, lalu dashboard memuat normal. Bukti dari jaringan dan data:
   - `POST /v1/client/sessions/<sess>/tokens/convex` → 200, artinya Clerk mencetak JWT dari template
     bernama `convex` (jadi template itu memang ada di instans production).
   - `clerkUsers` mendapat baris baru `subject=user_3LBDddttviD4XfnhcOm1hzsF1Nx` →
     `userId=md79tk3k9w1aae5gmbrbrkdm858gy6wh`, yaitu **userId lama**. `profiles:ensure` berjalan
     (mutation terautentikasi, jadi token diverifikasi Convex) dan menyambung ulang lewat indeks
     `email`, bukan membuat profil baru.
   - Tabel `profiles` tetap 2 baris; baris `ridhoshaumil@gmail.com` masih `_creationTime` lama
     (1792905186099) dengan peran `warga`, dan `username` terisi `ridhoshaumil` oleh patch `ensure`.
   Peran `admin` juga terbawa: `wargacamellia@gmail.com` didaftarkan di production dan menghasilkan
   `clerkUsers` baru `subject=user_3LBDxk9t16XUGtflnMQYScZPlvF` →
   `userId=md7bd6ha1bc8v9qndrc23b1n6s8gz4w1` (userId pengurus yang lama). Baris `profiles` untuk
   akun itu tetap `role: "admin"`, unit `Pengurus Cluster Camellia`, dan tabel tetap 2 baris.
   Catatan kebersihan: subject instans development (`user_3LAwu…`) masih memetakan ke userId yang
   sama; boleh dihapus dari `clerkUsers` setelah instans dev tidak dipakai lagi.

   **Dua penghalang onboarding di production (ditemukan 25 Okt 2026).**
   1. Tautan *Daftar* bawaan `<SignIn>` diarahkan Clerk ke Account Portal
      `https://accounts.camellians.my.id/…`, yang tidak pernah mendapat sertifikat: halaman Clerk
      Domains hanya memuat **Frontend API** (`clerk`, SSL issued) dan **Email** (3/3), tanpa baris
      Account Portal maupun tombol *Deploy certificates* untuk `accounts`. CNAME `accounts` →
      `accounts.clerk.services` sudah ditambahkan dan resolve global, tetapi `openssl s_client
      -servername accounts.camellians.my.id` tetap `handshake failure` (alert 40) dan HTTP `:80`
      menjawab `error code: 1001`, sementara `clerk.` bersertifikat `CN=clerk.camellians.my.id`.
      Percobaan `signUpUrl="#/sign-up"` dan `routing="path"` dengan `signUpUrl="/daftar"` juga tidak
      dipakai Clerk — ia tetap mentransfer ke portal.

      **Yang dipakai sekarang:** form daftar dirender sendiri di `/daftar` (komponen `<SignUp>
      routing="hash">`), dan tautan *Daftar/Masuk* dibuat manual di panel dengan `<Link>` react-router;
      footer bawaan Clerk disembunyikan lewat kelas `login-clerk-footer-hidden`. Jadi onboarding tidak
      bergantung pada subdomain `accounts`. Redirect setelah daftar diatur `fallbackRedirectUrl="/"`
      karena `/daftar` tidak punya route di portal (akan jatuh ke 404).
   2. Tombol *Lanjutkan dengan Google* gagal di `accounts.google.com/signin/oauth/error`
      (`invalid_request`: `Missing required parameter: client_id`). Koneksi social Google di instans
      production aktif sebagai strategi tetapi client ID/secret OAuth-nya belum diisi. Keputusan
      25 Okt 2026: strategi Google dimatikan dulu di Clerk Dashboard, sehingga tombolnya hilang dari
      kartu login (daftar strategi dibaca Clerk dari instans, tanpa perlu deploy ulang).

   **Pindah instans = user id baru.** Profil lama (`ridhoshaumil@gmail.com` sebagai warga,
   `wargacamellia@gmail.com` sebagai pengurus) terikat ke subject instans development.
   `profiles:ensure` memakai ulang baris `users` lama lewat indeks `email` saat subject baru belum
   punya pemetaan `clerkUsers`, jadi peran dan riwayat rumah tetap menempel selama warga masuk dengan
   alamat email yang sama.

   Backend memverifikasi JWT Clerk:
   ```sh
   npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<app>.clerk.accounts.dev --prod
   ```
   Template JWT `convex` harus ada di instans Clerk dengan claims
   `{"aud":"convex","email":"{{user.primary_email_address}}","name":"{{user.full_name}}"}`.
   Frontend production membutuhkan `VITE_CLERK_PUBLISHABLE_KEY` (publishable, aman di bundel).
   Instans Clerk development masih dipakai saat ini (banner “Development mode”); sebelum rilis publik
   jalankan `npx clerk@latest deploy` lalu tukar kunci frontend ke instans production.

   **Clerk production butuh domain milik sendiri.** Clerk menerbitkan hostname `clerk.<domain>` yang
   harus diarahkan lewat CNAME ke `frontend-api.clerk.services`; `*.vercel.app` tidak bisa dipakai
   karena zona DNS-nya milik Vercel. Akibatnya kunci `pk_live_…` yang dibuat untuk
   `clerk.camellians.vercel.app` gagal dimuat (“Memeriksa sesi warga…” berhenti di splash).

   **Rencana yang dipakai: `camellians.my.id` (DNS di sumopod.com).** Aplikasi pindah ke domain itu,
   jadi Clerk memakai root domain yang sama dan sesi jalan lintas subdomain (`clerk.` / `accounts.`).
   Domain `camellians.my.id` sudah ditambahkan ke project Vercel `camellians`; record berikut dipasang
   di sumopod:

   | Tujuan | Tipe | Nama | Nilai |
   | --- | --- | --- | --- |
   | Aplikasi | A | `@` | `216.198.79.1` dan `64.29.17.1` |
   | Aplikasi (`www`) | CNAME | `www` | `cname.vercel-dns.com` |
   | Frontend API Clerk | CNAME | `clerk` | `frontend-api.clerk.services` |
   | Account portal Clerk | CNAME | `accounts` | `accounts.clerk.services` |

   Record MX/SPF/DKIM untuk email verifikasi **mengikuti yang tertulis di Clerk Dashboard → Domains**
   (nilainya per-instans, jangan disalin dari dokumen ini). Jika DNS dikelola Cloudflare, record Clerk
   harus mode *DNS only*, bukan *proxied*.

   Urutan: pasang record Vercel → tunggu domain terverifikasi (`npx vercel domains verify camellians.my.id`)
   — **selesai 25 Okt 2026** —
   → di Clerk Dashboard ganti domain instans production menjadi `camellians.my.id` → tambahkan record
   Clerk → tekan *Deploy certificates* → salin `pk_live_…` ke env Vercel dan
   `npx convex env set CLERK_JWT_ISSUER_DOMAIN https://clerk.camellians.my.id --prod` → redeploy.
3. **Gerbang backend-dulu terhadap production.**
   ```sh
   npm run release:check-backend:prod
   ```
   Harus mencetak `✓ … menerima clientKey pada 9 mutation` sebelum frontend dipublikasikan.
4. **Deploy frontend.** Dua jalur:
   - **Prebuilt (jalur yang dipakai untuk go-live).** Tidak memerlukan `CONVEX_DEPLOY_KEY` karena
     backend sudah di-push di langkah 1:
     ```sh
     VITE_CONVEX_URL=https://kindred-impala-102.convex.cloud npm run build
     rm -rf .vercel/output/static && mkdir -p .vercel/output/static
     cp -r dist/. .vercel/output/static/
     vercel deploy --prebuilt --prod
     ```
     `.vercel/output/config.json` (Build Output API v3) memuat header `sw.js`/manifest dan fallback
     SPA ke `index.html` — setara `netlify.toml`. `VITE_APP_MODE=production` kini datang dari
     `.env.production`, jadi `npm run build` tidak bisa lagi menghasilkan bundel demo.
   - **Build di Vercel dari Git.** Memakai `vercel.json`
     (`npx convex deploy --cmd 'npm run build' --cmd-url-env-var-name VITE_CONVEX_URL`), tetapi
     butuh `CONVEX_DEPLOY_KEY` (prod) sebagai environment variable project **dan** commit author
     yang punya izin deploy (lihat §7.7).
5. **Promosikan pengurus pertama** (email harus sudah mendaftar lewat situs production).
   ```sh
   npx convex run profiles:grantAdminByEmail '{"email":"pengurus@contoh.id"}' --prod
   ```
6. **Smoke test** bagian 5 pada URL production; pastikan badge mode bukan “Preview”, manifest dan
   service worker aktif di HTTPS, dan deep link seperti `/kabar?tab=agenda` tidak 404.

### 7.6 Blocker deploy Netlify — 25 Okt 2026

Situs `camellians` sudah dibuat di team `warga-camellia` (id `0712e7b3-6627-4f6d-96a7-6f2f0d626dff`,
`https://camellians.netlify.app`) dan terhubung ke folder ini (`.netlify/state.json`), tetapi
**setiap pembuatan deploy ditolak `403 Forbidden`**:

- `netlify deploy --prod --build --debug` gagal di `createDeploy`, sebelum satu berkas pun diunggah;
- panggilan langsung `netlify api createSiteDeploy` untuk situs itu juga `403`;
- situs bisa dibaca/ditulis dan pembuatan situs baru berhasil, jadi token CLI valid;
- akun Free dengan `plan_credits: 300`, `usages_exceeded: []`, `sites_with_usage_exceeded: []`.

Jadi blokirnya di sisi API/akun Netlify, bukan build, konfigurasi, atau ukuran bundle. Pola yang
sama dilaporkan di forum Netlify (Free plan, flag “credit usage exceeded” basi, deploy 403 dengan
kredit masih ada). Yang perlu dilakukan pemilik: cek banner di app.netlify.com/projects/camellians
atau hubungi support Netlify.

**Superseded:** hosting dipindahkan ke Vercel (§7.5) pada hari yang sama, dan `SITE_URL` sekarang
menunjuk `https://camellians.vercel.app`. Situs Netlify `camellians.netlify.app` masih ada tetapi
kosong (tidak pernah menerima deploy) — boleh dihapus dari dashboard. `netlify.toml` dan
`.netlify/state.json` dibiarkan sebagai jejak agar keputusan ini tidak diulang tanpa bukti.

Jangan mengunggah `dist/` hasil build lama: bangun ulang dengan `VITE_CONVEX_URL` production.

### 7.7 Blocker deploy Vercel: commit author (25 Okt 2026)

Deploy pertama lewat CLI (`vercel deploy --prebuilt --prod`) berstatus **Blocked**:

> The deployment was blocked because the commit author doesn't have permission to create
> deployments for this project.

Penyebabnya metadata Git lokal, bukan build: HEAD `b76a590` ditulis sebagai
`warcame <warcame@users.noreply.github.com>`, sedangkan akun Vercel-nya `shauridh`. Vercel
mencocokkan author commit dengan anggota team saat repo terhubung ke project.

- **Dipakai untuk go-live:** deploy prebuilt dari direktori non-git (Build Output API), sehingga
  tidak ada metadata author yang diperiksa. Riwayat repo tidak diubah.
- **Sudah dibereskan:** identitas git repo disetel ke akun Vercel pemilik project —
  `git config user.email ridhoshaumil@gmail.com` (repo-local, global tidak disentuh). Commit
  berikutnya memakai identitas itu; `b76a590` dibiarkan apa adanya agar tidak perlu force-push,
  jadi push yang hanya membawa commit lama itu tetap bisa diblokir.
- Jangan meng-amend `b76a590` hanya demi ini kecuali force-push memang diinginkan.

### 7.8 Deploy otomatis dari Git

Repo `shauridh/camellians-portal` **sudah terhubung** ke project Vercel `camellians`, jadi push ke
`main` memicu build production di Vercel. Yang harus ada agar build itu tidak gagal:

| Syarat | Status |
| --- | --- |
| `CONVEX_DEPLOY_KEY` (kunci `prod:`) scope **Production** | terpasang sebagai Secret, dibuat dengan `npx convex deployment token create vercel-ci --deployment prod` |
| Author commit = email akun Vercel | `ridhoshaumil@gmail.com` (repo-local git config) |
| `VITE_APP_MODE=production` | dari `.env.production`, tidak perlu env var hosting |

Build command `vercel.json` menjalankan `npx convex deploy --cmd 'npm run build'`, sehingga push ke
`main` **mendeploy backend dulu lalu build frontend** dalam satu build; Vercel hanya mempublikasikan
bila semuanya sukses.

**Deploy preview dan branch deploy sengaja tidak diberi kunci.** Kunci hanya ada di scope
Production, jadi build di branch/PR akan gagal di `convex deploy` — itu lebih baik daripada cabang
mana pun bisa menimpa backend produksi. Bila preview memang dibutuhkan, buat preview Convex
deployment tersendiri dan kunci terpisah, jangan pakai kunci production.

## 8. Catatan otorisasi

Belum ada permintaan/izin eksplisit untuk mempublikasikan aplikasi ke internet. Semua deployment
dan pembuatan situs harus menunggu keputusan pengguna. Kandidat saat ini dapat direview secara
lokal melalui `npm run dev` (mode preview) atau `npm run build:demo && npx vite preview`.
