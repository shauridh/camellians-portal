import type {
  AgendaItem,
  AppSettings,
  GalleryItem,
  Household,
  InfoPost,
  KasTransaction,
  Poll,
  User,
  WasteDeposit,
} from "../types";
import { formatMonth, toISODate } from "../domain/format";

export interface SeedData {
  households: Household[];
  users: User[];
  kas: KasTransaction[];
  deposits: WasteDeposit[];
  settings: AppSettings;
  posts: InfoPost[];
  agenda: AgendaItem[];
  gallery: GalleryItem[];
  polls: Poll[];
}

function shiftDays(base: Date, days: number): string {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return toISODate(next);
}

function birthday(now: Date, age: number, dayOffset = 0): string {
  const moment = new Date(now);
  moment.setDate(moment.getDate() + dayOffset);
  return toISODate(new Date(moment.getFullYear() - age, moment.getMonth(), moment.getDate()));
}

function monthKeyOf(date: Date): string {
  return toISODate(date).slice(0, 7);
}

export const DEMO_SETTINGS: AppSettings = {
  kasNominal: 80_000,
  minyakPerLiter: 6_000,
  botolPerKg: 2_500,
  blocks: "ABCDEFGHIJK".split(""),
};

export function createSeed(now = new Date()): SeedData {
  const period = monthKeyOf(now);

  const households: Household[] = [
    {
      id: "h-01",
      block: "A",
      number: "05",
      address: "Blok A No. 05",
      status: "terverifikasi",
      claimedByUserId: "u-rina",
      claimedByName: "Rina Wulandari",
      createdAt: now.getTime() - 420 * 86_400_000,
      members: [
        { id: "m-0101", name: "Rina Wulandari", birthDate: "1989-04-17", gender: "P", relation: "Kepala Keluarga" },
        { id: "m-0102", name: "Yusuf Maulana", birthDate: "1987-11-02", gender: "L", relation: "Suami" },
        { id: "m-0103", name: "Nadia Maulana", birthDate: birthday(now, 9, 22), gender: "P", relation: "Anak" },
      ],
      vehicles: [
        { id: "v-0101", type: "Mobil", plateNumber: "B 1204 RWA" },
        { id: "v-0102", type: "Motor", plateNumber: "B 5521 YMA" },
      ],
    },
    {
      id: "h-02",
      block: "A",
      number: "12",
      address: "Blok A No. 12",
      status: "terverifikasi",
      claimedByUserId: "u-siti",
      claimedByName: "Siti Rahmawati",
      createdAt: now.getTime() - 390 * 86_400_000,
      members: [
        { id: "m-0201", name: "Siti Rahmawati", birthDate: "1972-08-14", gender: "P", relation: "Kepala Keluarga" },
        { id: "m-0202", name: "Hendra Gunawan", birthDate: "1969-02-25", gender: "L", relation: "Suami" },
        { id: "m-0203", name: "Alya Putri", birthDate: birthday(now, 16, 3), gender: "P", relation: "Anak" },
        { id: "m-0204", name: "Bagas Gunawan", birthDate: "2014-06-19", gender: "L", relation: "Anak" },
      ],
      vehicles: [
        { id: "v-0201", type: "Mobil", plateNumber: "B 9032 SRA" },
        { id: "v-0202", type: "Motor", plateNumber: "B 4417 APU" },
      ],
    },
    {
      id: "h-03",
      block: "B",
      number: "07",
      address: "Blok B No. 07",
      status: "terverifikasi",
      claimedByUserId: "u-budi",
      claimedByName: "Budi Hartono",
      createdAt: now.getTime() - 360 * 86_400_000,
      members: [
        { id: "m-0301", name: "Budi Hartono", birthDate: "1985-01-09", gender: "L", relation: "Kepala Keluarga" },
        { id: "m-0302", name: "Lestari Hartono", birthDate: "1988-09-30", gender: "P", relation: "Istri" },
        { id: "m-0303", name: "Raka Hartono", birthDate: "2012-03-11", gender: "L", relation: "Anak" },
      ],
      vehicles: [{ id: "v-0301", type: "Motor", plateNumber: "B 3310 BHT" }],
    },
    {
      id: "h-04",
      block: "B",
      number: "14",
      address: "Blok B No. 14",
      status: "terverifikasi",
      claimedByUserId: "u-joko",
      claimedByName: "Joko Susilo",
      createdAt: now.getTime() - 300 * 86_400_000,
      members: [
        { id: "m-0401", name: "Joko Susilo", birthDate: "1958-07-21", gender: "L", relation: "Kepala Keluarga" },
        { id: "m-0402", name: "Sri Wahyuni", birthDate: "1961-12-05", gender: "P", relation: "Istri" },
      ],
      vehicles: [{ id: "v-0401", type: "Mobil", plateNumber: "B 1180 JSO" }],
    },
    {
      id: "h-05",
      block: "C",
      number: "04",
      address: "Blok C No. 04",
      status: "terverifikasi",
      claimedByUserId: "u-warga",
      claimedByName: "Andi Saputra",
      createdAt: now.getTime() - 280 * 86_400_000,
      members: [
        { id: "m-0501", name: "Andi Saputra", birthDate: "1990-05-12", gender: "L", relation: "Kepala Keluarga" },
        { id: "m-0502", name: "Dewi Anggraini", birthDate: birthday(now, 33, 0), gender: "P", relation: "Istri" },
        { id: "m-0503", name: "Kirana Saputra", birthDate: "2016-10-08", gender: "P", relation: "Anak" },
        { id: "m-0504", name: "Fajar Saputra", birthDate: "2020-02-29", gender: "L", relation: "Anak" },
      ],
      vehicles: [
        { id: "v-0501", type: "Motor", plateNumber: "B 6721 ASP" },
        { id: "v-0502", type: "Motor", plateNumber: "B 2288 DAG" },
      ],
    },
    {
      id: "h-06",
      block: "C",
      number: "11",
      address: "Blok C No. 11",
      status: "terverifikasi",
      claimedByUserId: "u-maya",
      claimedByName: "Maya Lestari",
      createdAt: now.getTime() - 250 * 86_400_000,
      members: [
        { id: "m-0601", name: "Maya Lestari", birthDate: "1994-03-27", gender: "P", relation: "Kepala Keluarga" },
        { id: "m-0602", name: "Arif Nugroho", birthDate: birthday(now, 31, 6), gender: "L", relation: "Suami" },
        { id: "m-0603", name: "Bima Nugroho", birthDate: "2021-08-03", gender: "L", relation: "Anak" },
      ],
      vehicles: [{ id: "v-0601", type: "Mobil", plateNumber: "B 7745 MLE" }],
    },
    {
      id: "h-07",
      block: "D",
      number: "02",
      address: "Blok D No. 02",
      status: "terverifikasi",
      claimedByUserId: "u-dimas",
      claimedByName: "Dimas Prasetyo",
      createdAt: now.getTime() - 190 * 86_400_000,
      members: [
        { id: "m-0701", name: "Dimas Prasetyo", birthDate: "1992-06-15", gender: "L", relation: "Kepala Keluarga" },
        { id: "m-0702", name: "Intan Permata", birthDate: "1995-01-24", gender: "P", relation: "Istri" },
      ],
      vehicles: [{ id: "v-0701", type: "Motor", plateNumber: "B 8090 DPR" }],
    },
    {
      id: "h-08",
      block: "D",
      number: "09",
      address: "Blok D No. 09",
      status: "terverifikasi",
      claimedByUserId: "u-endah",
      claimedByName: "Endah Kusuma",
      createdAt: now.getTime() - 120 * 86_400_000,
      members: [
        { id: "m-0801", name: "Endah Kusuma", birthDate: "1965-10-19", gender: "P", relation: "Kepala Keluarga" },
        { id: "m-0802", name: "Wahyu Kusuma", birthDate: "1998-12-30", gender: "L", relation: "Anak" },
      ],
      vehicles: [{ id: "v-0801", type: "Motor", plateNumber: "B 3319 EKU" }],
    },
    {
      id: "h-09",
      block: "E",
      number: "01",
      address: "Blok E No. 01",
      status: "belum_dihuni",
      createdAt: now.getTime() - 60 * 86_400_000,
      members: [],
    },
    {
      id: "h-10",
      block: "E",
      number: "02",
      address: "Blok E No. 02",
      status: "belum_dihuni",
      createdAt: now.getTime() - 58 * 86_400_000,
      members: [],
    },
  ];

  const users: User[] = [
    {
      id: "u-admin",
      name: "Ratna Puspita",
      email: "ratna@camellian.id",
      phone: "0812-1000-0707",
      role: "admin",
      unit: "Sekretariat Cluster Camellia",
      joinedAt: "2024-02-11",
    },
    {
      id: "u-warga",
      name: "Andi Saputra",
      email: "andi@camellian.id",
      phone: "0812-5500-0405",
      role: "warga",
      unit: "Blok C No. 04",
      householdId: "h-05",
      joinedAt: "2024-03-02",
    },
    {
      id: "u-siti",
      name: "Siti Rahmawati",
      email: "siti@camellian.id",
      role: "warga",
      unit: "Blok A No. 12",
      householdId: "h-02",
      joinedAt: "2024-03-15",
    },
    {
      id: "u-budi",
      name: "Budi Hartono",
      email: "budi@camellian.id",
      role: "warga",
      unit: "Blok B No. 07",
      householdId: "h-03",
      joinedAt: "2024-04-09",
    },
    {
      id: "u-maya",
      name: "Maya Lestari",
      email: "maya@camellian.id",
      role: "warga",
      unit: "Blok C No. 11",
      householdId: "h-06",
      joinedAt: "2024-06-21",
    },
    {
      id: "u-dimas",
      name: "Dimas Prasetyo",
      email: "dimas@camellian.id",
      role: "warga",
      unit: "Blok D No. 02",
      householdId: "h-07",
      joinedAt: "2025-01-18",
    },
    {
      id: "u-rina",
      name: "Rina Wulandari",
      email: "rina@camellian.id",
      role: "warga",
      unit: "Blok A No. 05",
      householdId: "h-01",
      joinedAt: "2025-07-03",
    },
    {
      id: "u-joko",
      name: "Joko Susilo",
      email: "joko@camellian.id",
      role: "warga",
      unit: "Blok B No. 14",
      householdId: "h-04",
      joinedAt: "2025-11-12",
    },
    {
      id: "u-endah",
      name: "Endah Kusuma",
      email: "endah@camellian.id",
      role: "warga",
      unit: "Blok D No. 09",
      householdId: "h-08",
      joinedAt: "2026-02-04",
    },
    {
      id: "u-baru",
      name: "Nadia Pratama",
      email: "nadia@camellian.id",
      role: "warga",
      unit: "Belum memilih rumah",
      joinedAt: "2026-10-18",
    },
  ];

  function verified(
    id: string,
    daysAgo: number,
    category: string,
    description: string,
    amount: number,
    extra: Partial<KasTransaction> = {},
  ): KasTransaction {
    return {
      id,
      date: shiftDays(now, -daysAgo),
      kind: "masuk",
      category,
      description,
      amount,
      status: "terverifikasi",
      method: "transfer",
      createdByName: "Ratna Puspita",
      createdAt: now.getTime() - daysAgo * 86_400_000,
      verifiedByName: "Ratna Puspita",
      verifiedAt: now.getTime() - daysAgo * 86_400_000,
      ...extra,
    };
  }

  const kas: KasTransaction[] = [
    verified("kas-1", 26, "Iuran Warga", "Iuran bulan lalu Blok A No. 05", 80_000, {
      householdId: "h-01",
      householdLabel: "Blok A No. 05",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      note: "Transfer bank",
    }),
    verified("kas-2", 25, "Iuran Warga", "Iuran bulan lalu Blok A No. 12", 80_000, {
      householdId: "h-02",
      householdLabel: "Blok A No. 12",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }),
    verified("kas-3", 24, "Iuran Warga", "Iuran bulan lalu Blok B No. 07", 80_000, {
      householdId: "h-03",
      householdLabel: "Blok B No. 07",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }),
    verified("kas-4", 23, "Iuran Warga", "Iuran bulan lalu Blok C No. 04", 80_000, {
      householdId: "h-05",
      householdLabel: "Blok C No. 04",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }),
    verified("kas-5", 22, "Iuran Warga", "Iuran bulan lalu Blok C No. 11", 80_000, {
      householdId: "h-06",
      householdLabel: "Blok C No. 11",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }),
    verified("kas-6", 21, "Iuran Warga", "Iuran bulan lalu Blok D No. 02", 80_000, {
      householdId: "h-07",
      householdLabel: "Blok D No. 02",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }),
    verified("kas-7", 20, "Iuran Warga", "Iuran bulan lalu Blok D No. 09", 80_000, {
      householdId: "h-08",
      householdLabel: "Blok D No. 09",
      period: monthKeyOf(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    }),
    verified("kas-8", 12, "Penjualan Limbah", "Penjualan minyak jelantah 42 liter", 252_000, {
      householdId: undefined,
      householdLabel: undefined,
      method: "tunai",
      proof: "Nota pengepul #MJ-118",
      note: "Hasil penjualan dibukukan ke kas warga",
    }),
    verified("kas-9", 9, "Penjualan Limbah", "Penjualan botol plastik 38 kg", 95_000, {
      method: "tunai",
      proof: "Nota pengepul #BP-207",
    }),
    {
      id: "kas-10",
      date: shiftDays(now, -4),
      kind: "keluar",
      category: "Operasional",
      description: "Perbaikan 6 lampu penerangan gang C",
      amount: 685_000,
      status: "terverifikasi",
      note: "Dikerjakan teknisi langganan cluster",
      proof: "Nota toko bangunan #NB-883",
      createdByName: "Ratna Puspita",
      createdAt: now.getTime() - 4 * 86_400_000,
      verifiedByName: "Ratna Puspita",
    },
    {
      id: "kas-11",
      date: shiftDays(now, -10),
      kind: "keluar",
      category: "Kegiatan",
      description: "Konsumsi posyandu balita & lansia",
      amount: 450_000,
      status: "terverifikasi",
      proof: "Nota katering #KT-118",
      createdByName: "Ratna Puspita",
      createdAt: now.getTime() - 10 * 86_400_000,
    },
    verified("kas-12", 2, "Iuran Warga", `Iuran ${formatMonth(period)} Blok C No. 04`, 80_000, {
      householdId: "h-05",
      householdLabel: "Blok C No. 04",
      period,
      note: "Dibayar melalui portal",
    }),
    verified("kas-14", 32, "Donasi", "Donasi sponsor kegiatan warga", 500_000, {
      method: "transfer",
      note: "Diterima bendahara, tercatat pada buku kas",
      proof: "Bukti transfer #DN-041",
    }),
    verified("kas-15", 33, "Saldo Awal", "Saldo kas awal periode", 250_000, {
      method: "tunai",
      note: "Sisa kas periode sebelumnya",
    }),
    {
      id: "kas-13",
      date: shiftDays(now, -1),
      kind: "masuk",
      category: "Iuran Warga",
      description: `Iuran ${formatMonth(period)} Blok A No. 12`,
      amount: 80_000,
      status: "menunggu",
      method: "transfer",
      householdId: "h-02",
      householdLabel: "Blok A No. 12",
      period,
      note: "Dibayar melalui portal, menunggu verifikasi",
      createdByName: "Siti Rahmawati",
      createdAt: now.getTime() - 86_400_000,
    },
  ];

  const deposits: WasteDeposit[] = [
    {
      id: "setor-1",
      householdId: "h-05",
      householdLabel: "Blok C No. 04",
      recordedById: "u-warga",
      recordedByName: "Andi Saputra",
      date: shiftDays(now, -6),
      minyakMl: 2_500,
      botolGr: 3_400,
      status: "terverifikasi",
      note: "Minyak disaring, botol dicuci",
      createdAt: now.getTime() - 6 * 86_400_000,
    },
    {
      id: "setor-2",
      householdId: "h-05",
      householdLabel: "Blok C No. 04",
      recordedById: "u-warga",
      recordedByName: "Andi Saputra",
      date: shiftDays(now, -1),
      minyakMl: 1_500,
      botolGr: 0,
      status: "terverifikasi",
      note: "Minyak jelantah dapur",
      createdAt: now.getTime() - 86_400_000,
    },
    {
      id: "setor-3",
      householdId: "h-02",
      householdLabel: "Blok A No. 12",
      recordedById: "u-siti",
      recordedByName: "Siti Rahmawati",
      date: shiftDays(now, -8),
      minyakMl: 0,
      botolGr: 5_800,
      status: "terverifikasi",
      note: "Botol PET dan kardus",
      createdAt: now.getTime() - 8 * 86_400_000,
    },
    {
      id: "setor-4",
      householdId: "h-03",
      householdLabel: "Blok B No. 07",
      recordedById: "u-budi",
      recordedByName: "Budi Hartono",
      date: shiftDays(now, -12),
      minyakMl: 4_000,
      botolGr: 1_200,
      status: "terverifikasi",
      createdAt: now.getTime() - 12 * 86_400_000,
    },
    {
      id: "setor-5",
      householdId: "h-06",
      householdLabel: "Blok C No. 11",
      recordedById: "u-maya",
      recordedByName: "Maya Lestari",
      date: shiftDays(now, -3),
      minyakMl: 6_000,
      botolGr: 7_200,
      status: "terverifikasi",
      note: "Hasil pemilahan rumah tangga",
      createdAt: now.getTime() - 3 * 86_400_000,
    },
    {
      id: "setor-6",
      householdId: "h-07",
      householdLabel: "Blok D No. 02",
      recordedById: "u-dimas",
      recordedByName: "Dimas Prasetyo",
      date: shiftDays(now, -15),
      minyakMl: 1_000,
      botolGr: 1_900,
      status: "terverifikasi",
      note: "Botol kemasan air mineral",
      createdAt: now.getTime() - 15 * 86_400_000,
    },
    {
      id: "setor-7",
      householdId: "h-01",
      householdLabel: "Blok A No. 05",
      recordedById: "u-rina",
      recordedByName: "Rina Wulandari",
      date: shiftDays(now, -5),
      minyakMl: 3_000,
      botolGr: 0,
      status: "terverifikasi",
      createdAt: now.getTime() - 5 * 86_400_000,
    },
    {
      id: "setor-8",
      householdId: "h-08",
      householdLabel: "Blok D No. 09",
      recordedById: "u-endah",
      recordedByName: "Endah Kusuma",
      date: shiftDays(now, -9),
      minyakMl: 0,
      botolGr: 6_500,
      status: "terverifikasi",
      note: "Setoran kolektif warga Blok D",
      createdAt: now.getTime() - 9 * 86_400_000,
    },
  ];

  const posts: InfoPost[] = [
    {
      id: "info-1",
      title: "Iuran kini bisa dibayar langsung dari portal",
      category: "Pengumuman",
      excerpt:
        "Bayar iuran bulanan lewat portal, lalu pengurus memverifikasi. Riwayat pembayaran rumah Anda tersimpan rapi.",
      body:
        "Pengurus Cluster Camellia membuka pembayaran iuran melalui portal. Buka menu Kas & Limbah → tab Kas warga, pilih bulan iuran, lalu konfirmasi pembayaran. Status pembayaran akan berubah menjadi \"menunggu\" dan pengurus memverifikasinya.\n\nNominal iuran ditetapkan pengurus dan dapat berubah sewaktu-waktu. Riwayat pembayaran hanya dapat dilihat oleh rumah yang bersangkutan, sehingga data antarwarga tetap terjaga.",
      publishedAt: shiftDays(now, -2),
      pinned: true,
      author: "Sekretariat Cluster Camellia",
    },
    {
      id: "info-2",
      title: "Setoran minyak jelantah dan botol plastik",
      category: "Lingkungan",
      excerpt:
        "Dua jenis limbah kini dicatat terpisah. Setor keduanya sekaligus dalam satu formulir, lalu pengurus memverifikasi.",
      body:
        "Mulai bulan ini portal mencatat dua jenis limbah: minyak jelantah (ml/L) dan botol plastik (gr/kg). Warga dapat menyetorkan keduanya sekaligus dalam satu formulir, dan pengurus akan memverifikasi beratnya.\n\nLimbah yang terkumpul dijual pengurus secara manual. Hasil penjualan dibukukan ke kas warga agar dapat diperiksa bersama.",
      publishedAt: shiftDays(now, -5),
      pinned: false,
      author: "Divisi Lingkungan",
    },
    {
      id: "info-3",
      title: "Kerja bakti serentak akhir bulan",
      category: "Lingkungan",
      excerpt:
        "Bersama kita bersihkan saluran air dan taman cluster. Daftarkan kehadiran Anda pada tab Agenda di Kabar.",
      body:
        "Kerja bakti bulanan dilaksanakan pukul 07.00 di Taman Cluster Camellia. Agenda meliputi pembersihan saluran air, pemilahan sampah, dan pengecatan ulang pos keamanan.\n\nPanitia menyediakan alat kebersihan dan konsumsi ringan. Mohon membawa botol minum sendiri untuk mengurangi sampah plastik.",
      publishedAt: shiftDays(now, -7),
      pinned: false,
      author: "Divisi Lingkungan",
    },
  ];

  const agenda: AgendaItem[] = [
    {
      id: "agenda-1",
      title: "Kerja bakti & pemilahan sampah",
      date: shiftDays(now, 4),
      startTime: "07:00",
      endTime: "10:00",
      location: "Taman Cluster Camellia",
      description:
        "Bersih-bersih saluran air, pemilahan sampah, dan pengecatan pos keamanan. Bawa botol minum sendiri.",
      category: "Lingkungan",
      rsvps: [
        { userId: "u-admin", name: "Ratna Puspita", attending: true, guestCount: 0 },
        { userId: "u-warga", name: "Andi Saputra", attending: true, guestCount: 1 },
        { userId: "u-maya", name: "Maya Lestari", attending: true, guestCount: 0 },
      ],
    },
    {
      id: "agenda-2",
      title: "Posyandu balita & lansia",
      date: shiftDays(now, -9),
      startTime: "08:00",
      endTime: "11:00",
      location: "Balai Cluster Camellia",
      description:
        "Pemeriksaan rutin balita, imunisasi, dan cek tekanan darah untuk lansia. Membawa buku KIA.",
      category: "Kesehatan",
      rsvps: [
        { userId: "u-admin", name: "Ratna Puspita", attending: true, guestCount: 0 },
        { userId: "u-warga", name: "Andi Saputra", attending: false, guestCount: 0 },
      ],
    },
  ];

  const gallery: GalleryItem[] = [
    {
      id: "galeri-1",
      title: "Kerja bakti gang C",
      date: shiftDays(now, -9),
      category: "Lingkungan",
      description:
        "Warga bergotong royong membersihkan saluran air dan menata area pemilahan sampah di gang C.",
      cover: "teal",
    },
    {
      id: "galeri-2",
      title: "Malam keakraban HUT RI",
      date: shiftDays(now, -62),
      category: "Sosial",
      description: "Panggung kecil, lomba antar-blok, dan makan bersama di taman cluster.",
      cover: "amber",
    },
  ];

  const polls: Poll[] = [
    {
      id: "poll-1",
      question: "Prioritas penggunaan kas warga bulan depan?",
      description:
        "Kas warga memiliki saldo yang cukup untuk satu program prioritas. Pilih satu opsi yang paling Anda butuhkan.",
      options: [
        { id: "opt-1", label: "Perbaikan penerangan jalan" },
        { id: "opt-2", label: "Renovasi pos keamanan" },
        { id: "opt-3", label: "Penambahan tempat sampah terpilah" },
      ],
      votes: [
        { userId: "u-admin", optionId: "opt-3", votedAt: now.getTime() - 2 * 86_400_000 },
        { userId: "u-siti", optionId: "opt-1", votedAt: now.getTime() - 86_400_000 },
        { userId: "u-budi", optionId: "opt-3", votedAt: now.getTime() - 86_400_000 },
      ],
      status: "aktif",
      closesAt: new Date(now.getTime() + 4 * 86_400_000).toISOString(),
      createdAt: now.getTime() - 3 * 86_400_000,
      createdByName: "Ratna Puspita",
    },
    {
      id: "poll-2",
      question: "Harga jual minyak jelantah periode berikutnya?",
      description: "Hasil poling menjadi bahan negosiasi pengurus dengan pengepul.",
      options: [
        { id: "opt-4", label: "Pertahankan harga sekarang" },
        { id: "opt-5", label: "Cari pengepul dengan harga lebih tinggi" },
      ],
      votes: [
        { userId: "u-warga", optionId: "opt-4", votedAt: now.getTime() - 20 * 86_400_000 },
        { userId: "u-admin", optionId: "opt-4", votedAt: now.getTime() - 19 * 86_400_000 },
        { userId: "u-rina", optionId: "opt-4", votedAt: now.getTime() - 18 * 86_400_000 },
        { userId: "u-joko", optionId: "opt-5", votedAt: now.getTime() - 18 * 86_400_000 },
      ],
      status: "selesai",
      closesAt: new Date(now.getTime() - 5 * 86_400_000).toISOString(),
      createdAt: now.getTime() - 25 * 86_400_000,
      createdByName: "Ratna Puspita",
    },
  ];

  return {
    households,
    users,
    kas,
    deposits,
    settings: DEMO_SETTINGS,
    posts,
    agenda,
    gallery,
    polls,
  };
}
