# Indeks dokumentasi — Camellians

Terakhir diperbarui: 23 Oktober 2026

## Mulai di sini

1. [README](../README.md) — ringkasan produk, quickstart preview, setup Convex/Auth, deployment.
2. [PRD](PRD.md) — masalah, pengguna, kebutuhan `REQ-*`, acceptance criteria `AC-*`.
3. [ARCHITECTURE](ARCHITECTURE.md) — batas frontend/backend, model data, kontrak fungsi, keamanan.
4. [UX](UX.md) — alur, peta halaman, token visual, state, responsif, aksesibilitas.
5. [PLAN](PLAN.md) — milestone, task `TASK-*`, dependensi, status implementasi.
6. [STATUS](STATUS.md) — fase aktif, progres berbukti, blocker, langkah berikutnya.
7. [QA](QA.md) — matriks kebutuhan→test, hasil `TC-*`, bug, rekomendasi rilis.
8. [RELEASE](RELEASE.md) — kandidat, environment, rollback, smoke test, otorisasi.
9. [DECISIONS](DECISIONS.md) — `ADR-*` pilihan teknis dan konsekuensinya.
10. [USER-GUIDE](USER-GUIDE.md) — panduan warga dan pengurus.
11. [CHANGELOG](../CHANGELOG.md) — perubahan versi.
12. [Alur login](flow-login.html) — diagram masuk, pendaftaran, pengajuan rumah, dan peta halaman (versi gambar: [flow-login.png](flow-login.png)).

## Status cepat

- Implementasi fitur: **revisi 0.4.0 selesai** untuk mode preview.
- Unit test domain: **25/25 pass**.
- Build preview & production: **lulus**.
- Backend **Convex Cloud dev** (`camellians` / `sensible-turtle-303`): lulus untuk daftar/login,
  klaim + persetujuan rumah, iuran, isolasi mutasi rumah, dan realtime dua sesi.
- Convex Cloud **production**, origin HTTPS, dan perangkat fisik belum diuji.
- Status rilis: **not_ready**; kandidat preview siap direview.

## Melanjutkan pekerjaan

Baca [STATUS](STATUS.md) dan [PLAN](PLAN.md) lebih dulu, lalu periksa keadaan workspace karena
belum ada commit git. Titik melanjutkan utama:

1. **Production Cloud:** dev deployment sudah aktif dan teruji. Untuk production, jalankan
   `npx convex deploy`, setel `SITE_URL` ke origin HTTPS, lalu promosikan admin melalui
   `profiles:grantAdminByEmail`.
2. **QA backend:** akses anonim, auto-claim rumah setelah daftar, isolasi mutasi kas per rumah,
   login/logout, dua sesi realtime, validasi blok/harga di server, konfigurasi production tanpa URL.
3. **QA mobile & aksesibilitas menyeluruh:** perangkat fisik, keyboard, fokus modal.
4. **Opsional lanjutan (belum diminta):** unggah foto ke Convex storage, notifikasi, ekspor kas.

## Sumber kebenaran

- Kode adalah sumber kebenaran perilaku; dokumen ini mengikuti implementasi, bukan sebaliknya.
- ID (`REQ-*`, `AC-*`, `TASK-*`, `TC-*`, `ADR-*`) dipakai untuk merujuk tanpa menyalin detail.
- Jangan menuliskan secret, token, atau data pribadi nyata ke dokumentasi atau screenshot.
