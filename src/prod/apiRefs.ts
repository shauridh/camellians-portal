import { makeFunctionReference } from "convex/server";
import type {
  AccountRow,
  AgendaItem,
  AppSettings,
  GalleryItem,
  Household,
  InfoPost,
  KasTransaction,
  LeaderboardEntry,
  Poll,
  User,
  WasteDeposit,
} from "../types";

/**
 * Args stay primitive so this file compiles before `convex dev` generates
 * `convex/_generated/api`. After codegen you may switch to the generated `api`.
 */
/** Rumah yang dipilih saat mendaftar, ditautkan setelah sesi aktif. */
export const PENDING_HOUSEHOLD_KEY = "camellian:pending-household";

type Args = Record<string, unknown>;
type NoArgs = Record<string, never>;

function query<Result>(name: string) {
  return makeFunctionReference<"query", NoArgs, Result>(name);
}

function queryWithArgs<Result, A extends Args>(name: string) {
  return makeFunctionReference<"query", A, Result>(name);
}

/** Akun pengurus yang sedang di mode warga meminta cakupan data rumah sendiri. */
type ScopeArgs = { asWarga: boolean };

function mutation<Result = void>(name: string) {
  return makeFunctionReference<"mutation", Args, Result>(name);
}

export const apiRefs = {
  me: query<User | null>("profiles:me"),
  admins: query<User[]>("profiles:admins"),
  accounts: query<AccountRow[]>("profiles:accounts"),
  ensureProfile: mutation("profiles:ensure"),
  updateProfile: mutation("profiles:updateProfile"),
  updateUsername: mutation("profiles:updateUsername"),
  addAdmin: mutation("profiles:promoteByEmail"),
  settings: query<AppSettings>("settings:get"),
  saveSettings: mutation("settings:save"),
  households: query<Household[]>("households:list"),
  openHouseholds: query<{ id: string; address: string; status: string }[]>(
    "households:openForSignup",
  ),
  householdSave: mutation("households:save"),
  householdRemove: mutation("households:remove"),
  claimHousehold: mutation("households:claim"),
  myClaim: query<{ id: string; address: string } | null>("households:myClaim"),
  reviewClaim: mutation("households:review"),
  saveFamily: mutation("households:saveFamily"),
  saveVehicles: mutation("households:saveVehicles"),
  kasList: queryWithArgs<KasTransaction[], ScopeArgs>("kas:list"),
  kasCreate: mutation("kas:create"),
  kasRemove: mutation("kas:remove"),
  kasPay: mutation("kas:pay"),
  kasStatus: mutation("kas:setStatus"),
  deposits: queryWithArgs<WasteDeposit[], ScopeArgs>("waste:deposits"),
  leaderboard: query<LeaderboardEntry[]>("waste:leaderboard"),
  depositCreate: mutation("waste:createDeposit"),
  wasteSale: mutation("waste:recordSale"),
  infoList: query<InfoPost[]>("info:list"),
  infoCreate: mutation("info:create"),
  infoUpdate: mutation("info:update"),
  infoRemove: mutation("info:remove"),
  agendaList: query<AgendaItem[]>("agenda:list"),
  agendaCreate: mutation("agenda:create"),
  agendaUpdate: mutation("agenda:update"),
  agendaRemove: mutation("agenda:remove"),
  agendaRsvp: mutation("agenda:setRsvp"),
  galleryList: query<GalleryItem[]>("gallery:list"),
  galleryCreate: mutation("gallery:create"),
  galleryUpdate: mutation("gallery:update"),
  galleryRemove: mutation("gallery:remove"),
  pollsList: query<Poll[]>("polls:list"),
  pollsCreate: mutation("polls:create"),
  pollsVote: mutation("polls:vote"),
  pollsStatus: mutation("polls:setStatus"),
  pollsRemove: mutation("polls:remove"),
};
