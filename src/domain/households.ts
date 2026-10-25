import type {
  BirthdayEntry,
  Household,
  HouseholdClaim,
  HouseholdMember,
  HouseholdStats,
  HouseholdVehicle,
} from "../types";
import { parseDate, toISODate } from "./format";

export type AgeGroup = "anak" | "dewasa" | "lansia";

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  anak: "Anak (<18)",
  dewasa: "Dewasa (18–59)",
  lansia: "Lansia (60+)",
};

export const DEFAULT_BLOCKS = "ABCDEFGHIJK".split("");

/** Blok disimpan sebagai huruf kapital 1–2 karakter, unik, dan terurut. */
export function normalizeBlocks(values: string[]): string[] {
  const seen = new Set<string>();
  for (const value of values) {
    const block = value.trim().toUpperCase();
    if (/^[A-Z]{1,2}$/.test(block)) seen.add(block);
  }
  return [...seen].sort((a, b) => a.localeCompare(b, "id"));
}

export const VEHICLE_TYPES = [
  "Motor",
  "Mobil",
  "Sepeda",
  "Sepeda listrik",
  "Lainnya",
] as const;

export function householdAddress(block: string, number: string): string {
  return `Blok ${block.trim().toUpperCase()} No. ${number.trim()}`;
}

export function ageOn(birthDate: string, on = new Date()): number {
  const birth = parseDate(birthDate);
  let age = on.getFullYear() - birth.getFullYear();
  const monthDiff = on.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && on.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export function ageGroupOf(birthDate: string, on = new Date()): AgeGroup {
  const age = ageOn(birthDate, on);
  if (age < 18) return "anak";
  if (age < 60) return "dewasa";
  return "lansia";
}

export function householdsStats(
  households: Household[],
  on = new Date(),
): HouseholdStats {
  const stats: HouseholdStats = {
    households: households.length,
    members: 0,
    male: 0,
    female: 0,
    children: 0,
    adults: 0,
    seniors: 0,
  };
  for (const household of households) {
    for (const member of household.members) {
      stats.members += 1;
      if (member.gender === "L") stats.male += 1;
      else stats.female += 1;
      const group = ageGroupOf(member.birthDate, on);
      if (group === "anak") stats.children += 1;
      else if (group === "dewasa") stats.adults += 1;
      else stats.seniors += 1;
    }
  }
  return stats;
}

interface BirthdayMoment {
  member: HouseholdMember;
  household: Household;
  daysUntil: number;
  age: number;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Ulang tahun dalam `days` hari ke depan (termasuk hari ini).
 * Perhitungan memakai bulan/tanggal sehingga tetap benar saat melewati tahun baru.
 */
export function upcomingBirthdays(
  households: Household[],
  days = 7,
  now = new Date(),
): BirthdayMoment[] {
  const today = startOfDay(now);
  const moments: BirthdayMoment[] = [];

  for (const household of households) {
    for (const member of household.members) {
      const birth = parseDate(member.birthDate);
      let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
      if (next < today) {
        next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
      }
      const daysUntil = Math.round((next.getTime() - today.getTime()) / 86_400_000);
      if (daysUntil > days) continue;
      moments.push({
        member,
        household,
        daysUntil,
        age: next.getFullYear() - birth.getFullYear(),
      });
    }
  }

  return moments.sort((a, b) => {
    if (a.daysUntil !== b.daysUntil) return a.daysUntil - b.daysUntil;
    return a.member.name.localeCompare(b.member.name, "id");
  });
}

export function birthdaysToEntry(moments: BirthdayMoment[]): BirthdayEntry[] {
  return moments.map((moment) => ({
    memberId: moment.member.id,
    name: moment.member.name,
    householdId: moment.household.id,
    address: moment.household.address,
    age: moment.age,
    relation: moment.member.relation,
  }));
}

export function birthdaysThisWeek(households: Household[], now = new Date()): BirthdayEntry[] {
  return birthdaysToEntry(upcomingBirthdays(households, 7, now));
}

export function birthdaysToday(households: Household[], now = new Date()): BirthdayEntry[] {
  return birthdaysToEntry(upcomingBirthdays(households, 0, now));
}

export function findHousehold(
  households: Household[],
  householdId: string | undefined,
): Household | null {
  if (!householdId) return null;
  return households.find((household) => household.id === householdId) ?? null;
}

export function householdLabel(household: Household | null): string {
  return household ? household.address : "Rumah belum terhubung";
}

/**
 * Kendaraan berlaku per rumah. Rumah yang belum pernah menyimpan daftar
 * kendaraan memakai data lama yang tercatat pada tiap anggota agar tidak hilang.
 */
export function householdVehicles(household: Household | null): HouseholdVehicle[] {
  if (!household) return [];
  if (household.vehicles) return household.vehicles;
  return household.members
    .filter((member) => member.vehicleType || member.plateNumber)
    .map((member) => ({
      id: `legacy-${member.id}`,
      type: member.vehicleType ?? "Kendaraan",
      plateNumber: member.plateNumber,
    }));
}

export function householdMembers(household: Household | null): HouseholdMember[] {
  if (!household) return [];
  return [...household.members].sort((a, b) => {
    if (a.relation === "Kepala Keluarga") return -1;
    if (b.relation === "Kepala Keluarga") return 1;
    return a.birthDate.localeCompare(b.birthDate);
  });
}

export function headNameOf(household: Household | null): string {
  if (!household) return "";
  const head = household.members.find((member) => member.relation === "Kepala Keluarga");
  return head?.name ?? household.members[0]?.name ?? "";
}

export function searchHouseholds(households: Household[], query: string): Household[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return households;
  return households.filter((household) => {
    const haystack = [
      household.address,
      household.block,
      household.number,
      ...household.members.map(
        (member) =>
          `${member.name} ${member.plateNumber ?? ""} ${member.vehicleType ?? ""}`,
      ),
      ...householdVehicles(household).map(
        (vehicle) => `${vehicle.type} ${vehicle.plateNumber ?? ""}`,
      ),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function sortHouseholds(households: Household[]): Household[] {
  return [...households].sort((a, b) =>
    a.address.localeCompare(b.address, "id", { numeric: true }),
  );
}

export interface HouseholdClaimRequest extends HouseholdClaim {
  householdId: string;
  address: string;
}

/**
 * Pengajuan yang masih menunggu keputusan pengurus. Satu rumah dapat memiliki
 * beberapa pengajuan dari akun berbeda. Data lama yang hanya menyimpan satu
 * pengaju tetap dibaca sebagai pengajuan agar tidak hilang saat upgrade.
 */
export function householdClaimRequests(households: Household[]): HouseholdClaimRequest[] {
  const requests: HouseholdClaimRequest[] = [];

  for (const household of households) {
    const claims = household.claims ?? [];
    if (claims.length > 0) {
      for (const claim of claims) {
        requests.push({
          ...claim,
          householdId: household.id,
          address: household.address,
        });
      }
      continue;
    }
    if (
      household.status === "menunggu" &&
      household.claimedByUserId &&
      household.claimedByName
    ) {
      requests.push({
        id: `legacy-${household.id}`,
        userId: household.claimedByUserId,
        name: household.claimedByName,
        createdAt: household.claimedAt ?? household.createdAt,
        householdId: household.id,
        address: household.address,
      });
    }
  }

  return requests.sort(
    (a, b) =>
      b.createdAt - a.createdAt || a.address.localeCompare(b.address, "id", { numeric: true }),
  );
}

/** Pengajuan milik satu akun, untuk status di halaman Profil. */
export function myPendingClaim(
  households: Household[],
  userId: string | undefined,
): HouseholdClaimRequest | null {
  if (!userId) return null;
  return householdClaimRequests(households).find((claim) => claim.userId === userId) ?? null;
}

/**
 * Semua rumah dapat dipilih, termasuk yang sudah dihuni: anggota keluarga yang
 * tinggal di rumah yang sama memakai akun masing-masing dan menunggu persetujuan
 * pengurus sebelum tertaut.
 */
export function claimableHouseholds(households: Household[]): Household[] {
  return sortHouseholds(households);
}

export function suggestBirthDateForAge(age: number, now = new Date()): string {
  return toISODate(new Date(now.getFullYear() - age, now.getMonth(), now.getDate()));
}
