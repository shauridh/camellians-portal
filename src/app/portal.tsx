import { createContext, useContext } from "react";
import type {
  AccountRow,
  AgendaItem,
  AppSettings,
  GalleryItem,
  InfoCategory,
  Household,
  InfoPost,
  KasMethod,
  KasStatus,
  KasTransaction,
  LeaderboardEntry,
  Poll,
  Role,
  User,
  ViewMode,
  WasteDeposit,
} from "../types";

export interface HouseholdMemberInput {
  id?: string;
  name: string;
  birthDate: string;
  gender: "L" | "P";
  relation: string;
  /** @deprecated Kendaraan disimpan per rumah lewat `saveVehicles`. */
  vehicleType?: string;
  /** @deprecated Lihat `saveVehicles`. */
  plateNumber?: string;
}

export interface VehicleInput {
  id?: string;
  type: string;
  plateNumber?: string;
}

export interface VehicleSetInput {
  householdId?: string;
  vehicles: VehicleInput[];
}

export interface HouseholdInput {
  id?: string;
  block: string;
  number: string;
}

export interface FamilyInput {
  householdId?: string;
  members: HouseholdMemberInput[];
}

export interface KasInput {
  date: string;
  kind: "masuk" | "keluar";
  category: string;
  description: string;
  amount: number;
  note?: string;
  proof?: string;
  householdId?: string;
  method?: KasMethod;
}

export interface PaymentInput {
  period: string;
  method: KasMethod;
  note?: string;
}

export interface DepositInput {
  date: string;
  householdId?: string;
  minyakMl: number;
  botolGr: number;
  note?: string;
}

export interface WasteSaleInput {
  date: string;
  minyakMl: number;
  botolGr: number;
  amount: number;
  note?: string;
}

export interface ProfileInput {
  name: string;
  email: string;
  phone?: string;
}

export interface AdminUserInput {
  name: string;
  email: string;
}

export interface SettingsInput {
  kasNominal: number;
  minyakPerLiter: number;
  botolPerKg: number;
  blocks: string[];
  iconDataUrl?: string;
}

export interface PostInput {
  id?: string;
  title: string;
  category: InfoCategory;
  excerpt: string;
  body: string;
  pinned: boolean;
}

export interface AgendaInput {
  id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  description: string;
  category: string;
}

export interface GalleryInput {
  id?: string;
  title: string;
  date: string;
  category: string;
  description: string;
  imageUrl?: string;
}

export interface PollInput {
  question: string;
  description: string;
  options: string[];
  closesAt?: string;
}

export interface PortalActions {
  /** Hanya akun pengurus yang boleh berpindah mode. */
  setViewMode: (mode: ViewMode) => void;
  signInAs: (role: Role) => void;
  signInAsUser?: (id: string) => void;
  signOut: () => void;
  updateProfile: (input: ProfileInput) => Promise<void>;
  updateUsername: (username: string) => Promise<void>;
  addAdmin: (input: AdminUserInput) => Promise<void>;
  saveSettings: (input: SettingsInput) => Promise<void>;
  saveHousehold: (input: HouseholdInput, clientKey?: string) => Promise<void>;
  deleteHousehold: (id: string) => Promise<void>;
  claimHousehold: (id: string) => Promise<void>;
  reviewClaim: (householdId: string, userId: string, approve: boolean) => Promise<void>;
  saveFamily: (input: FamilyInput) => Promise<void>;
  saveVehicles: (input: VehicleSetInput) => Promise<void>;
  addKas: (input: KasInput, clientKey?: string) => Promise<void>;
  deleteKas: (id: string) => Promise<void>;
  payKas: (input: PaymentInput, clientKey?: string) => Promise<void>;
  setKasStatus: (id: string, status: KasStatus) => Promise<void>;
  addDeposit: (input: DepositInput, clientKey?: string) => Promise<void>;
  recordWasteSale: (input: WasteSaleInput, clientKey?: string) => Promise<void>;
  savePost: (input: PostInput, clientKey?: string) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  saveAgenda: (input: AgendaInput, clientKey?: string) => Promise<void>;
  deleteAgenda: (id: string) => Promise<void>;
  setRsvp: (agendaId: string, attending: boolean, guestCount: number) => Promise<void>;
  saveGallery: (input: GalleryInput, clientKey?: string) => Promise<void>;
  deleteGallery: (id: string) => Promise<void>;
  createPoll: (input: PollInput, clientKey?: string) => Promise<void>;
  votePoll: (pollId: string, optionId: string) => Promise<void>;
  setPollStatus: (pollId: string, status: "aktif" | "selesai") => Promise<void>;
  deletePoll: (pollId: string) => Promise<void>;
}

export interface PortalValue {
  mode: "preview" | "production";
  /**
   * Mode tampilan yang sedang aktif. `user.role` sudah mengikuti mode ini,
   * sehingga gerbang izin yang membaca `user.role` otomatis benar.
   */
  viewMode: ViewMode;
  /** Akun ini memang pengurus di database, terlepas dari mode tampilan. */
  isAdminAccount: boolean;
  user: User | null;
  users: User[];
  /** Semua akun terdaftar; hanya berisi data admin di mode preview. */
  accounts: AccountRow[];
  loading: boolean;
  error: string | null;
  households: Household[];
  kas: KasTransaction[];
  deposits: WasteDeposit[];
  settings: AppSettings;
  posts: InfoPost[];
  agenda: AgendaItem[];
  gallery: GalleryItem[];
  polls: Poll[];
  leaderboard: LeaderboardEntry[];
  actions: PortalActions;
}

export const DEFAULT_SETTINGS: AppSettings = {
  kasNominal: 80_000,
  minyakPerLiter: 6_000,
  botolPerKg: 2_500,
  blocks: "ABCDEFGHIJK".split(""),
};

export const PortalContext = createContext<PortalValue | null>(null);

export function usePortal(): PortalValue {
  const value = useContext(PortalContext);
  if (!value) throw new Error("usePortal harus dipakai di dalam PortalProvider.");
  return value;
}
