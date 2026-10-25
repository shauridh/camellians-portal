export type Role = "admin" | "warga";

/**
 * Warga yang ditugaskan menjadi pengurus tetap punya dua sisi: urusan rumah
 * sendiri dan urusan cluster. Mode hanya mengubah tampilan; peran akun di
 * database tidak berubah.
 */
export type ViewMode = "warga" | "pengurus";

export interface Resident {
  id: string;
  name: string;
  role: Role;
  unit: string;
  joinedAt: string;
}

export interface User extends Resident {
  email: string;
  phone?: string;
  householdId?: string;
  /** Nama tampilan yang bisa diubah sendiri; bukan identitas login. */
  username?: string;
}

/** Satu baris daftar akun terdaftar yang dilihat pengurus di halaman Warga. */
export interface AccountRow {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  unit: string;
}

export type Gender = "L" | "P";

export interface HouseholdMember {
  id: string;
  name: string;
  birthDate: string;
  gender: Gender;
  relation: string;
  /** @deprecated Kendaraan kini dicatat per rumah pada `Household.vehicles`. */
  vehicleType?: string;
  /** @deprecated Lihat `Household.vehicles`. */
  plateNumber?: string;
}

/** Kendaraan milik rumah, bukan milik satu anggota keluarga. */
export interface HouseholdVehicle {
  id: string;
  type: string;
  plateNumber?: string;
}

/**
 * Rumah didaftarkan pengurus hanya sebagai blok + nomor. Warga memilih rumah
 * saat mendaftar, lalu pengurus menyetujui tautannya.
 */
export type HouseholdStatus = "belum_dihuni" | "menunggu" | "terverifikasi";

export interface HouseholdClaim {
  id: string;
  userId: string;
  name: string;
  createdAt: number;
}

export interface Household {
  id: string;
  block: string;
  number: string;
  address: string;
  members: HouseholdMember[];
  /** Kendaraan rumah. Bila belum pernah disimpan, data lama per anggota dipakai. */
  vehicles?: HouseholdVehicle[];
  status: HouseholdStatus;
  /**
   * Akun-akun yang mengajukan rumah ini. Satu rumah boleh diajukan beberapa
   * anggota keluarga; pengurus menyetujui tiap akun.
   */
  claims?: HouseholdClaim[];
  claimedByUserId?: string;
  claimedByName?: string;
  claimedAt?: number;
  createdAt: number;
}

export interface HouseholdStats {
  households: number;
  members: number;
  male: number;
  female: number;
  children: number;
  adults: number;
  seniors: number;
}

export interface BirthdayEntry {
  memberId: string;
  name: string;
  householdId: string;
  address: string;
  age: number;
  relation: string;
}

export type KasKind = "masuk" | "keluar";

export type KasStatus = "menunggu" | "terverifikasi" | "ditolak";

export type KasMethod = "tunai" | "transfer";

export interface KasTransaction {
  id: string;
  date: string;
  kind: KasKind;
  category: string;
  description: string;
  amount: number;
  note?: string;
  proof?: string;
  householdId?: string;
  householdLabel?: string;
  status: KasStatus;
  method?: KasMethod;
  /** Bulan iuran dalam format YYYY-MM. */
  period?: string;
  createdByName: string;
  createdAt: number;
  verifiedByName?: string;
  verifiedAt?: number;
}

export type WasteType = "minyak" | "botol";

export interface WastePrices {
  minyakPerLiter: number;
  botolPerKg: number;
}

export type DepositStatus = "menunggu" | "terverifikasi" | "ditolak";

/** Satu setoran dapat berisi minyak dan botol sekaligus. */
export interface WasteDeposit {
  id: string;
  householdId: string;
  householdLabel: string;
  recordedById: string;
  recordedByName: string;
  date: string;
  minyakMl: number;
  botolGr: number;
  status: DepositStatus;
  note?: string;
  createdAt: number;
}

export interface LeaderboardEntry {
  householdId: string;
  address: string;
  minyakLiter: number;
  botolKg: number;
  totalValue: number;
  entries: number;
}

export interface AppSettings {
  kasNominal: number;
  minyakPerLiter: number;
  botolPerKg: number;
  /** Blok rumah yang aktif, mis. A–K. Pengurus dapat menambah/menghapus. */
  blocks: string[];
  /** Ikon aplikasi pilihan pengurus, berupa data URL PNG kecil. */
  iconDataUrl?: string;
}

export type InfoCategory =
  | "Pengumuman"
  | "Kesehatan"
  | "Keamanan"
  | "Pembangunan"
  | "Lingkungan";

export interface InfoPost {
  id: string;
  title: string;
  category: InfoCategory;
  excerpt: string;
  body: string;
  publishedAt: string;
  pinned: boolean;
  author: string;
}

export interface Rsvp {
  userId: string;
  name: string;
  attending: boolean;
  guestCount: number;
}

export interface AgendaItem {
  id: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  category: string;
  rsvps: Rsvp[];
}

export interface GalleryItem {
  id: string;
  title: string;
  date: string;
  category: string;
  description: string;
  imageUrl?: string;
  cover: string;
}

export interface PollOption {
  id: string;
  label: string;
}

export interface PollVote {
  userId: string;
  optionId: string;
  votedAt: number;
}

export interface Poll {
  id: string;
  question: string;
  description: string;
  options: PollOption[];
  votes: PollVote[];
  status: "aktif" | "selesai";
  closesAt?: string;
  createdAt: number;
  createdByName: string;
}

export type ToastKind = "success" | "error" | "info";

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}
