# Arsitektur — Camellians

Terakhir diperbarui: 23 Oktober 2026 · Pemilik: Architect/Tech Lead

## 1. Batas sistem

```
Browser (React 19 + Vite 8, PWA)
  ├─ src/main.tsx            memilih entry berdasarkan VITE_APP_MODE
  ├─ preview entry           DemoPortalProvider (state memori, tanpa jaringan)
  └─ production entry        ConvexAuthProvider → ConvexPortalProvider
                                   │ query / mutation
                                   ▼
                          Convex deployment
                          ├─ authTables + profiles
                          ├─ domain tables (kas, waste, konten, polls)
                          └─ Convex Auth (Password)
```

- Semua aturan bisnis authoritative ada di fungsi Convex. Mode preview meniru kontrak dan
  pemeriksaan peran untuk keperluan demo, bukan jaminan keamanan.
- `src/app/portal.tsx` mendefinisikan kontrak `PortalValue`/`PortalActions` yang dipakai kedua
  adapter. Halaman tidak mengetahui backend yang aktif.
- `PortalContext` menjadi satu-satunya sumber data UI.

## 2. Pemilihan mode

| `VITE_APP_MODE` | Entry | Backend | Data |
| --- | --- | --- | --- |
| tidak disetel / `preview` | `main.preview.tsx` | tidak ada | memori, data contoh lengkap |
| `production` | `main.prod.tsx` | Convex + Convex Auth | database nyata |
| nilai lain | — | — | aplikasi menolak dengan pesan konfigurasi |

Karena cabang mode berupa konstanta build (`import.meta.env`), bundel production tidak memuat
modul demo; hal ini diperiksa pada hasil build. Nilai tak dikenal ditolak di runtime.

## 3. Model data Convex

| Tabel | Field penting | Index | Catatan akses |
| --- | --- | --- | --- |
| `profiles` | userId → users, name, email, role, unit, householdId? | by_user, by_role, by_household | Dibuat saat login pertama dengan role `warga`; admin melalui internalMutation/promosi |
| `households` | block, number, address, status (belum_dihuni/menunggu/terverifikasi), claims[{id,userId,name,createdAt}]?, members[{id,name,birthDate,gender,relation,vehicleType?,plateNumber?}], claimedByUserId?, claimedByName?, claimedAt?, createdAt | by_block, by_address | Baca semua user login; semua rumah dapat diajukan akun warga; tambah/ubah/hapus & persetujuan admin per akun |
| `kas` | date, kind, category, description, amount, note?, proof?, householdId?, householdLabel?, status, method?, period?, createdByName, verifiedByName? | by_date | Warga baca kas umum & mutasi rumahnya; bayar iuran warga; catat/verifikasi admin |
| `deposits` | householdId → households, householdLabel, recordedById, recordedByName, date, minyakMl, botolGr, status (langsung `terverifikasi`), note? | by_date, by_household | Warga baca setoran rumahnya; admin baca semua. Setoran baru langsung dihitung pada tabungan/peringkat |
| `settings` | key `app`, kasNominal, minyakPerLiter, botolPerKg, blocks[], iconDataUrl?, updatedAt | by_key | Baca semua user login; tulis admin |
| `posts` | title, category, excerpt, body, publishedAt, pinned, author | by_publishedAt | Baca semua; tulis admin |
| `agenda` | title, date, startTime, endTime, location, description, category | by_date | Baca semua; tulis admin |
| `rsvps` | agendaId, userId, name, attending, guestCount | by_agenda, by_agenda_user | Satu per warga per agenda |
| `gallery` | title, date, category, description, imageUrl?, cover | by_date | Baca semua; tulis admin |
| `polls` | question, description, options[{id,label}], status, closesAt?, createdAt, createdByName | by_createdAt | Baca semua; buat/ubah admin |
| `pollVotes` | pollId, userId, optionId, votedAt | by_poll, by_poll_user, by_user | Dibuat oleh warga login; unik per poll+user |

Relasi memakai `v.id(...)`; tidak ada foreign key/cascade otomatis. Penghapusan agenda dan
poling menghapus turunannya secara eksplisit dalam satu mutation.

## 4. Kontrak fungsi (dipakai adapter)

| Modul | Query | Mutation / action |
| --- | --- | --- |
| profiles | `me`, `admins` | `ensure`, `updateProfile`, `promoteByEmail`, `changePassword` (action), internal `grantAdminByEmail` |
| households | `list`, `openForSignup` (tanpa sesi) | `save`, `remove`, `claim`, `review(id, userId, approve)`, `saveFamily` |
| kas | `list` (mutasi difilter per rumah) | `create`, `remove`, `pay`, `setStatus` |
| waste | `deposits`, `leaderboard` | `createDeposit` (langsung terverifikasi), `recordSale` |
| settings | `get` | `save` (iuran, harga, blok, ikon) |
| info | `list` | `create`, `update`, `remove` |
| agenda | `list` | `create`, `update`, `remove`, `setRsvp` |
| gallery | `list` | `create`, `update`, `remove` |
| polls | `list` | `create`, `vote`, `setStatus`, `remove` |

Nilai balik query memakai bentuk domain frontend (`id` string, `rsvps[]`, `votes[]`) agar UI
tidak bergantung pada bentuk dokumen mentah. Validasi argumen memakai `v.*` dan helper
`convex/lib/validate.ts`; tanggal lahir anggota divalidasi di `households:save`.

## 5. Aturan bisnis kritis

- **Saldo** = Σ masuk − Σ keluar. Nominal integer rupiah > 0. Pemasukan kas wajib memilih
  rumah; pengeluaran tidak. Nama pencatat tetap tercatat pada transaksi.
- **Kas historis:** pengurus boleh memilih tanggal lampau. Iuran warga memakai periode
  `YYYY-MM` dari tanggal transaksi, sehingga pembayaran lama menutup bulan yang benar dan
  tidak dapat tercatat ganda untuk rumah + bulan yang sama.
- **Pembayaran iuran:** warga membuat transaksi `menunggu` untuk rumahnya dengan nominal dari
  `settings`; pengurus memverifikasi. Bulan yang sudah menunggu/terverifikasi tidak dapat
  dibayar ulang. Mutasi kas rumah difilter dari `profiles.householdId`, bukan argumen klien.
- **Setoran limbah per rumah:** satu rumah mengumpulkan banyak setoran; satu setoran menyimpan
  `minyakMl` dan `botolGr` sehingga kedua jenis dapat disetor bersamaan. Mutation `createDeposit`
  menulis status `terverifikasi`, sehingga setoran langsung dijumlahkan pada tabungan dan
  peringkat. Tidak ada antrean/aksi verifikasi pada kontrak portal. Tidak ada poin.
- **Peringkat limbah:** rumah diurutkan dari nilai rupiah setoran
  (`minyakMl/1000 × harga minyak + botolGr/1000 × harga botol`), alamat sebagai pemecah seri.
  Yang ditampilkan hanya nomor rumah. Warga hanya dapat mencatat setoran rumahnya sendiri.
- **Penjualan limbah:** pengurus memilih jenis minyak/botol dan jumlah; nominal dihitung dari
  harga pengaturan (bukan input bebas), lalu dicatat sebagai pemasukan kas terverifikasi.
- **Beberapa akun per rumah:** `households.claims[]` menampung pengajuan dari akun berbeda;
  satu akun hanya boleh punya satu pengajuan aktif. Rumah kosong berubah menjadi `menunggu`,
  sedangkan rumah yang sudah `terverifikasi` tetap terverifikasi saat anggota keluarga lain
  mengajukan. Pengurus menyetujui tiap akun; persetujuan menautkan `profiles.householdId` akun
  tersebut tanpa melepas akun lain. Penolakan hanya menghapus pengajuan akun itu dan
  mengembalikan rumah ke `belum_dihuni` bila tidak ada pengajuan tersisa dan belum terverifikasi.
  Data lama dengan satu `claimedBy*` tetap dibaca sebagai pengajuan.
- **Pendaftaran rumah:** pengurus mendaftarkan blok + nomor. Warga memilih rumah dari seluruh
  direktori saat daftar (disimpan sementara di `localStorage`) atau dari Profil; pilihan pada
  rumah kosong menandai `menunggu`, dan `review` menyetujui/menolak. Tautan aktif hanya setelah
  disetujui.
- **Setelan:** nominal iuran, harga limbah, dan daftar blok (default A–K) tersimpan pada satu
  dokumen `settings`; ikon aplikasi berupa data URL PNG 256×256 (maks. 400 kB) dan dipakai
  header + favicon. Blok dinormalisasi kapital 1–2 huruf, unik, minimal satu blok aktif.
- **Kependudukan:** usia dihitung dari tanggal lahir; kategori anak <18, dewasa 18–59, lansia 60+.
  Ulang tahun yang jatuh dalam 7 hari dihitung dengan pembungkus tahun (mis. 30 Des → 2 Jan).
- **Poling** menerima suara hanya saat status `aktif`, batas waktu belum lewat, opsi valid, dan
  belum ada suara dari user tersebut. Reopen menetapkan batas waktu baru 7 hari.
- **Admin pertama** hanya lewat `profiles:grantAdminByEmail` (internalMutation). Tidak ada
  endpoint publik promosi peran dan pendaftar pertama tidak otomatis admin.
- **Isolasi data** warga ditegakkan di query `waste:deposits`, bukan penyaringan di browser.

## 6. Autentikasi

- Convex Auth provider Password, diakses lewat `ConvexAuthProvider` dan `useAuthActions`.
- Halaman production: form masuk/daftar email + kata sandi (minimal 8 karakter). Saat daftar,
  warga dapat memilih rumah dari query publik `households:openForSignup` (hanya alamat + status,
  tanpa data penghuni); pilihan ditautkan otomatis setelah profil siap (`pending-household` di
  `localStorage`) dan disetujui pengurus.
- Profil dibuat oleh mutation `profiles.ensure` setelah sesi aktif; nama diambil dari akun auth.
  `ConvexPortalProvider` menahan query domain sampai `profiles.me` tersedia agar pendaftaran
  pertama tidak menabrak query yang mensyaratkan profil.
- Sesi disimpan library auth; tidak ada token di kode atau dokumentasi.
- `getAuthUserId` dipakai di setiap query/mutation terlindungi; query anonim ditolak.

## 7. Frontend

- React Router (`BrowserRouter`) dengan shell `PortalLayout`; tab warga: `/`, `/kabar`,
  `/kas-limbah`, `/warga`, `/profil`; pengurus mendapat `/setelan`. Tab internal memakai `?tab=`
  (Kabar: informasi/agenda/galeri/poling; Kas & Limbah: kas/limbah). Rute lama `/tabungan`,
  `/pengaturan`, `/kas`, `/limbah`, dan tab Kabar lama diarahkan ulang tanpa membuang query string; 404
  untuk sisanya. Menu disaring dengan `navForRole` agar Setelan hanya tampil bagi pengurus.
- Data diturunkan dengan fungsi murni `src/domain/*` (dipakai juga oleh unit test) agar hasil
  UI konsisten antara mode preview dan production.
- Error dari mutation Convex dibersihkan (`cleanErrorMessage`) sebelum masuk ke state form;
  header request dan stack trace tidak ditampilkan ke warga.
- Komponen bersama: Button, Input, Select, Textarea, Card, Badge, Modal, Progress, Segmented,
  EmptyState, ConfirmDialog, Toast, DateTile, CashFlowChart.
- **Sistem visual.** `Card` menerima `material` bertipe `"kaca" | "kertas" | "papan"` (default
  `kaca`) yang menjadi kelas `.card--<bahan>`. Tiap bahan punya satu blok token di
  `styles-glass.css` (`--kaca-*`, `--kertas-*`, `--papan-*`); CSS halaman hanya mengatur
  tipografi dan tata letak kartu, tidak pernah latar/bingkai/bayangannya. Skala radius
  (`--radius-xs`…`--radius-2xl`, `--radius-pill`) dan skala huruf (`--text-2xs`…`--text-6xl`,
  lantai 12px) didefinisikan sekali di `styles.css`; tidak ada deklarasi `font-size`/`border-radius`
  berharga px di luar token, kecuali `border-radius: 50%`, sudut `0`, dan `clamp()` untuk judul hero.
- Intro preview diisolasi penuh dari `convex/_generated` dan provider auth.

## 8. Lingkungan dan konfigurasi

| Variabel | Lingkup | Rahasia | Catatan |
| --- | --- | --- | --- |
| `VITE_APP_MODE` | frontend build | tidak | `preview` / `production` |
| `VITE_CONVEX_URL` | frontend | tidak | URL `.convex.cloud`; divalidasi sebagai http(s) |
| `CONVEX_DEPLOY_KEY` | CI/hosting | ya | Jangan diberi prefix `VITE_` |
| `SITE_URL` | Convex | tidak | Origin auth, diatur terpisah per deployment |
| `JWT_PRIVATE_KEY`, `JWKS` | Convex | ya | Diisi `npx @convex-dev/auth` |

## 9. Risiko teknis

1. Backend berjalan pada **Convex Cloud development** (`camellians` / `sensible-turtle-303`) dengan
   `SITE_URL` lokal. Daftar/login, klaim rumah, persetujuan pengurus, isolasi mutasi rumah, dan
   realtime sudah terbukti; production deployment dan origin HTTPS belum (lihat QA).
2. `makeFunctionReference` dipakai alih-alih `api` generated agar build production tidak
   bergantung pada codegen. Kontraknya dijaga manual lewat `src/prod/apiRefs.ts` dan tipe domain;
   setelah `npx convex dev`, opsi migrasi ke `api` didokumentasikan di DECISIONS.
3. Urutan sesi → profil warga → klaim rumah sudah terbukti pada Cloud dev, termasuk dua akun
   berlainan rumah; yang belum diuji adalah dua pengajuan **bersamaan** lewat UI.
4. Skala data dibatasi `take()`; bila cluster tumbuh besar perlu pagination.
5. Ikon kustom disimpan sebagai data URL di dokumen pengaturan, bukan object storage; ukuran
   dibatasi 400 kB dan belum ada pemrosesan gambar di server.

## 10. Integrasi dan ketergantungan

- Convex (database, fungsi, auth), React, React Router, Lucide (ikon).
- Tidak ada layanan pihak ketiga lain (email/pembayaran) pada cakupan ini.
- Hosting frontend: Vercel atau Netlify; konfigurasi keduanya disediakan.
