import type { KasKind, KasStatus, KasTransaction } from "../types";
import { addMonths, formatMonth, monthKey, toISODate } from "./format";

function counts(tx: KasTransaction): boolean {
  return tx.status === "terverifikasi";
}

export interface KasSummary {
  saldo: number;
  masuk: number;
  keluar: number;
  count: number;
  pendingCount: number;
  pendingAmount: number;
}

export function summarizeKas(transactions: KasTransaction[]): KasSummary {
  let masuk = 0;
  let keluar = 0;
  let count = 0;
  let pendingCount = 0;
  let pendingAmount = 0;
  for (const tx of transactions) {
    if (tx.status === "menunggu") {
      pendingCount += 1;
      if (tx.kind === "masuk") pendingAmount += tx.amount;
      continue;
    }
    if (!counts(tx)) continue;
    count += 1;
    if (tx.kind === "masuk") masuk += tx.amount;
    else keluar += tx.amount;
  }
  return {
    saldo: masuk - keluar,
    masuk,
    keluar,
    count,
    pendingCount,
    pendingAmount,
  };
}

export function filterKas(
  transactions: KasTransaction[],
  filters: { month?: string; kind?: KasKind | "semua"; status?: KasStatus | "semua"; query?: string },
): KasTransaction[] {
  const query = filters.query?.trim().toLowerCase() ?? "";
  return transactions.filter((tx) => {
    if (filters.month && filters.month !== "semua" && monthKey(tx.date) !== filters.month) {
      return false;
    }
    if (filters.kind && filters.kind !== "semua" && tx.kind !== filters.kind) return false;
    if (filters.status && filters.status !== "semua" && tx.status !== filters.status) {
      return false;
    }
    if (query) {
      const haystack =
        `${tx.description} ${tx.category} ${tx.note ?? ""} ${tx.householdLabel ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/** Mutasi kas milik satu rumah — hanya dipakai untuk rumah pengguna sendiri. */
export function householdMutations(
  transactions: KasTransaction[],
  householdId: string | undefined,
): KasTransaction[] {
  if (!householdId) return [];
  return sortByDateDesc(
    transactions.filter(
      (tx) => tx.kind === "masuk" && tx.householdId === householdId,
    ),
  );
}

export interface MonthlyFlow {
  key: string;
  masuk: number;
  keluar: number;
  net: number;
}

export function monthlyFlow(
  transactions: KasTransaction[],
  months = 6,
  now = new Date(),
): MonthlyFlow[] {
  const buckets: MonthlyFlow[] = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const key = toISODate(addMonths(now, -offset)).slice(0, 7);
    buckets.push({ key, masuk: 0, keluar: 0, net: 0 });
  }
  const index = new Map(buckets.map((bucket) => [bucket.key, bucket]));
  for (const tx of transactions) {
    if (!counts(tx)) continue;
    const bucket = index.get(monthKey(tx.date));
    if (!bucket) continue;
    if (tx.kind === "masuk") bucket.masuk += tx.amount;
    else bucket.keluar += tx.amount;
  }
  for (const bucket of buckets) bucket.net = bucket.masuk - bucket.keluar;
  return buckets;
}

export interface CategoryTotal {
  category: string;
  total: number;
  share: number;
}

export function categoryBreakdown(
  transactions: KasTransaction[],
  kind: KasKind,
): CategoryTotal[] {
  const totals = new Map<string, number>();
  let sum = 0;
  for (const tx of transactions) {
    if (tx.kind !== kind || !counts(tx)) continue;
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
    sum += tx.amount;
  }
  return [...totals.entries()]
    .map(([category, total]) => ({
      category,
      total,
      share: sum > 0 ? total / sum : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function proofCoverage(transactions: KasTransaction[]): {
  withProof: number;
  total: number;
  percent: number;
} {
  const verified = transactions.filter(counts);
  const total = verified.length;
  const withProof = verified.filter((tx) => Boolean(tx.proof)).length;
  return { withProof, total, percent: total > 0 ? withProof / total : 0 };
}

export function availableMonths(transactions: KasTransaction[]): string[] {
  return [...new Set(transactions.map((tx) => monthKey(tx.date)))].sort().reverse();
}

export function currentPeriod(now = new Date()): string {
  return toISODate(now).slice(0, 7);
}

/**
 * Ganti periode mentah seperti `2026-10` dengan nama bulan yang bisa dibaca.
 * Dipakai untuk data lama yang sudah tersimpan sebelum format diperbaiki.
 */
export function formatPeriodsInText(text: string): string {
  return text.replace(/\b(\d{4})-(\d{2})\b/g, (match, year: string, month: string) => {
    const monthNumber = Number(month);
    if (monthNumber < 1 || monthNumber > 12) return match;
    return formatMonth(`${year}-${month}`);
  });
}

/**
 * Pilih bulan paling awal yang masih bisa dibayar. Iuran terverifikasi dan
 * yang sedang menunggu tidak boleh dibayar ulang; yang ditolak boleh dicoba lagi.
 */
export function firstUnpaidPeriod(
  periods: string[],
  payments: KasTransaction[],
): string | null {
  const blocked = new Set(
    payments
      .filter(
        (payment) =>
          payment.category === "Iuran Warga" &&
          payment.period &&
          payment.status !== "ditolak",
      )
      .map((payment) => payment.period as string),
  );
  return periods.find((period) => !blocked.has(period)) ?? null;
}

/**
 * Catatan bawaan portal ikut berubah saat pengurus memutuskan pembayaran,
 * sedangkan catatan yang ditulis warga tidak disentuh.
 */
export function paymentNoteForStatus(
  note: string | undefined,
  status: Exclude<KasStatus, "menunggu">,
): string | undefined {
  if (!note) return note;
  const systemNote = /^dibayar melalui portal(?:\s*,\s*menunggu verifikasi)?\.?$/i;
  if (!systemNote.test(note.trim())) return note;
  return status === "terverifikasi"
    ? "Dibayar melalui portal, terverifikasi"
    : "Dibayar melalui portal, ditolak";
}

export function shiftPeriod(period: string, delta: number): string {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, "0")}`;
}

export function householdsWithPendingPayment(
  transactions: KasTransaction[],
): Set<string> {
  return new Set(
    transactions
      .filter((tx) => tx.status === "menunggu" && tx.householdId)
      .map((tx) => tx.householdId as string),
  );
}

export function sortByDateDesc<T extends { date: string; createdAt?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt ?? 0) - (a.createdAt ?? 0);
  });
}
