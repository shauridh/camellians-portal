# Keputusan arsitektur — Camellians

Terakhir diperbarui: 22 Oktober 2026 · Pemilik: Architect

## ADR-001 — Stack React/Vite + Convex

**Konteks:** Permintaan memakai skill Convex; aplikasi butuh data reaktif, otorisasi server, dan
deploy statis frontend.

**Opsi:** Supabase + SQL; backend Node kustom; Convex.

**Keputusan:** Convex untuk database, fungsi, dan auth; React + TypeScript + Vite untuk UI.

**Konsekuensi:** Tidak ada SQL/RLS; relasi dan keunikan dijaga di mutation. Frontend dapat
di-hosting di Vercel/Netlify. Butuh deployment Convex dan akun untuk menguji backend.

## ADR-002 — Dua adapter dengan satu kontrak (`PortalContext`)

**Konteks:** Skill mewajibkan mode preview tanpa backend dan production nyata, dengan perilaku UI
yang sama. Demo harus dapat dibangun sebelum backend siap.

**Keputusan:** `PortalValue`/`PortalActions` menjadi kontrak tunggal. `DemoPortalProvider`
menyimpan state memori; `ConvexPortalProvider` memetakan query/mutation Convex ke bentuk yang sama.
Halaman tidak mengimpor Convex atau data seed.

**Konsekuensi:** Mode preview tidak membuktikan keamanan. Perubahan kontrak harus diterapkan pada
dua adapter dan tipe domain.

## ADR-003 — Convex Auth Password

**Konteks:** Portal SPA butuh email/kata sandi, sesi, logout, dan role server. Integrasi harus
didukung Convex.

**Opsi:** Clerk (OIDC, butuh akun eksternal); Convex Auth Password; auth kustom.

**Keputusan:** Convex Auth dengan provider Password. Peran disimpan di tabel `profiles` yang
terhubung ke `users`, bukan di klaim klien.

**Konsekuensi:** Setup memerlukan `npx @convex-dev/auth` (JWT + SITE_URL). Belum ada reset kata
sandi/verifikasi email pada cakupan ini. Pendaftaran terbuka; admin mengendalikan akses melalui
kebijakan undangan/penonaktifan di masa depan.

## ADR-004 — Admin pertama melalui internalMutation

**Konteks:** Pendaftar pertama otomatis admin atau endpoint promosi publik berisiko eskalasi.

**Keputusan:** `profiles.grantAdminByEmail` adalah `internalMutation`, dijalankan dari dashboard
Convex/CLI oleh pengelola. Pendaftar baru selalu `warga`.

**Konsekuensi:** Ada langkah manual satu kali saat bootstrap. Tidak dapat dipanggil browser.

## ADR-005 — `makeFunctionReference` sebelum codegen

**Konteks:** Build frontend harus lulus sebelum `npx convex dev` membuat `convex/_generated/api`.
Skill melarang mengarang file generated.

**Keputusan:** Adapter production memakai `makeFunctionReference` bertipe eksplisit pada
`src/prod/apiRefs.ts`, dengan bentuk hasil mengikuti tipe domain. Setelah backend di-generate,
tim dapat bermigrasi ke `api` generated tanpa mengubah halaman.

**Konsekuensi:** Nama dan bentuk fungsi tidak diperiksa compiler terhadap implementasi Convex;
kesesuaian dijaga oleh review dan uji integrasi. Ini dicatat sebagai risiko pada ARCHITECTURE.

## ADR-006 — Poin limbah dihitung server, tarif diduplikasi kecil

**Konteks:** Poin adalah nilai ekonomi; tidak boleh dipercaya dari browser. Bundler Convex lebih
aman tidak mengimpor modul di luar folder `convex`.

**Keputusan:** Tarif dan fungsi poin ada di `src/domain/points.ts` (frontend, untuk estimasi) dan
`convex/lib/points.ts` (server, authoritative). Sebuah unit test membandingkan keduanya.

**Konsekuensi:** Duplikasi 20 baris; perubahan tarif harus mengubah dua file dan tes akan gagal
bila lupa.

**Status 0.2.0:** digantikan oleh ADR-011. Poin dan tarif dihapus.

## ADR-007 — Suara poling di tabel terpisah

**Konteks:** Menyimpan suara di dalam dokumen poll dapat menumbuhkan dokumen melewati batas dan
sulit menegakkan satu suara per pengguna.

**Keputusan:** Tabel `pollVotes` dengan index `by_poll_user`; keunikan diperiksa dalam mutation.
Query `polls.list` mengambil suara per poll.

**Konsekuensi:** N+1 query untuk jumlah poll kecil (maks. 100) — dapat diterima pada skala RW;
perlu agregasi bila skala meningkat.

## ADR-008 — Bukti kas berupa referensi teks, galeri berupa tautan

**Konteks:** Unggah berkas memerlukan Convex storage, validasi tipe/ukuran, dan alur moderasi yang
belum diminta.

**Keputusan:** Transaksi menyimpan `proof` (nomor kuitansi/nota/tautan arsip). Galeri menerima
`imageUrl` publik opsional dan memakai sampul gradien bila kosong.

**Konsekuensi:** Tidak ada unggahan langsung; foto harus dihosting di tempat lain. Dicatat sebagai
pekerjaan lanjutan.

## ADR-009 — PWA shell-only, tanpa antrean mutasi offline

**Konteks:** Klaim sinkronisasi offline memerlukan antrean, retry, idempotensi, dan resolusi
konflik yang diuji.

**Keputusan:** Service worker hanya menyimpan shell/aset dengan network-first untuk navigasi dan
stale-while-revalidate untuk aset. Request lintas origin (Convex/auth) tidak diintersepsi.

**Konsekuensi:** Aplikasi dapat dibuka offline dengan shell/empty state. Antrean mutasi ditambahkan
kemudian dan dijelaskan di ADR-020; service worker tetap tidak mengintersepsi request Convex.

## ADR-010 — Verifikasi peran di backend, bukan hanya UI

**Konteks:** Menyembunyikan tombol bukan kontrol akses.

**Keputusan:** Setiap query/mutation terlindungi memanggil `requireProfile`/`requireAdmin`.
Deposit warga difilter dengan `householdId` dari profil sesi; peran tidak diterima dari argumen
klien.

**Konsekuensi:** Pesan error generik untuk sesi tidak valid; UI tetap menampilkan penjelasan
melalui toast. Wajib diuji pada deployment nyata (belum dilakukan).

## ADR-011 — Setoran per rumah, peringkat tanpa poin

**Konteks:** Rekap per individu menyulitkan warga memeriksa kontribusi rumah, dan skema poin
menambah aturan nilai tukar yang tidak dibutuhkan.

**Keputusan:** `households` menjadi entitas direktori sekaligus pemilik setoran. Pemasukan `kas`
dan `deposits` menyimpan `householdId`; `profiles.householdId` menautkan akun ke rumah.
Peringkat memakai total kilogram terverifikasi per rumah; tidak ada poin. (Digantikan ADR-012:
peringkat memakai nilai rupiah setoran terverifikasi.)

**Konsekuensi:** Akun tanpa rumah tidak dapat mencatat setoran. Rumah yang masih tertaut akun
atau memiliki riwayat setoran tidak dapat dihapus. Sejak 0.3.0 penautan dilakukan lewat klaim
mandiri yang disetujui pengurus (ADR-013).

## ADR-012 — Dua alur limbah dengan satuan berbeda dalam satu setoran

**Konteks:** Warga menyetor minyak jelantah (cairan) dan botol plastik (padatan) pada waktu yang
sama. Dua formulir terpisah menyulitkan pencatatan dan verifikasi.

**Keputusan:** Satu dokumen `deposits` menyimpan `minyakMl` dan `botolGr`; formulir memakai
satuan ml/L untuk minyak dan gr/kg untuk botol. Nilai rupiah dihitung dari harga per liter dan
per kilogram yang ditetapkan pengurus. Peringkat memakai nilai rupiah terverifikasi agar kedua
jenis dapat dibandingkan.

**Konsekuensi:** Konversi dilakukan di klien (ml → L, gr → kg) dan divalidasi server. Perubahan
harga berlaku surut pada nilai yang dihitung ulang, bukan pada nominal yang pernah dibayarkan.

## ADR-013 — Rumah didaftarkan pengurus, diklaim warga, disetujui pengurus

**Konteks:** Direktori rumah harus rapi, tetapi pengurus tidak seharusnya mengetik data keluarga
setiap warga. Warga perlu memilih rumah sendiri tanpa bisa menempati rumah orang lain.

**Keputusan:** Pengurus mendaftarkan rumah sebagai blok + nomor (`status: belum_dihuni`). Warga
memilih rumah kosong saat mendaftar (opsional) atau dari Profil; mutation `claim` mengubah status
menjadi `menunggu`, dan `review` menyetujui/menolak. Tautan `profiles.householdId` hanya aktif
setelah disetujui.

**Konsekuensi:** Diperlukan query publik `households:openForSignup` yang hanya membuka alamat
rumah kosong. Pilihan saat daftar disimpan di `localStorage` karena sesi belum aktif; kegagalan
claim tidak boleh menghalangi login — warga dapat mengulang dari Profil.

## ADR-014 — Pengaturan cluster dipisah dari Profil

**Konteks:** Profil warga dan pengurus harus fokus pada akun. Nominal iuran, harga limbah, dan
ikon aplikasi adalah acuan bersama yang hanya boleh diubah pengurus.

**Keputusan:** Halaman `/pengaturan` khusus pengurus, dengan item navigasi tambahan yang disaring
`navForRole`. Profil warga hanya memuat data keluarga, pilihan rumah, dan kata sandi; profil
pengurus memuat data personal, kata sandi, dan pengelolaan akun pengurus.

**Konsekuensi:** Bottom navigation pengurus berisi enam item (warga lima). Rute dilindungi di
komponen (redirect ke beranda) dan menu disembunyikan untuk warga.

## ADR-015 — Ikon aplikasi sebagai data URL di dokumen pengaturan

**Konteks:** Pengurus perlu mengganti ikon tanpa deployment ulang, sedangkan unggahan berkas
memerlukan Convex storage dan alur moderasi.

**Keputusan:** Ikon dipotong persegi 256×256 di browser, disimpan sebagai data URL PNG pada
dokumen `settings`, dibatasi 400 kB, dan dipakai untuk header serta favicon. Menghapus ikon
mengosongkan field dan mengembalikan glyph camellia bawaan.

**Konsekuensi:** Ukuran dokumen pengaturan bertambah; belum ada pemrosesan/server-side thumbnail.
Bila ikon ingin dipakai pada manifest PWA perlu langkah lanjutan.

## ADR-016 — Identitas hijau Camellians

**Konteks:** Merek maroon sebelumnya tidak selaras dengan tema lingkungan/cluster hijau dan
diminta diselaraskan untuk warga maupun pengurus, termasuk ikon.

**Keputusan:** Seluruh token warna brand diganti hijau (`--brand #2f7d5b`, `--brand-strong
#1f6044`), gradien hero/login memakai keluarga hijau, dan ikon camellia (SVG + PNG 192/512)
memakai kelopak hijau. Amber tetap untuk status menunggu dan merah untuk risiko.

**Konsekuensi:** Kontras teks di atas tombol hijau diperiksa; aset ikon harus dibuat ulang lewat
`scripts/generate-icons.mjs` bila warna berubah lagi. Cache service worker perlu dinaikkan agar
favicon/manifest baru tidak tertahan cache lama.

## ADR-017 — Setoran limbah tanpa verifikasi

**Konteks:** Verifikasi ganda memperlambat pencatatan dan menambah beban pengurus; setoran
limbah bersifat fisik dan sudah diserahkan ke bank sampah.

**Keputusan:** `createDeposit` menulis status `terverifikasi`; UI tidak menampilkan filter,
kolom, atau aksi verifikasi. `setDepositStatus` dihapus dari kontrak portal (mutation backend
tidak lagi dipanggil klien).

**Konsekuensi:** Kesalahan input harus dikoreksi lewat penghapusan/penyesuaian data oleh
pengurus, bukan antrean verifikasi. Nilai tabungan dan peringkat berubah segera setelah simpan.

## ADR-018 — Blok rumah disimpan di dokumen pengaturan

**Konteks:** Daftar blok sebelumnya hardcoded A–F, sedangkan cluster memakai A–K dan dapat
berkembang.

**Keputusan:** `settings.blocks` menyimpan daftar blok (default A–K). Nilai dinormalisasi kapital
1–2 huruf, unik, terurut, minimal satu. Pengaturan menyediakan tambah/hapus; direktori
menggabungkan daftar ini dengan blok rumah yang sudah ada agar rumah lama tidak hilang.

**Konsekuensi:** Menghapus blok tidak menghapus rumah; blok lama tetap muncul di direktori.
Perlu validasi server saat menyimpan pengaturan dan saat menambah rumah.

## ADR-019 — Tombol kosongkan pada wrapper input

**Konteks:** Input `type="search"` menampilkan tombol X bawaan browser yang tidak konsisten dan
menutupi teks; input lain tidak punya cara cepat mengosongkan.

**Keputusan:** Komponen `Input` membungkus elemen asli dengan `.input-shell` dan menampilkan
tombol X saat ada nilai, disembunyikan hingga hover/fokus. Tombol mengosongkan nilai terkontrol
lewat setter native + event `input`, sehingga semua pemanggil lama tetap bekerja. Tombol bawaan
search dan spinner number disembunyikan.

**Konsekuensi:** Wrapper menambah satu elemen pada markup form; selector CSS yang mengandalkan
input sebagai anak langsung perlu disesuaikan (mis. `.waste-input-row > .input-shell`). Tombol
tidak muncul untuk input tanggal/read-only.

## ADR-020 — Antrean tulis offline dengan kunci idempotensi di server

**Konteks:** Form produksi terlihat selesai walau koneksi putus di tengah panggilan. Dua kegagalan
berbeda harus dibedakan: request yang tidak pernah sampai, dan request yang sudah commit tetapi
responsnya hilang. Yang kedua tidak boleh dikirim ulang menjadi baris kedua. Sinkronisasi penuh
(konflik antarperangkat) tetap di luar lingkup; ADR-009 hanya membahas cache shell.

**Opsi:** (a) antrean tanpa kunci, dedupe berdasarkan isi; (b) kunci idempotensi per panggilan yang
disimpan server; (c) last-write-wins di server tanpa antrean klien.

**Keputusan:** (b). `queueFailedWrites` membuat `crypto.randomUUID()` sebelum panggilan pertama,
mengirimnya sebagai `clientKey` pada mutation, dan menyimpan kunci yang sama bila gagal karena
jaringan. Mutation yang membuat data memanggil `claimWriteKey` sebelum validasi: bila kunci sudah
tercatat untuk akun itu, mutation berhenti; bila belum, kunci dicatat di `clientWrites` dalam
transaksi yang sama dengan insert. Klaim yang diikuti error validasi ikut rollback. Kunci disimpan
7 hari lalu dipangkas bertahap, dan hanya berlaku untuk akun pemiliknya.

**Konsekuensi:** Kunci bergantung pada klien yang jujur; klien yang mengirim kunci sembarang hanya
memblokir dirinya sendiri. Mutation yang menimpa (update/patch/delete) tidak memakai kunci karena
sifatnya sudah idempoten. Replay ke Convex sungguhan belum diuji (TC-41, TC-32).
