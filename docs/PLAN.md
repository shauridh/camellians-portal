# Rencana kerja — Camellians

Terakhir diperbarui: 23 Oktober 2026 · Pemilik: PM + Lead

## Milestone

| Milestone | Cakupan | Gate |
| --- | --- | --- |
| M1 Fondasi | Scaffold Vite/TS, token visual, kontrak portal, aturan domain + tes | Typecheck & unit test lulus |
| M2 Backend | Schema, auth, otorisasi, seluruh fungsi domain | Code review kontrak; build frontend tidak rusak |
| M3 Alur warga | Beranda, kas baca, limbah, informasi, agenda, galeri, poling | Verifikasi browser preview |
| M4 Alur admin | Form kas, verifikasi limbah, jadwal, konten, agenda, galeri, poling | Verifikasi browser preview dengan peran admin |
| M5 PWA & rilis | Manifest/SW/ikon, konfigurasi Vercel/Netlify, dokumentasi | Build preview & production, cek bundel, QA gate |
| M6 Backend nyata | Deploy Convex, auth, uji isolasi peran, uji produksi | Belum dimulai — butuh akun/kredensial |

## Daftar task

| ID | REQ/AC | Pekerjaan | Dependensi | Pemilik | Status | Bukti |
| --- | --- | --- | --- | --- | --- | --- |
| TASK-01 | REQ-12 | Scaffold Vite + React + TS, paket, tsconfig, Vite test config | — | Lead | done | `package.json`, `vite.config.ts`, build lulus |
| TASK-02 | REQ-01,03,04,09,10 | Aturan murni kas/limbah/poling/akses + unit test | TASK-01 | Backend | done, direvisi 0.3.0 | `src/domain/*`, 20 tes lulus (kas/rumah/limbah/usia) |
| TASK-03 | REQ-01..09 | Kontrak `PortalContext` + adapter demo memori (rumah + anggota) | TASK-02 | Frontend | done, direvisi 0.2.0 | `src/app/portal.tsx`, `src/demo/*` |
| TASK-04 | REQ-01,02 | Halaman kas, filter, ringkasan, grafik, form admin | TASK-03 | Frontend | done | `src/pages/KasPage.tsx`, diverifikasi browser |
| TASK-05 | REQ-03,04,05 | Halaman limbah, setoran, verifikasi, jadwal CRUD | TASK-03 | Frontend | done | `src/pages/LimbahPage.tsx` |
| TASK-06 | REQ-06 | Informasi: filter, baca, tulis/ubah/hapus admin | TASK-03 | Frontend | done | `src/pages/InformasiPage.tsx` |
| TASK-07 | REQ-07 | Agenda: tab, RSVP, CRUD admin | TASK-03 | Frontend | done | `src/pages/AgendaPage.tsx` |
| TASK-08 | REQ-08 | Galeri: filter, lightbox, CRUD admin | TASK-03 | Frontend | done | `src/pages/GaleriPage.tsx` |
| TASK-09 | REQ-09 | Poling: pilih opsi, hasil, buat/tutup/hapus | TASK-03 | Frontend | done | `src/pages/PolingPage.tsx` |
| TASK-10 | REQ-10 | Auth Convex + schema/fungsi backend + adapter production | TASK-01,02 | Backend | done | `convex/*`, `src/prod/*`; Cloud dev `sensible-turtle-303`, production belum |
| TASK-11 | REQ-11 | PWA manifest, SW, ikon, responsif, aksesibilitas | TASK-04..09 | Frontend | done | `public/*`, pendaftaran SW diverifikasi |
| TASK-12 | REQ-12 | README, docs, konfigurasi Vercel/Netlify, CHANGELOG | semua | Lead | done | `README.md`, `docs/*`, `vercel.json`, `netlify.toml` |
| TASK-13 | — | QA kandidat dengan backend Convex nyata + dua akun | TASK-10, kredensial | QA | done (dev) | Cloud dev: login, klaim, isolasi, realtime; production pending |
| TASK-14 | — | Uji mobile 390px & keyboard penuh dengan browser terlihat | TASK-11 | QA | ready | emulasi viewport terbatas saat jendela browser tidak terlihat |
| TASK-15 | — | Unggah foto langsung ke Convex storage (bila diminta) | keputusan scope | Frontend | backlog | di luar cakupan saat ini |

## Revisi 0.3.0 — Camellians

| ID | Pekerjaan | Status | Bukti |
| --- | --- | --- | --- |
| REV-01 | Profil warga & pengurus dirampingkan; kartu kontribusi dihapus | done | `ProfilPage.tsx` |
| REV-02 | Setelan cluster (iuran, harga, ikon) khusus pengurus | done | `SetelanPage.tsx`, `settings.ts` |
| REV-03 | Rumah didaftarkan blok + nomor; warga memilih; pengurus menyetujui | done (demo) | `households.ts`, `WargaPage.tsx`, `ProfilPage.tsx` |
| REV-04 | Bayar iuran dari portal + verifikasi pengurus | done (demo) | `kas.ts`, `KasPage.tsx` |
| REV-05 | Mutasi kas privat per rumah | done | `householdMutations`, query `kas:list` |
| REV-06 | Limbah minyak & botol dalam satu setoran, satuan ml/L & gr/kg | done | `LimbahPage.tsx`, `waste.ts` |
| REV-07 | Peringkat tanpa nama pemilik; penjemputan dihapus | done | `waste.ts`, UI |
| REV-08 | Rebrand Camellians + ikon bunga camellia | done | `BrandMark.tsx`, `public/*`, manifest |
| REV-09 | Perbaikan layout mobile (tab, tabel, kartu, profil) | done | `src/styles.css`, tinjauan 390×844 |
| REV-10 | QA backend nyata | backlog | butuh deployment Convex |

## Revisi 0.4.0 — Camellians

| ID | Pekerjaan | Status | Bukti |
| --- | --- | --- | --- |
| REV-11 | Nama aplikasi menjadi Camellians + palet hijau menyeluruh | done | `styles.css`, `BrandMark.tsx`, manifest |
| REV-12 | Ikon camellia hijau (SVG + PNG) | done | `favicon.svg`, `scripts/generate-icons.mjs`, `public/icons/*` |
| REV-13 | Setoran limbah tanpa verifikasi | done | status langsung `terverifikasi`; kolom/aksi verifikasi dihapus |
| REV-14 | Jual limbah: submenu minyak/botol + nominal otomatis | done | `LimbahPage.tsx`, `saleAmount` |
| REV-15 | Input memiliki tombol kosongkan konsisten | done | `Input` di `components/ui.tsx` |
| REV-16 | Rincian transaksi minimalis | done | modal `KasPage.tsx` |
| REV-17 | Badge kategori informasi solid | done | `InformasiPage.tsx` |
| REV-18 | Direktori blok A–K + akordeon rumah/anggota | done | `WargaPage.tsx` |
| REV-19 | Pengelolaan blok oleh pengurus | done | `settings.blocks`, `SetelanPage.tsx`, Convex |
| REV-20 | Layout data keluarga ringkas | done | `ProfilPage.tsx` |
| REV-21 | QA backend nyata 0.4.0 | backlog | butuh deployment Convex |
| REV-22 | Tiga bahan jadi varian `Card`, skala radius/huruf dikunci, CSS mati dihapus | done | `components/ui.tsx`, `styles-glass.css`, `styles.css`; `qa/css-inventory.mjs`, `qa/prune-css.mjs`, `qa/diff-styles.mjs` |
| REV-23 | Satu nama per tujuan: Setelan, dan Kas & Limbah menggantikan Tabungan | done | `app/nav.ts`, `app/PortalApp.tsx`, rute `/setelan` & `/kas-limbah` dengan pengalihan rute lama |

## Urutan dan pemilik

1. Fondasi & aturan domain (Lead/Backend).
2. Kontrak portal dan adapter demo (Frontend) — memblokir seluruh halaman.
3. Halaman warga lalu form admin (Frontend).
4. Backend Convex paralel setelah schema disepakati.
5. PWA, dokumentasi, QA preview (Lead/QA).

## Status ringkas

- Implementasi fitur: **12/12 task lama + revisi 0.3.0/0.4.0 selesai** untuk mode preview.
- QA backend nyata: **0/4** (belum dapat dijalankan tanpa deployment).
- QA preview 0.4.0: 23/27 lulus; detail di `QA.md`.
