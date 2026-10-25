import type {
  DepositStatus,
  Household,
  LeaderboardEntry,
  WasteDeposit,
  WastePrices,
  WasteType,
} from "../types";
import { monthKey, todayISO } from "./format";

export const WASTE_LABELS: Record<WasteType, string> = {
  minyak: "Minyak jelantah",
  botol: "Botol plastik",
};

export const WASTE_UNITS: Record<WasteType, string> = {
  minyak: "ml / L",
  botol: "gr / kg",
};

export type VolumeUnit = "ml" | "L";
export type MassUnit = "gr" | "kg";

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!normalized) return 0;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

export function parseVolumeMl(value: string, unit: VolumeUnit): number | null {
  const parsed = parseNumber(value);
  if (parsed === null) return null;
  return Math.round(unit === "L" ? parsed * 1000 : parsed);
}

export function parseMassGr(value: string, unit: MassUnit): number | null {
  const parsed = parseNumber(value);
  if (parsed === null) return null;
  return Math.round(unit === "kg" ? parsed * 1000 : parsed);
}

function inputNumber(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** Ubah angka saat satuan berganti tanpa mengubah arti jumlahnya. */
export function convertMeasureValue(
  value: string,
  from: VolumeUnit | MassUnit,
  to: VolumeUnit | MassUnit,
): string {
  if (!value.trim()) return "";
  const metric = from === "ml" || from === "L";
  const base = metric
    ? parseVolumeMl(value, from as VolumeUnit)
    : parseMassGr(value, from as MassUnit);
  if (base === null) return value;
  const large = to === "L" || to === "kg";
  return inputNumber(large ? base / 1000 : base);
}

export function roundWeight(value: number): number {
  return Math.round(value * 100) / 100;
}

export function roundVolumeMl(value: number): number {
  return Math.round(value);
}

export function roundMassGr(value: number): number {
  return Math.round(value);
}

export function formatVolume(ml: number): string {
  if (ml >= 1000) {
    const liters = Math.round((ml / 1000) * 100) / 100;
    return `${liters.toLocaleString("id-ID")} L`;
  }
  return `${Math.round(ml).toLocaleString("id-ID")} ml`;
}

export function formatMass(gr: number): string {
  if (gr >= 1000) {
    const kg = Math.round((gr / 1000) * 100) / 100;
    return `${kg.toLocaleString("id-ID")} kg`;
  }
  return `${Math.round(gr).toLocaleString("id-ID")} gr`;
}

export { formatWeight } from "./format";

/** Nilai rupiah dari satu setoran berdasarkan harga yang ditetapkan pengurus. */
export function depositValue(deposit: WasteDeposit, prices: WastePrices): number {
  return (
    (deposit.minyakMl / 1000) * prices.minyakPerLiter +
    (deposit.botolGr / 1000) * prices.botolPerKg
  );
}

export interface WasteSummary {
  minyakMl: number;
  botolGr: number;
  value: number;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  pendingMinyakMl: number;
  pendingBotolGr: number;
}

export function summarizeDeposits(
  deposits: WasteDeposit[],
  prices: WastePrices = { minyakPerLiter: 0, botolPerKg: 0 },
): WasteSummary {
  const summary: WasteSummary = {
    minyakMl: 0,
    botolGr: 0,
    value: 0,
    verifiedCount: 0,
    pendingCount: 0,
    rejectedCount: 0,
    pendingMinyakMl: 0,
    pendingBotolGr: 0,
  };
  for (const deposit of deposits) {
    if (deposit.status === "terverifikasi") {
      summary.minyakMl += deposit.minyakMl;
      summary.botolGr += deposit.botolGr;
      summary.value += depositValue(deposit, prices);
      summary.verifiedCount += 1;
    } else if (deposit.status === "menunggu") {
      summary.pendingMinyakMl += deposit.minyakMl;
      summary.pendingBotolGr += deposit.botolGr;
      summary.pendingCount += 1;
    } else {
      summary.rejectedCount += 1;
    }
  }
  summary.value = Math.round(summary.value);
  return summary;
}

export function depositsForMonth(
  deposits: WasteDeposit[],
  month: string,
): WasteDeposit[] {
  return deposits.filter((deposit) => monthKey(deposit.date) === month);
}

/**
 * Peringkat rumah dihitung dari nilai rupiah setoran terverifikasi, sehingga
 * minyak (liter) dan botol (kilogram) bisa dibandingkan dengan adil.
 * Yang ditampilkan hanya nomor rumah, bukan nama pemilik.
 */
export function wasteLeaderboard(
  deposits: WasteDeposit[],
  households: Pick<Household, "id" | "address">[],
  prices: WastePrices = { minyakPerLiter: 0, botolPerKg: 0 },
): LeaderboardEntry[] {
  const totals = new Map<
    string,
    { minyakMl: number; botolGr: number; value: number; entries: number }
  >();

  for (const deposit of deposits) {
    if (deposit.status !== "terverifikasi") continue;
    const current = totals.get(deposit.householdId) ?? {
      minyakMl: 0,
      botolGr: 0,
      value: 0,
      entries: 0,
    };
    current.minyakMl += deposit.minyakMl;
    current.botolGr += deposit.botolGr;
    current.value += depositValue(deposit, prices);
    current.entries += 1;
    totals.set(deposit.householdId, current);
  }

  const known = new Set(households.map((household) => household.id));
  const entries = households.map((household) => {
    const total = totals.get(household.id);
    return {
      householdId: household.id,
      address: household.address,
      minyakLiter: roundWeight((total?.minyakMl ?? 0) / 1000),
      botolKg: roundWeight((total?.botolGr ?? 0) / 1000),
      totalValue: Math.round(total?.value ?? 0),
      entries: total?.entries ?? 0,
    };
  });

  for (const [householdId, total] of totals) {
    if (known.has(householdId)) continue;
    const sample = deposits.find((deposit) => deposit.householdId === householdId);
    entries.push({
      householdId,
      address: sample?.householdLabel ?? "Rumah warga",
      minyakLiter: roundWeight(total.minyakMl / 1000),
      botolKg: roundWeight(total.botolGr / 1000),
      totalValue: Math.round(total.value),
      entries: total.entries,
    });
  }

  return entries.sort((a, b) => {
    if (b.totalValue !== a.totalValue) return b.totalValue - a.totalValue;
    return a.address.localeCompare(b.address, "id", { numeric: true });
  });
}

export function rankOf(
  leaderboard: LeaderboardEntry[],
  householdId: string | undefined,
): number | null {
  if (!householdId) return null;
  const index = leaderboard.findIndex((entry) => entry.householdId === householdId);
  return index >= 0 ? index + 1 : null;
}

export function isToday(isoDate: string): boolean {
  return isoDate === todayISO();
}

export function statusTone(status: DepositStatus): "warning" | "success" | "danger" {
  if (status === "terverifikasi") return "success";
  if (status === "ditolak") return "danger";
  return "warning";
}
